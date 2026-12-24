// Starts an embedded PostgreSQL (no Docker), then applies shim + migrations + seed once each.
import EmbeddedPostgres from "embedded-postgres";
import pg from "pg";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const dataDir = path.join(root, ".local/pgdata");
const port = 54322;
const fresh = !fs.existsSync(path.join(dataDir, "PG_VERSION"));

const server = new EmbeddedPostgres({ databaseDir: dataDir, user: "postgres", password: "postgres", port, persistent: true });
if (fresh) await server.initialise();
await server.start();
if (fresh) await server.createDatabase("sectionvault");

const client = new pg.Client({ host: "127.0.0.1", port, user: "postgres", password: "postgres", database: "sectionvault" });
await client.connect();
await client.query("create table if not exists public._local_migrations (name text primary key)");
const files = [
  ["shim.sql", path.join(root, "scripts/local/shim.sql")],
  ...fs.readdirSync(path.join(root, "supabase/migrations")).sort().map((f) => [f, path.join(root, "supabase/migrations", f)]),
  ["seed.sql", path.join(root, "supabase/seed.sql")],
];
for (const [name, file] of files) {
  const done = await client.query("select 1 from public._local_migrations where name=$1", [name]);
  if (done.rowCount) continue;
  await client.query("begin");
  try {
    await client.query(fs.readFileSync(file, "utf8"));
    await client.query("insert into public._local_migrations values ($1)", [name]);
    await client.query("commit");
    console.log("applied", name);
  } catch (e) { await client.query("rollback"); console.error("FAILED", name, e.message); process.exit(1); }
}
await client.end();
console.log(`Local Postgres ready on 127.0.0.1:${port} (db: sectionvault). Ctrl+C to stop.`);
const stop = async () => { await server.stop(); process.exit(0); };
process.on("SIGINT", stop); process.on("SIGTERM", stop);
