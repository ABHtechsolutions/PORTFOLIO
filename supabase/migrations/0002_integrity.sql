-- Integrity: allowlisted signup, immutable versions, cross-owner / cross-parent checks.

-- ---------- allowlisted signup ----------
create table public.allowed_emails (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
alter table public.allowed_emails enable row level security; -- no policies: SQL / service role only

create or replace function public.guard_signup() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.allowed_emails where email = lower(new.email)) then
    raise exception 'Registration is not permitted for this account' using errcode = '42501';
  end if;
  return new;
end $$;
create or replace function public.create_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name) values (new.id, split_part(new.email,'@',1))
  on conflict do nothing;
  return new;
end $$;
create trigger trg_auth_users_guard before insert on auth.users
  for each row execute function public.guard_signup();
create trigger trg_auth_users_profile after insert on auth.users
  for each row execute function public.create_profile();

-- ---------- version sealing ----------
alter table public.library_item_versions add column published_at timestamptz;

create or replace function public.guard_version() returns trigger
language plpgsql as $$
declare item_owner uuid;
begin
  if tg_op = 'INSERT' then
    select owner_id into item_owner from public.library_items where id = new.library_item_id;
    if item_owner is distinct from new.owner_id then
      raise exception 'version owner must match library item owner';
    end if;
    return new;
  elsif tg_op = 'UPDATE' then
    if old.published_at is not null then raise exception 'published versions are immutable'; end if;
    if new.id <> old.id or new.owner_id <> old.owner_id
       or new.library_item_id <> old.library_item_id or new.version_number <> old.version_number then
      raise exception 'version identity columns are immutable';
    end if;
    return new;
  else
    if old.published_at is not null and coalesce(current_setting('app.purging', true),'') <> 'on' then
      raise exception 'published versions cannot be deleted';
    end if;
    return old;
  end if;
end $$;
create trigger trg_version_guard before insert or update or delete on public.library_item_versions
  for each row execute function public.guard_version();

