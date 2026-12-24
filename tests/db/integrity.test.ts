// Runs against the LOCAL embedded Postgres (npm run db). Never point at a real database.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import pg from "pg";

const admin = new pg.Pool({ host: "127.0.0.1", port: 54322, user: "postgres", password: "postgres", database: "sectionvault" });
const A = "aaaaaaaa-0000-0000-0000-00000000000a";
const RUN = Math.random().toString(36).slice(2, 8);
const B = "bbbbbbbb-0000-0000-0000-00000000000b";

/** Run SQL as an authenticated user, subject to RLS, in a rolled-back-or-committed tx. */
async function as<T>(uid: string, fn: (q: (sql: string, p?: unknown[]) => Promise<pg.QueryResult>) => Promise<T>) {
  const c = await admin.connect();
  try {
    await c.query("begin");
    await c.query("set local role authenticated");
    await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: uid, role: "authenticated" })]);
    const out = await fn((s, p) => c.query(s, p));
    await c.query("commit");
    return out;
  } catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
}

beforeAll(async () => {
  for (const [id, email] of [[A, "a@test.local"], [B, "b@test.local"]]) {
    await admin.query("insert into public.allowed_emails values ($1) on conflict do nothing", [email]);
    await admin.query("insert into auth.users (id,email,aud,role) values ($1,$2,'authenticated','authenticated') on conflict do nothing", [id, email]);
  }
});
afterAll(async () => { await admin.end(); });

async function makeItem(uid: string, slug: string) {
  return as(uid, async (q) => {
    const it = await q("insert into public.library_items (owner_id,item_type,title,slug) values ($1,'section','T',$2) returning id", [uid, `${slug}-${RUN}`]);
    const v = await q("insert into public.library_item_versions (owner_id,library_item_id,version_number) values ($1,$2,1) returning id", [uid, it.rows[0].id]);
    return { item: it.rows[0].id as string, version: v.rows[0].id as string };
  });
}

describe("signup", () => {
  it("rejects emails not on the allowlist", async () => {
    await expect(admin.query("insert into auth.users (id,email) values (gen_random_uuid(),'stranger@evil.test')")).rejects.toThrow(/not permitted/);
  });
  it("creates a profile for allowed emails", async () => {
    expect((await admin.query("select 1 from public.profiles where id=$1", [A])).rowCount).toBe(1);
  });
});

describe("RLS", () => {
  it("hides one user's rows from another and blocks writes as another owner", async () => {
    await makeItem(A, "rls-a");
    expect((await as(B, (q) => q("select id from public.library_items where slug like 'rls-a-%'"))).rowCount).toBe(0);
    await expect(as(B, (q) => q("insert into public.library_items (owner_id,item_type,title,slug) values ($1,'section','x','spoof')", [A]))).rejects.toThrow();
  });
  it("derives child-table access from parents", async () => {
    const { item } = await makeItem(A, "rls-child");
    await as(A, (q) => q("insert into public.notes (owner_id,library_item_id,content) values ($1,$2,'hi')", [A, item]));
    expect((await as(B, (q) => q("select 1 from public.notes"))).rowCount).toBe(0);
  });
});

describe("versions", () => {
  it("seals on publish; children and version become immutable", async () => {
    const { item, version } = await makeItem(A, "ver");
    await as(A, (q) => q("insert into public.section_details (version_id) values ($1)", [version]));
    await as(A, (q) => q("select public.publish_version($1)", [version]));
    await expect(as(A, (q) => q("update public.library_item_versions set description='x' where id=$1", [version]))).rejects.toThrow(/immutable/);
    await expect(as(A, (q) => q("update public.section_details set framework='x' where version_id=$1", [version]))).rejects.toThrow(/published/);
    const cur = await as(A, (q) => q("select current_version_id from public.library_items where id=$1", [item]));
    expect(cur.rows[0].current_version_id).toBe(version);
  });
  it("rejects duplicate version numbers", async () => {
    const { item } = await makeItem(A, "dupver");
    await expect(as(A, (q) => q("insert into public.library_item_versions (owner_id,library_item_id,version_number) values ($1,$2,1)", [A, item]))).rejects.toThrow();
  });
});

describe("projects and deletion", () => {
  async function project(uid: string, itemId: string, versionId: string) {
    return as(uid, async (q) => {
      const p = await q("insert into public.projects (owner_id,name) values ($1,$2) returning id", [uid, "P" + Math.random()]);
      const pg_ = await q("insert into public.project_pages (project_id,name,route) values ($1,'Home','/') returning id", [p.rows[0].id]);
      return q("insert into public.project_sections (project_page_id,library_item_id,version_id) values ($1,$2,$3)", [pg_.rows[0].id, itemId, versionId]);
    });
  }
  it("only pins published versions of the right item", async () => {
    const x = await makeItem(A, "pin-x"); const y = await makeItem(A, "pin-y");
    await expect(project(A, x.item, x.version)).rejects.toThrow(/published/);
    await as(A, (q) => q("select public.publish_version($1)", [y.version]));
    await expect(project(A, x.item, y.version)).rejects.toThrow(/does not belong/);
  });
  it("cannot pin another owner's item", async () => {
    const x = await makeItem(A, "pin-foreign");
    await as(A, (q) => q("select public.publish_version($1)", [x.version]));
    await expect(project(B, x.item, x.version)).rejects.toThrow();
  });
  it("purge requires archive and no project usage, then removes everything", async () => {
    const x = await makeItem(A, "purge");
    await as(A, (q) => q("select public.publish_version($1)", [x.version]));
    await expect(as(A, (q) => q("select public.purge_library_item($1)", [x.item]))).rejects.toThrow(/archive/);
    await as(A, (q) => q("update public.library_items set status='archived', archived_at=now() where id=$1", [x.item]));
    await project(A, x.item, x.version);
    await expect(as(A, (q) => q("select public.purge_library_item($1)", [x.item]))).rejects.toThrow(/used by a project/);
    await as(A, (q) => q("delete from public.project_sections where library_item_id=$1", [x.item]));
    await as(A, (q) => q("select public.purge_library_item($1)", [x.item]));
    expect((await admin.query("select 1 from public.library_items where id=$1", [x.item])).rowCount).toBe(0);
    expect((await admin.query("select 1 from public.library_item_versions where id=$1", [x.version])).rowCount).toBe(0);
  });
  it("audit log is append-only", async () => {
    await as(A, (q) => q("insert into public.audit_logs (owner_id,action,entity_type) values ($1,'t','t')", [A]));
    const del = await as(A, (q) => q("delete from public.audit_logs"));
    expect(del.rowCount).toBe(0); // no DELETE policy: RLS filters every row
    expect((await as(A, (q) => q("select 1 from public.audit_logs"))).rowCount).toBeGreaterThan(0);
    await expect(admin.query("delete from public.audit_logs")).rejects.toThrow(/append-only/); // even for superuser
  });
});
