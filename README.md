# VALT

_Discover. Copy. Create._ The creative developer's vault.

Private library for website sections, motion, prompts and code. Next.js (App Router) + TypeScript + Tailwind + Supabase.

## Status

| Phase | Scope | State |
|---|---|---|
| 1 | Architecture, design system, migrations, RLS, auth | **Done** (see "Verified" below) |
| 2 | Library, categories, references, asset storage | Not started |
| 3 | Prompt Studio, Monaco editor, versions | Not started (variable resolver + unit tests exist) |
| 4 | Motion library, sandboxed previews | Not started |
| 5 | Collections, global search, project builder | Not started |
| 6 | Customized / full-website prompts | Not started |
| 7 | Import/export, hardening, E2E tests | Not started |
| 8 | UI/accessibility/performance audit | Not started |

Nav entries for unbuilt areas open an explicit "not built yet" page rather than a fake screen.

## Local development (no Docker, no cloud)

Everything runs on your machine: embedded PostgreSQL 17 (`embedded-postgres`), PostgREST for the data API, and a small local auth server (`scripts/local/gateway.mjs`) that mimics the Supabase Auth endpoints the app uses. Apple-silicon macOS only as configured.

```bash
npm install
npm run db     # terminal 1: Postgres on :54322; applies shim + migrations + seed once each
npm run api    # terminal 2: API on :54321, writes .env.local (local-only keys)
npm run dev    # terminal 3 (restart it after .env.local appears)
```
There is no login screen. In single-owner mode the server signs in as the seeded local user (`APP_OWNER_EMAIL` / `APP_OWNER_PASSWORD`, written to `.env.local` by `npm run api`) so RLS still applies. **Do not deploy publicly with these set** unless the site is protected another way (VPN, basic auth, SSO); unset them to require real Supabase Auth.

- `npm run db:reset` deletes `.local/pgdata` (stop `npm run db` first) to rebuild from the migrations.
- Design tokens (palette, type, radii, motion) live in one file: `src/styles/tokens.css`. Components use semantic tokens only.
- `npm run test:e2e` = Playwright click-through (needs the app, db and api running; uses your installed Chrome).
- `npm test` = unit tests. `npm run test:db` = integrity/RLS tests against the running local database.
- PostgREST binary lives in `.local/bin/postgrest` (v16.8, from the official release; not committed). Re-download it if missing.
- Not emulated locally: Supabase Storage API (policies exist in the schema, uploads arrive in Phase 2), signup, password reset.

## Cloud setup (deployment)

1. `npm install`.
2. Create a **separate development** Supabase project. Never point this at production.
3. `cp .env.example .env.local` and fill the URL and anon key (placeholders only are committed).
4. Apply `supabase/migrations/*.sql` in order (Supabase CLI `supabase db push`, or the SQL editor on the dev project).
5. In the dashboard: **Authentication → Providers → Email → disable "Allow new users to sign up"**.
   Then add your email to the allowlist and create the user yourself (Dashboard → Users → Add user):
   `insert into public.allowed_emails (email) values ('you@example.com');` (lowercase).
6. `npm run dev`.

Scripts: `npm run dev | build | lint | typecheck | test`.

## Security model (implemented so far)

- **Signup is closed twice**: provider setting (step 5) plus a `BEFORE INSERT` trigger on `auth.users` that rejects emails not in `allowed_emails`.
- **RLS enabled and forced on every table.** Owner tables check `owner_id = auth.uid()`; child tables without `owner_id` derive ownership through parents. `anon` has no table access.
- **Cross-owner integrity in the database**: triggers reject linking rows across owners (categories, references, assets, tags, collections, projects).
- **Versions are immutable once published**; a project section can only pin a *published* version that belongs to the chosen item.
- **Safe delete**: items must be archived first, and cannot be purged while a project pins them (`purge_library_item`).
- **Audit log is append-only.**
- **Storage**: private `assets` bucket, objects must live under `<user id>/`, enforced by storage policies.
- **Session**: `proxy.ts` validates the JWT with `auth.getUser()` on every request. Login errors are generic.
- **Headers**: CSP, `X-Frame-Options: DENY`, `nosniff`, referrer and permissions policies. Script CSP still allows `'unsafe-inline'` (Next bootstrap); move to nonces in Phase 7.
- The service-role key is never imported by app code.

## Data model

```mermaid
erDiagram
  profiles ||--o{ library_items : owns
  website_references ||--o{ library_items : "source of"
  categories ||--o{ library_items : groups
  library_items ||--o{ library_item_versions : has
  library_items }o--|| library_item_versions : current_version
  library_item_versions ||--o| section_details : ""
  library_item_versions ||--o| motion_details : ""
  library_item_versions ||--o| prompt_templates : ""
  prompt_templates ||--o{ prompt_variables : ""
  library_item_versions ||--o{ code_files : ""
  library_item_versions ||--o{ preview_configs : ""
  library_item_versions ||--o{ item_assets : ""
  assets ||--o{ item_assets : ""
  assets ||--o{ reference_assets : ""
  website_references ||--o{ reference_assets : ""
  collections ||--o{ collection_items : ""
  library_items ||--o{ collection_items : ""
  tags ||--o{ item_tags : ""
  library_items ||--o{ item_tags : ""
  projects ||--o{ project_pages : ""
  project_pages ||--o{ project_sections : ""
  library_item_versions ||--o{ project_sections : "pinned"
  library_items ||--o{ notes : ""
  library_items ||--o{ usage_events : ""
```

## Backup and recovery (database)

- Backup: `pg_dump --no-owner --format=custom "$DATABASE_URL" -f sectionvault.dump` (connection string from the Supabase dashboard; keep it in your shell, not in files). Storage objects are separate: copy the `assets` bucket (Supabase CLI `supabase storage cp -r`, or S3-compatible endpoint).
- Restore into a **new** dev/staging database first: `pg_restore --no-owner -d "$TARGET_URL" sectionvault.dump`, verify, then decide on production.
- Schema changes only via new numbered files in `supabase/migrations`; never edit applied migrations.

## Verified vs. not yet verified

Verified: strict typecheck, ESLint, production build, 4 unit tests, and 10 database tests run against real PostgreSQL 17 (signup allowlist, cross-account RLS, child-table ownership, version sealing, duplicate versions, project pinning rules, safe purge, append-only audit log). Login via `supabase-js` against the local stack works.

**Not verified**: behaviour on hosted Supabase (real GoTrue/Storage) - the local auth server is a stand-in, so re-test login and storage policies once you deploy.
