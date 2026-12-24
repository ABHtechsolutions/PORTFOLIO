// Local stand-in for Supabase's API gateway: /auth/v1/* (minimal GoTrue) + /rest/v1/* -> PostgREST.
import http from "node:http";
import { spawn } from "node:child_process";
import path from "node:path";
import fs from "node:fs";
import { SignJWT, jwtVerify } from "jose";
import pg from "pg";

const root = path.resolve(import.meta.dirname, "../..");
const SECRET = new TextEncoder().encode("local-dev-jwt-secret-at-least-32-characters-long");
const PORT = 54321, REST_PORT = 54323;
const db = new pg.Pool({ host: "127.0.0.1", port: 54322, user: "postgres", password: "postgres", database: "sectionvault" });

const sign = (claims, ttl) => new SignJWT(claims).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(ttl).sign(SECRET);
const publicUser = (u) => ({ id: u.id, aud: "authenticated", role: "authenticated", email: u.email,
  app_metadata: u.raw_app_meta_data ?? {}, user_metadata: u.raw_user_meta_data ?? {}, created_at: u.created_at });
async function session(u) {
  const access_token = await sign({ sub: u.id, role: "authenticated", aud: "authenticated", email: u.email }, "1h");
  const refresh_token = await sign({ sub: u.id, typ: "refresh" }, "30d");
  return { access_token, token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token, user: publicUser(u) };
}
const body = (req) => new Promise((r) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => r(b)); });
const json = (res, code, obj) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };

const rest = spawn(path.join(root, ".local/bin/postgrest"), [], { stdio: "inherit", env: {
  ...process.env,
  DYLD_LIBRARY_PATH: path.join(root, "node_modules/@embedded-postgres/darwin-arm64/native/lib"),
  PGRST_DB_URI: "postgres://authenticator:authenticator@127.0.0.1:54322/sectionvault",
  PGRST_DB_SCHEMAS: "public", PGRST_DB_ANON_ROLE: "anon", PGRST_JWT_SECRET: new TextDecoder().decode(SECRET),
  PGRST_SERVER_PORT: String(REST_PORT) } });

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  try {
    if (url.pathname === "/auth/v1/token" && req.method === "POST") {
      const grant = url.searchParams.get("grant_type");
      const b = JSON.parse((await body(req)) || "{}");
      let u;
      if (grant === "password") {
        const r = await db.query("select * from auth.users where email=lower($1) and encrypted_password = crypt($2, encrypted_password)", [b.email ?? "", b.password ?? ""]);
        u = r.rows[0];
      } else if (grant === "refresh_token") {
        const { payload } = await jwtVerify(b.refresh_token ?? "", SECRET);
        if (payload.typ === "refresh") u = (await db.query("select * from auth.users where id=$1", [payload.sub])).rows[0];
      }
      return u ? json(res, 200, await session(u)) : json(res, 400, { error: "invalid_grant", error_description: "Invalid login credentials" });
    }
    if (url.pathname === "/auth/v1/user") {
      try {
        const { payload } = await jwtVerify((req.headers.authorization ?? "").replace(/^Bearer /i, ""), SECRET);
        const u = (await db.query("select * from auth.users where id=$1", [payload.sub])).rows[0];
        if (u && payload.role === "authenticated") return json(res, 200, publicUser(u));
      } catch {}
      return json(res, 401, { code: 401, msg: "invalid JWT" });
    }
    if (url.pathname === "/auth/v1/logout") { res.writeHead(204); return res.end(); }
    if (url.pathname.startsWith("/rest/v1/")) {
      const p = http.request({ host: "127.0.0.1", port: REST_PORT, path: req.url.replace("/rest/v1", ""),
        method: req.method, headers: { ...req.headers, host: `127.0.0.1:${REST_PORT}` } },
        (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
      p.on("error", () => json(res, 502, { message: "PostgREST not reachable" }));
      return req.pipe(p);
    }
    json(res, 404, { message: "not found" });
  } catch (e) { json(res, 500, { message: String(e.message) }); }
}).listen(PORT, "127.0.0.1", async () => {
  const anon = await sign({ role: "anon" }, "3650d");
  fs.writeFileSync(path.join(root, ".env.local"),
    `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:${PORT}\nNEXT_PUBLIC_SUPABASE_ANON_KEY=${anon}\n# Single-owner mode (no login screen). Local seed user only.\nAPP_OWNER_EMAIL=dev@sectionvault.local\nAPP_OWNER_PASSWORD=devpassword123\n`);
  console.log(`Local API gateway on http://127.0.0.1:${PORT} (.env.local written)`);
});
process.on("SIGINT", () => { rest.kill(); process.exit(0); });
