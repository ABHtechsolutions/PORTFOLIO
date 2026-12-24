-- SectionVault schema. Portable PostgreSQL; only profiles.id references auth.users.
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- ---------- profiles ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_path text,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------- assets ----------
create table public.assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  file_name text not null check (length(file_name) between 1 and 255),
  storage_path text not null,
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes >= 0),
  width int check (width > 0),
  height int check (height > 0),
  checksum text not null,
  source_url text,
  license_information text,
  created_at timestamptz not null default now(),
  unique (owner_id, storage_path),
  unique (owner_id, checksum)
);
create index assets_owner_idx on public.assets(owner_id);

-- ---------- website_references ----------
create table public.website_references (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  source_url text,
  description text,
  attribution text,
  license_information text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index website_references_owner_idx on public.website_references(owner_id);
create trigger trg_wr_updated before update on public.website_references
  for each row execute function public.set_updated_at();

-- ---------- categories ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  name text not null,
  slug text not null,
  parent_category_id uuid references public.categories(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (owner_id, slug)
);
create index categories_owner_idx on public.categories(owner_id);
create index categories_parent_idx on public.categories(parent_category_id);

-- ---------- library_items ----------
create table public.library_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  item_type text not null check (item_type in ('section','prompt','motion','code','template')),
  title text not null check (length(title) between 1 and 200),
  slug text not null,
  description text,
  category_id uuid references public.categories(id) on delete restrict,
  website_reference_id uuid references public.website_references(id) on delete restrict,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  difficulty text check (difficulty in ('beginner','intermediate','advanced')),
  is_favourite boolean not null default false,
  current_version_id uuid, -- FK added after versions table exists
  search_vector tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(description,'')), 'B')) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (owner_id, item_type, slug),
  check ((status = 'archived') = (archived_at is not null))
);
create index library_items_owner_type_idx on public.library_items(owner_id, item_type, status);
create index library_items_category_idx on public.library_items(category_id);
create index library_items_ref_idx on public.library_items(website_reference_id);
create index library_items_fts_idx on public.library_items using gin(search_vector);
create index library_items_title_trgm_idx on public.library_items using gin(title gin_trgm_ops);
create trigger trg_li_updated before update on public.library_items
  for each row execute function public.set_updated_at();

-- ---------- library_item_versions ----------
create table public.library_item_versions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  library_item_id uuid not null references public.library_items(id) on delete restrict,
  version_number int not null check (version_number > 0),
  description text,
  change_summary text,
  created_at timestamptz not null default now(),
  unique (library_item_id, version_number)
);
create index liv_item_idx on public.library_item_versions(library_item_id);
create index liv_owner_idx on public.library_item_versions(owner_id);

alter table public.library_items
  add constraint library_items_current_version_fk
  foreign key (current_version_id) references public.library_item_versions(id)
  on delete restrict deferrable initially deferred;
create index library_items_current_version_idx on public.library_items(current_version_id);

-- ---------- version detail tables (ownership derived via version) ----------
create table public.section_details (
  version_id uuid primary key references public.library_item_versions(id) on delete restrict,
  layout_description text,
  interaction_description text,
  responsive_behaviour text,
  design_tokens jsonb not null default '{}'::jsonb,
  framework text,
  dependencies jsonb not null default '[]'::jsonb,
  accessibility_notes text,
  performance_notes text
);

create table public.prompt_templates (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  version_id uuid not null unique references public.library_item_versions(id) on delete restrict,
  prompt_content text not null,
  system_instructions text,
  negative_instructions text,
  target_tool text not null default 'generic'
    check (target_tool in ('claude','claude_code','codex','antigravity','cursor','chatgpt','generic')),
  output_format text,
  created_at timestamptz not null default now()
);
create index prompt_templates_owner_idx on public.prompt_templates(owner_id);

create table public.prompt_variables (
  id uuid primary key default gen_random_uuid(),
  prompt_template_id uuid not null references public.prompt_templates(id) on delete restrict,
  variable_key text not null check (variable_key ~ '^[a-z][a-z0-9_]{0,63}$'),
  variable_label text not null,
  variable_type text not null default 'text'
    check (variable_type in ('text','textarea','number','color','select','boolean')),
  default_value text,
  validation_rules jsonb not null default '{}'::jsonb,
  sort_order int not null default 0,
  is_required boolean not null default false,
  unique (prompt_template_id, variable_key)
);
create index prompt_variables_tpl_idx on public.prompt_variables(prompt_template_id);

create table public.code_files (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  version_id uuid not null references public.library_item_versions(id) on delete restrict,
  file_path text not null check (file_path !~ '(^/|\.\./)'),
  language text not null,
  content text not null,
  checksum text not null,
  created_at timestamptz not null default now(),
  unique (version_id, file_path)
);
create index code_files_owner_idx on public.code_files(owner_id);

create table public.motion_details (
  version_id uuid primary key references public.library_item_versions(id) on delete restrict,
  animation_library text,
  trigger_type text,
  duration_ms int check (duration_ms >= 0),
  delay_ms int check (delay_ms >= 0),
  easing text,
  animation_config jsonb not null default '{}'::jsonb,
  mobile_behaviour text,
  reduced_motion_config jsonb not null default '{}'::jsonb,
  performance_notes text
);