-- Children of a version may only change while the version is unpublished.
create or replace function public.guard_version_child() returns trigger
language plpgsql as $$
declare vid uuid; pub timestamptz; v_owner uuid; row_owner uuid; j jsonb;
begin
  j := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  vid := (j->>'version_id')::uuid;
  select published_at, owner_id into pub, v_owner from public.library_item_versions where id = vid;
  if pub is not null and not (tg_op = 'DELETE' and coalesce(current_setting('app.purging', true),'') = 'on') then
    raise exception 'cannot modify % of a published version', tg_table_name;
  end if;
  if tg_op <> 'DELETE' then
    row_owner := (j->>'owner_id')::uuid;
    if row_owner is not null and row_owner is distinct from v_owner then
      raise exception 'owner mismatch on %', tg_table_name;
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
do $$ declare t text; begin
  foreach t in array array['section_details','prompt_templates','code_files','motion_details','preview_configs','item_assets'] loop
    execute format('create trigger trg_%s_guard before insert or update or delete on public.%I
      for each row execute function public.guard_version_child()', t, t);
  end loop;
end $$;

create or replace function public.guard_prompt_variable() returns trigger
language plpgsql as $$
declare pub timestamptz; tid uuid;
begin
  tid := case when tg_op = 'DELETE' then old.prompt_template_id else new.prompt_template_id end;
  select v.published_at into pub from public.prompt_templates t
    join public.library_item_versions v on v.id = t.version_id where t.id = tid;
  if pub is not null and not (tg_op = 'DELETE' and coalesce(current_setting('app.purging', true),'') = 'on') then
    raise exception 'cannot modify variables of a published version';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger trg_prompt_variables_guard before insert or update or delete on public.prompt_variables
  for each row execute function public.guard_prompt_variable();

-- Atomic publish: seals a version and points the item at it (runs as caller, so RLS applies).
create or replace function public.publish_version(p_version_id uuid) returns void
language plpgsql security invoker as $$
declare v public.library_item_versions;
begin
  select * into v from public.library_item_versions where id = p_version_id for update;
  if not found then raise exception 'version not found'; end if;
  if v.published_at is not null then raise exception 'already published'; end if;
  update public.library_item_versions set published_at = now() where id = p_version_id;
  update public.library_items set current_version_id = p_version_id,
         status = case when status = 'draft' then 'published' else status end
   where id = v.library_item_id;
end $$;

-- ---------- ownership / parent consistency ----------
create or replace function public.check_library_item() returns trigger
language plpgsql as $$
begin
  if new.category_id is not null and not exists
     (select 1 from public.categories where id = new.category_id and owner_id = new.owner_id) then
    raise exception 'category belongs to a different owner';
  end if;
  if new.website_reference_id is not null and not exists
     (select 1 from public.website_references where id = new.website_reference_id and owner_id = new.owner_id) then
    raise exception 'website reference belongs to a different owner';
  end if;
  if new.current_version_id is not null and not exists
     (select 1 from public.library_item_versions
       where id = new.current_version_id and library_item_id = new.id and owner_id = new.owner_id) then
    raise exception 'current version must belong to this item';
  end if;
  return new;
end $$;
create trigger trg_li_check before insert or update on public.library_items
  for each row execute function public.check_library_item();

create or replace function public.check_category() returns trigger
language plpgsql as $$
begin
  if new.parent_category_id is not null and not exists
     (select 1 from public.categories where id = new.parent_category_id and owner_id = new.owner_id) then
    raise exception 'parent category belongs to a different owner';
  end if;
  return new;
end $$;
create trigger trg_cat_check before insert or update on public.categories
  for each row execute function public.check_category();

-- Generic check: each "table.column" argument must reference a row with the same owner_id.
create or replace function public.check_owner_refs() returns trigger
language plpgsql as $$
declare j jsonb := to_jsonb(new); spec text; tbl text; col text; found_row int;
begin
  foreach spec in array tg_argv loop
    tbl := split_part(spec, '.', 1); col := split_part(spec, '.', 2);
    if j->>col is not null then
      found_row := null;
      execute format('select 1 from public.%I where id = $1 and owner_id = $2', tbl)
        into found_row using (j->>col)::uuid, new.owner_id;
      if found_row is null then raise exception '% (%) not found for this owner', col, tbl; end if;
    end if;
  end loop;
  return new;
end $$;
create trigger trg_item_assets_owner before insert or update on public.item_assets
  for each row execute function public.check_owner_refs('assets.asset_id');
create trigger trg_reference_assets_owner before insert or update on public.reference_assets
  for each row execute function public.check_owner_refs('assets.asset_id','website_references.website_reference_id');
create trigger trg_collections_owner before insert or update on public.collections
  for each row execute function public.check_owner_refs('assets.cover_asset_id');
create trigger trg_usage_owner before insert or update on public.usage_events
  for each row execute function public.check_owner_refs('library_items.library_item_id','projects.project_id');
create trigger trg_notes_owner before insert or update on public.notes
  for each row execute function public.check_owner_refs('library_items.library_item_id');
create trigger trg_exports_owner before insert or update on public.generated_exports
  for each row execute function public.check_owner_refs('library_items.library_item_id','projects.project_id');

create or replace function public.check_collection_item() returns trigger
language plpgsql as $$
begin
  if (select owner_id from public.collections where id = new.collection_id)
     is distinct from (select owner_id from public.library_items where id = new.library_item_id) then
    raise exception 'collection and item belong to different owners';
  end if;
  return new;
end $$;
create trigger trg_ci_check before insert or update on public.collection_items
  for each row execute function public.check_collection_item();

create or replace function public.check_item_tag() returns trigger
language plpgsql as $$
begin
  if (select owner_id from public.tags where id = new.tag_id)
     is distinct from (select owner_id from public.library_items where id = new.library_item_id) then
    raise exception 'tag and item belong to different owners';
  end if;
  return new;
end $$;
create trigger trg_it_check before insert or update on public.item_tags
  for each row execute function public.check_item_tag();

create or replace function public.check_project_section() returns trigger
language plpgsql as $$
declare proj_owner uuid; item_owner uuid;
begin
  select p.owner_id into proj_owner from public.project_pages pg
    join public.projects p on p.id = pg.project_id where pg.id = new.project_page_id;
  select owner_id into item_owner from public.library_items where id = new.library_item_id;
  if proj_owner is distinct from item_owner then
    raise exception 'project and library item belong to different owners';
  end if;
  if not exists (select 1 from public.library_item_versions
                  where id = new.version_id and library_item_id = new.library_item_id) then
    raise exception 'version does not belong to the selected library item';
  end if;
  if not exists (select 1 from public.library_item_versions
                  where id = new.version_id and published_at is not null) then
    raise exception 'projects may only pin published versions';
  end if;
  return new;
end $$;
create trigger trg_ps_check before insert or update on public.project_sections
  for each row execute function public.check_project_section();

create or replace function public.block_mutation() returns trigger
language plpgsql as $$ begin raise exception '% is append-only', tg_table_name; end $$;
create trigger trg_audit_immutable before update or delete on public.audit_logs
  for each row execute function public.block_mutation();
