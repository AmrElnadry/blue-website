-- ═══════════════════════════════════════════════════════════
--  الحذف لأصحاب الصلاحيات + سجل التعديلات (يراه المالك فقط)
--  (تُطبَّق بعد seo.sql)
-- ═══════════════════════════════════════════════════════════

-- كل من يملك صلاحية قسم يستطيع الحذف فيه، وكل حذف أو تعديل يُسجَّل
do $$
declare r record;
begin
  for r in select * from (values
      ('projects','projects'), ('posts','posts'),
      ('services','services'), ('service_phases','services'),
      ('categories','categories'), ('blog_categories','categories'),
      ('tags','tags'), ('authors','seo'), ('pages','seo'), ('media','media')) v(t, p) loop
    execute format('drop policy if exists p_editor_del on public.%I', r.t);
    execute format('create policy p_editor_del on public.%I for delete to authenticated using (public.has_perm(%L))', r.t, r.p);
  end loop;
end $$;
drop policy if exists p_media_del on public.media;

drop policy if exists media_delete on storage.objects;
create policy media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.has_perm('media'));

create table if not exists public.audit_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  user_id uuid, email text,
  action text not null,          -- insert | update | delete
  tbl text not null, row_id text, title text,
  changed text[],                -- أسماء الحقول التي تغيّرت عند التعديل
  old_row jsonb, new_row jsonb);
create index if not exists audit_log_at on public.audit_log (at desc);
alter table public.audit_log enable row level security;
drop policy if exists p_owner_read on public.audit_log;
create policy p_owner_read on public.audit_log for select to authenticated using (public.my_role() = 'owner');

create or replace function public.audit_trg() returns trigger
language plpgsql security definer set search_path = public as $$
declare o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
        n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
        r jsonb := coalesce(n, o); ch text[];
begin
  if tg_op = 'UPDATE' then
    select array_agg(k) into ch from jsonb_object_keys(n) k
      where k not in ('updated_at') and n->k is distinct from o->k;
    if ch is null then return new; end if;
  end if;
  insert into audit_log (user_id, email, action, tbl, row_id, title, changed, old_row, new_row)
  values (auth.uid(), (select email from team where user_id = auth.uid()),
          lower(tg_op), tg_table_name, coalesce(r->>'id', r->>'key'),
          coalesce(r->>'title_ar', r->>'name_ar', r->>'name', r->>'label', r->>'title', r->>'url', r->>'key', r->>'email'),
          ch, o, n);
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['projects','posts','services','service_phases','categories','blog_categories',
                           'tags','authors','pages','media','clients','settings','team'] loop
    execute format('drop trigger if exists audit on public.%I', t);
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function public.audit_trg()', t);
  end loop;
end $$;

-- أي صاحب صلاحية يرفع صورة تُسجَّل في المكتبة تلقائياً
drop policy if exists p_any_ins on public.media;
create policy p_any_ins on public.media for insert to authenticated
  with check (public.has_perm('projects') or public.has_perm('posts') or public.has_perm('services')
    or public.has_perm('seo') or public.has_perm('media'));
