-- إلغاء التحويل التلقائي للروابط القديمة عند تغيير الرابط من لوحة التحكم (طلب مدير الـ SEO، 20-12-2026).
-- يبقى فقط تحديث «أعمال ذات صلة» في الخدمات لما رابط مشروع يتغيّر.
begin;
do $$
declare t text;
begin
  foreach t in array array['projects','posts','services','categories','blog_categories','tags','authors'] loop
    execute format('drop trigger if exists slug_ins on public.%I', t);
    execute format('drop trigger if exists slug_upd on public.%I', t);
  end loop;
end $$;
drop function if exists public.slug_trg();
drop table if exists public.slug_redirects;

create or replace function public.project_slug_trg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update services set works = (select jsonb_agg(case when x = to_jsonb(old.slug) then to_jsonb(new.slug) else x end order by o)
      from jsonb_array_elements(works) with ordinality t(x, o))
    where works ? old.slug;
  return new;
end $$;
revoke all on function public.project_slug_trg() from public, anon, authenticated;
create trigger project_slug_upd after update of slug on public.projects
  for each row when (old.slug is distinct from new.slug) execute function public.project_slug_trg();
commit;
