-- ═══════════════════════════════════════════════════════════
--  روابط الصفحات (آخر جزء من الـ URL) — تُطبَّق بعد audit.sql
--   · رابط مستقل لتصنيفات المشاريع وأقسام المدونة (key يبقى معرّفاً داخلياً)
--   · أي رابط يتغيّر من لوحة التحكم يُحفظ القديم، والموقع يحوّله 301 للجديد
-- ═══════════════════════════════════════════════════════════
begin;

alter table public.categories      add column if not exists slug text;
alter table public.blog_categories add column if not exists slug text;

update public.categories c set slug = v.s from (values
  ('Ads','commercials'), ('Drama','drama'), ('GFX','graphics'), ('Programs','programs'), ('Film','short-films'),
  ('Corp','corporate'), ('Ai','ai'), ('Reels','reels'), ('Clip','clips')) v(k, s)
  where c.key = v.k and c.slug is null;
update public.blog_categories c set slug = v.s from (values
  ('tips','production-tips'), ('mkt','video-marketing'), ('motion','motion'), ('bts','behind-the-scenes')) v(k, s)
  where c.key = v.k and c.slug is null;
update public.categories      set slug = lower(key) where slug is null;
update public.blog_categories set slug = lower(key) where slug is null;

alter table public.categories      alter column slug set not null;
alter table public.blog_categories alter column slug set not null;
create unique index if not exists categories_slug_key      on public.categories(slug);
create unique index if not exists blog_categories_slug_key on public.blog_categories(slug);

create table if not exists public.slug_redirects (
  tbl text not null, old_slug text not null, row_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (tbl, old_slug));
alter table public.slug_redirects enable row level security;
drop policy if exists p_read on public.slug_redirects;
create policy p_read on public.slug_redirects for select using (true);
revoke insert, update, delete, truncate on public.slug_redirects from anon, authenticated;
grant select on public.slug_redirects to anon, authenticated;

create or replace function public.slug_trg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    delete from slug_redirects where tbl = tg_table_name and row_id = old.id;
    return old;
  end if;
  -- الرابط الجديد مستخدم الآن فعلاً، فلا يبقى تحويلاً قديماً
  delete from slug_redirects where tbl = tg_table_name and old_slug = new.slug;
  if tg_op = 'UPDATE' and old.slug is not null and old.slug <> '' then
    insert into slug_redirects (tbl, old_slug, row_id) values (tg_table_name, old.slug, new.id)
      on conflict (tbl, old_slug) do update set row_id = excluded.row_id, created_at = now();
    -- «أعمال ذات صلة» في الخدمات محفوظة بروابط المشاريع
    if tg_table_name = 'projects' then
      update services set works = (select jsonb_agg(case when x = to_jsonb(old.slug) then to_jsonb(new.slug) else x end order by o)
          from jsonb_array_elements(works) with ordinality t(x, o))
        where works ? old.slug;
    end if;
  end if;
  return new;
end $$;
revoke all on function public.slug_trg() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['projects','posts','services','categories','blog_categories','tags','authors'] loop
    execute format('drop trigger if exists slug_ins on public.%I', t);
    execute format('drop trigger if exists slug_upd on public.%I', t);
    execute format('create trigger slug_ins after insert or delete on public.%I for each row execute function public.slug_trg()', t);
    execute format('create trigger slug_upd after update of slug on public.%I for each row when (old.slug is distinct from new.slug) execute function public.slug_trg()', t);
  end loop;
end $$;
commit;