create table public.preview_configs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  version_id uuid not null references public.library_item_versions(id) on delete restrict,
  preview_type text not null check (preview_type in ('reference_image','reference_video','sandbox_html','sandbox_react')),
  entry_file text,
  viewport_config jsonb not null default '{}'::jsonb,
  runtime_config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index preview_configs_version_idx on public.preview_configs(version_id);
create index preview_configs_owner_idx on public.preview_configs(owner_id);

create table public.item_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  version_id uuid not null references public.library_item_versions(id) on delete restrict,
  asset_id uuid not null references public.assets(id) on delete restrict,
  asset_role text not null default 'reference',
  sort_order int not null default 0,
  unique (version_id, asset_id, asset_role)
);
create index item_assets_asset_idx on public.item_assets(asset_id);
create index item_assets_owner_idx on public.item_assets(owner_id);

create table public.reference_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  website_reference_id uuid not null references public.website_references(id) on delete restrict,
  asset_id uuid not null references public.assets(id) on delete restrict,
  asset_role text not null default 'screenshot',
  crop_metadata jsonb,
  sort_order int not null default 0
);
create index reference_assets_ref_idx on public.reference_assets(website_reference_id);
create index reference_assets_asset_idx on public.reference_assets(asset_id);
create index reference_assets_owner_idx on public.reference_assets(owner_id);

-- ---------- collections / tags ----------
create table public.collections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  name text not null,
  description text,
  cover_asset_id uuid references public.assets(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, name)
);
create index collections_owner_idx on public.collections(owner_id);
create index collections_cover_idx on public.collections(cover_asset_id);
create trigger trg_collections_updated before update on public.collections
  for each row execute function public.set_updated_at();

create table public.collection_items (
  collection_id uuid not null references public.collections(id) on delete cascade,
  library_item_id uuid not null references public.library_items(id) on delete cascade,
  sort_order int not null default 0,
  added_at timestamptz not null default now(),
  primary key (collection_id, library_item_id)
);
create index collection_items_item_idx on public.collection_items(library_item_id);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  name text not null,
  slug text not null,
  unique (owner_id, slug)
);
create index tags_owner_idx on public.tags(owner_id);

create table public.item_tags (
  library_item_id uuid not null references public.library_items(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (library_item_id, tag_id)
);
create index item_tags_tag_idx on public.item_tags(tag_id);

-- ---------- projects ----------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  name text not null,
  brand_name text,
  description text,
  website_type text,
  design_tokens jsonb not null default '{}'::jsonb,
  technology_stack jsonb not null default '{}'::jsonb,
  project_instructions text,
  status text not null default 'active' check (status in ('active','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, name)
);
create index projects_owner_idx on public.projects(owner_id);
create trigger trg_projects_updated before update on public.projects
  for each row execute function public.set_updated_at();

create table public.project_pages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null,
  route text not null check (route like '/%'),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (project_id, route)
);
create index project_pages_project_idx on public.project_pages(project_id);

create table public.project_sections (
  id uuid primary key default gen_random_uuid(),
  project_page_id uuid not null references public.project_pages(id) on delete cascade,
  library_item_id uuid not null references public.library_items(id) on delete restrict,
  version_id uuid not null references public.library_item_versions(id) on delete restrict,
  sort_order int not null default 0,
  customization jsonb not null default '{}'::jsonb,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index project_sections_page_idx on public.project_sections(project_page_id, sort_order);
create index project_sections_item_idx on public.project_sections(library_item_id);
create index project_sections_version_idx on public.project_sections(version_id);
create trigger trg_ps_updated before update on public.project_sections
  for each row execute function public.set_updated_at();

-- ---------- exports, notes, usage, audit ----------
create table public.generated_exports (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  project_id uuid references public.projects(id) on delete set null,
  library_item_id uuid references public.library_items(id) on delete set null,
  export_type text not null check (export_type in
    ('website_prompt','section_prompt','markdown','json','text','source_package','reference_assets','design_tokens','library_backup')),
  storage_path text,
  resolved_prompt text,
  created_at timestamptz not null default now()
);
create index generated_exports_owner_idx on public.generated_exports(owner_id);
create index generated_exports_project_idx on public.generated_exports(project_id);
create index generated_exports_item_idx on public.generated_exports(library_item_id);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  library_item_id uuid not null references public.library_items(id) on delete cascade,
  content text not null,
  search_vector tsvector generated always as (to_tsvector('english', coalesce(content,''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index notes_item_idx on public.notes(library_item_id);
create index notes_owner_idx on public.notes(owner_id);
create index notes_fts_idx on public.notes using gin(search_vector);
create trigger trg_notes_updated before update on public.notes
  for each row execute function public.set_updated_at();

create table public.usage_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  library_item_id uuid references public.library_items(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  event_type text not null check (event_type in ('viewed','copied','exported','reused')),
  created_at timestamptz not null default now()
);
create index usage_events_owner_time_idx on public.usage_events(owner_id, created_at desc);
create index usage_events_item_idx on public.usage_events(library_item_id);
create index usage_events_project_idx on public.usage_events(project_id);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  safe_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_owner_time_idx on public.audit_logs(owner_id, created_at desc);

