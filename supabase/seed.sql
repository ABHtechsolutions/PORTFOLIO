-- LOCAL DEV ONLY (runs on `supabase db reset`). Never apply to a real project.
-- Fictional dev account: dev@sectionvault.local / devpassword123
insert into public.allowed_emails (email) values ('dev@sectionvault.local') on conflict do nothing;

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
) values (
  '00000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111',
  'authenticated', 'authenticated', 'dev@sectionvault.local',
  crypt('devpassword123', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
) on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'email',
  '{"sub":"11111111-1111-1111-1111-111111111111","email":"dev@sectionvault.local"}', now(), now(), now())
on conflict do nothing;

-- ---------- Fictional dev content (owned by the dev user) ----------
do $$
declare uid uuid := '11111111-1111-1111-1111-111111111111';
        cat_hero uuid; cat_motion uuid; cat_bg uuid; ref_id uuid;
        i uuid; v uuid; t uuid;
begin
  if exists (select 1 from public.library_items where owner_id = uid) then return; end if;
  insert into public.categories (owner_id,name,slug) values (uid,'Hero sections','hero-sections') returning id into cat_hero;
  insert into public.categories (owner_id,name,slug) values (uid,'Scroll animations','scroll-animations') returning id into cat_motion;
  insert into public.categories (owner_id,name,slug) values (uid,'Backgrounds','backgrounds') returning id into cat_bg;
  insert into public.website_references (owner_id,title,attribution) values (uid,'Fictional studio site (sample)','Sample data') returning id into ref_id;
  insert into public.tags (owner_id,name,slug) values (uid,'GSAP','gsap'),(uid,'Next.js','nextjs'),(uid,'Tailwind','tailwind'),(uid,'WebGL','webgl');

  -- section
  insert into public.library_items (owner_id,item_type,title,slug,description,category_id,website_reference_id,is_favourite,difficulty)
    values (uid,'section','Editorial split hero','editorial-split-hero','Oversized headline with a draggable image rail.',cat_hero,ref_id,true,'intermediate') returning id into i;
  insert into public.library_item_versions (owner_id,library_item_id,version_number,change_summary) values (uid,i,1,'Initial') returning id into v;
  insert into public.prompt_templates (owner_id,version_id,prompt_content,target_tool) values (uid,v,
    E'Build a hero section for {{brand_name}} in {{framework}}.\nUse an oversized headline, a draggable image rail and a {{animation_library}} reveal.','claude_code') returning id into t;
  insert into public.prompt_variables (prompt_template_id,variable_key,variable_label,is_required,sort_order) values
    (t,'brand_name','Brand name',true,0),(t,'framework','Framework',false,1),(t,'animation_library','Animation library',false,2);
  insert into public.code_files (owner_id,version_id,file_path,language,content,checksum) values
    (uid,v,'components/Hero.tsx','tsx','export function Hero() { return <section>…</section>; }','sample');
  update public.library_item_versions set published_at = now() where id = v;
  update public.library_items set current_version_id = v, status = 'published' where id = i;
  insert into public.item_tags select i, id from public.tags where owner_id = uid and slug in ('gsap','nextjs');

  -- motion
  insert into public.library_items (owner_id,item_type,title,slug,description,category_id,difficulty)
    values (uid,'motion','Staggered text reveal','staggered-text-reveal','Words rise in sequence on scroll.',cat_motion,'beginner') returning id into i;
  insert into public.library_item_versions (owner_id,library_item_id,version_number) values (uid,i,1) returning id into v;
  insert into public.prompt_templates (owner_id,version_id,prompt_content) values (uid,v,'Animate each word of {{section_title}} upward with a {{animation_duration}}ms stagger when it enters the viewport.');
  update public.library_item_versions set published_at = now() where id = v;
  update public.library_items set current_version_id = v, status = 'published' where id = i;
  insert into public.item_tags select i, id from public.tags where owner_id = uid and slug in ('gsap');

  -- background (category backgrounds) with no prompt, to exercise the empty-prompt path
  insert into public.library_items (owner_id,item_type,title,slug,description,category_id,status)
    values (uid,'section','Soft noise background','soft-noise-background','Subtle animated grain.',cat_bg,'draft');
  -- prompt
  insert into public.library_items (owner_id,item_type,title,slug,description)
    values (uid,'prompt','Full landing page brief','full-landing-page-brief','A complete website prompt skeleton.') returning id into i;
  insert into public.library_item_versions (owner_id,library_item_id,version_number) values (uid,i,1) returning id into v;
  insert into public.prompt_templates (owner_id,version_id,prompt_content,target_tool) values (uid,v,'Design a {{website_type}} landing page for {{brand_name}} using {{framework}}.','generic');
  update public.library_item_versions set published_at = now() where id = v;
  update public.library_items set current_version_id = v, status = 'published' where id = i;

  insert into public.collections (owner_id,name,description) values (uid,'Premium websites','Sample collection'),(uid,'GSAP animations','Sample collection');
  insert into public.collection_items select c.id, li.id from public.collections c, public.library_items li
    where c.owner_id = uid and li.owner_id = uid and c.name = 'GSAP animations' and li.item_type = 'motion';
end $$;
