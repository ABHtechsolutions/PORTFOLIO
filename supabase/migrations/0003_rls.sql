-- Row Level Security. Every private table is locked to its owner; child tables derive ownership from parents.

-- Owner-scoped tables
do $$ declare t text; begin
  foreach t in array array['assets','website_references','categories','library_items','library_item_versions',
    'prompt_templates','code_files','preview_configs','item_assets','reference_assets','collections','tags',
    'projects','generated_exports','notes','usage_events'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('create policy %I on public.%I for all to authenticated
      using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))', t||'_owner', t);
  end loop;
end $$;

-- profiles: read/update self only (rows are created by trigger; deleted via auth cascade)
alter table public.profiles enable row level security;
alter table public.profiles force row level security;
create policy profiles_select on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- audit_logs: append-only, own rows
alter table public.audit_logs enable row level security;
alter table public.audit_logs force row level security;
create policy audit_select on public.audit_logs for select to authenticated using (owner_id = (select auth.uid()));
create policy audit_insert on public.audit_logs for insert to authenticated with check (owner_id = (select auth.uid()));

-- Child tables without owner_id: derive through parent
alter table public.section_details enable row level security;
alter table public.section_details force row level security;
create policy section_details_owner on public.section_details for all to authenticated
  using (exists (select 1 from public.library_item_versions v where v.id = version_id and v.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.library_item_versions v where v.id = version_id and v.owner_id = (select auth.uid())));

alter table public.motion_details enable row level security;
alter table public.motion_details force row level security;
create policy motion_details_owner on public.motion_details for all to authenticated
  using (exists (select 1 from public.library_item_versions v where v.id = version_id and v.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.library_item_versions v where v.id = version_id and v.owner_id = (select auth.uid())));

alter table public.prompt_variables enable row level security;
alter table public.prompt_variables force row level security;
create policy prompt_variables_owner on public.prompt_variables for all to authenticated
  using (exists (select 1 from public.prompt_templates t where t.id = prompt_template_id and t.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.prompt_templates t where t.id = prompt_template_id and t.owner_id = (select auth.uid())));

alter table public.collection_items enable row level security;
alter table public.collection_items force row level security;
create policy collection_items_owner on public.collection_items for all to authenticated
  using (exists (select 1 from public.collections c where c.id = collection_id and c.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.collections c where c.id = collection_id and c.owner_id = (select auth.uid())));

alter table public.item_tags enable row level security;
alter table public.item_tags force row level security;
create policy item_tags_owner on public.item_tags for all to authenticated
  using (exists (select 1 from public.library_items i where i.id = library_item_id and i.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.library_items i where i.id = library_item_id and i.owner_id = (select auth.uid())));

alter table public.project_pages enable row level security;
alter table public.project_pages force row level security;
create policy project_pages_owner on public.project_pages for all to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())));

alter table public.project_sections enable row level security;
alter table public.project_sections force row level security;
create policy project_sections_owner on public.project_sections for all to authenticated
  using (exists (select 1 from public.project_pages pg join public.projects p on p.id = pg.project_id
                  where pg.id = project_page_id and p.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.project_pages pg join public.projects p on p.id = pg.project_id
                  where pg.id = project_page_id and p.owner_id = (select auth.uid())));

-- Nothing is reachable anonymously.
revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon;
revoke all on public.allowed_emails from authenticated;

-- ---------- Safe hard delete ----------
-- Only archived items that no project pins can be purged. Runs as the caller, so RLS still applies.
create or replace function public.purge_library_item(p_item_id uuid) returns void
language plpgsql security invoker as $$
declare it public.library_items;
begin
  select * into it from public.library_items where id = p_item_id for update;
  if not found then raise exception 'item not found'; end if;
  if it.status <> 'archived' then raise exception 'archive the item before deleting it'; end if;
  if exists (select 1 from public.project_sections where library_item_id = p_item_id) then
    raise exception 'item is used by a project; remove it from projects first';
  end if;
  perform set_config('app.purging', 'on', true); -- transaction-local
  update public.library_items set current_version_id = null where id = p_item_id;
  delete from public.prompt_variables where prompt_template_id in
    (select t.id from public.prompt_templates t join public.library_item_versions v on v.id = t.version_id
      where v.library_item_id = p_item_id);
  delete from public.prompt_templates where version_id in (select id from public.library_item_versions where library_item_id = p_item_id);
  delete from public.code_files      where version_id in (select id from public.library_item_versions where library_item_id = p_item_id);
  delete from public.section_details where version_id in (select id from public.library_item_versions where library_item_id = p_item_id);
  delete from public.motion_details  where version_id in (select id from public.library_item_versions where library_item_id = p_item_id);
  delete from public.preview_configs where version_id in (select id from public.library_item_versions where library_item_id = p_item_id);
  delete from public.item_assets     where version_id in (select id from public.library_item_versions where library_item_id = p_item_id);
  delete from public.library_item_versions where library_item_id = p_item_id;
  delete from public.library_items where id = p_item_id; -- collection_items, item_tags, notes, usage_events cascade
  perform set_config('app.purging', 'off', true);
end $$;
revoke all on function public.purge_library_item(uuid) from public, anon;
grant execute on function public.purge_library_item(uuid) to authenticated;
revoke all on function public.publish_version(uuid) from public, anon;
grant execute on function public.publish_version(uuid) to authenticated;

-- ---------- Private storage ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('assets', 'assets', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

-- Objects live under "<user id>/..." ; only that user can touch them.
create policy assets_obj_select on storage.objects for select to authenticated
  using (bucket_id = 'assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy assets_obj_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy assets_obj_update on storage.objects for update to authenticated
  using (bucket_id = 'assets' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy assets_obj_delete on storage.objects for delete to authenticated
  using (bucket_id = 'assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
