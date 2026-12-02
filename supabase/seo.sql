-- ═══════════════════════════════════════════════════════════
--  أدوات SEO في لوحة التحكم (تُطبَّق بعد permissions.sql)
--   صلاحيات جديدة للمحرر:
--     services   الخدمات ومراحلها
--     categories تصنيفات المشاريع وأقسام المدونة
--     tags       الوسوم (Tags)
--     media      مكتبة الصور (تشمل الحذف والاستبدال)
--     seo        إعدادات الصفحات الرئيسية والكتّاب
--   المحرر يضيف ويعدّل بدون حذف، ما عدا مكتبة الصور.
-- ═══════════════════════════════════════════════════════════

alter table public.team drop constraint if exists team_perms_check;
alter table public.team add constraint team_perms_check
  check (perms <@ array['projects','posts','services','categories','tags','media','seo']::text[]);

create or replace function public.team_add(p_email text, p_role text, p_perms text[] default '{}')
returns text language plpgsql security definer set search_path = public as $$
declare uid uuid; ps text[];
begin
  if public.my_role() is distinct from 'owner' then raise exception 'not allowed'; end if;
  if p_role not in ('owner','editor') then raise exception 'bad role'; end if;
  ps := case when p_role = 'owner' then '{}'::text[]
             else array(select distinct x from unnest(coalesce(p_perms,'{}')) x
                        where x in ('projects','posts','services','categories','tags','media','seo')) end;
  if p_role = 'editor' and cardinality(ps) = 0 then return 'no_perms'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then return 'no_user'; end if;
  if uid = auth.uid() and p_role <> 'owner' then return 'self'; end if;
  insert into public.team (user_id, email, role, perms) values (uid, lower(trim(p_email)), p_role, ps)
  on conflict (user_id) do update set role = excluded.role, perms = excluded.perms;
  return 'ok';
end $$;
revoke all on function public.team_add(text, text, text[]) from public, anon;
grant execute on function public.team_add(text, text, text[]) to authenticated;

-- ─────────── جداول جديدة ───────────
create table if not exists public.blog_categories (
  id uuid primary key default gen_random_uuid(),
  key text unique, name_ar text not null, name_en text, sort int not null default 0,
  created_at timestamptz not null default now());

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  slug text unique, name_ar text not null, name_en text, sort int not null default 0,
  created_at timestamptz not null default now());

create table if not exists public.authors (
  id uuid primary key default gen_random_uuid(),
  slug text unique, name_ar text not null, name_en text,
  role_ar text, role_en text, bio_ar text, bio_en text,
  avatar_url text, links jsonb not null default '[]',
  sort int not null default 0, created_at timestamptz not null default now());

-- الصفحات الرئيسية: عنوان ووصف وأسئلة لكل صفحة
create table if not exists public.pages (
  key text primary key, label text, sort int not null default 0,
  seo_title_ar text, seo_title_en text, seo_desc_ar text, seo_desc_en text,
  faqs jsonb not null default '[]', schema_extra text,
  updated_at timestamptz not null default now());
insert into public.pages (key, label, sort) values
  ('home','الصفحة الرئيسية',10), ('about','من نحن',20), ('services','الخدمات',30),
  ('portfolio','أعمالنا',40), ('blog','المدونة',50), ('contact','تواصل معنا',60)
on conflict (key) do nothing;

-- مكتبة الصور: بيانات كل صورة مستخدمة في الموقع
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  url text unique not null, path text,
  title text, alt_ar text, alt_en text, description text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

-- ─────────── حقول جديدة ───────────
alter table public.posts
  add column if not exists category_id uuid references public.blog_categories(id) on delete set null,
  add column if not exists tag_ids uuid[] not null default '{}',
  add column if not exists author_id uuid references public.authors(id) on delete set null,
  add column if not exists cover_alt_ar text, add column if not exists cover_alt_en text,
  add column if not exists cover_title text,
  add column if not exists seo_title_ar text, add column if not exists seo_title_en text,
  add column if not exists seo_desc_ar text, add column if not exists seo_desc_en text,
  add column if not exists schema_extra text,
  add column if not exists faqs jsonb not null default '[]';

alter table public.services
  add column if not exists lead_ar text, add column if not exists lead_en text,
  add column if not exists includes jsonb not null default '[]',
  add column if not exists works jsonb not null default '[]',
  add column if not exists cover_alt_ar text, add column if not exists cover_alt_en text,
  add column if not exists cover_title text,
  add column if not exists seo_title_ar text, add column if not exists seo_title_en text,
  add column if not exists seo_desc_ar text, add column if not exists seo_desc_en text,
  add column if not exists schema_extra text,
  add column if not exists faqs jsonb not null default '[]';

-- ─────────── الصلاحيات ───────────
do $$
declare r record;
begin
  for r in select * from (values
      ('services','services'), ('service_phases','services'),
      ('categories','categories'), ('blog_categories','categories'),
      ('tags','tags'), ('authors','seo'), ('pages','seo'), ('media','media')) v(t, p) loop
    execute format('alter table public.%I enable row level security', r.t);
    execute format('drop policy if exists p_owner on public.%I', r.t);
    execute format('create policy p_owner on public.%I for all to authenticated using (public.my_role() = %L) with check (public.my_role() = %L)', r.t, 'owner', 'owner');
    execute format('drop policy if exists p_editor_sel on public.%I', r.t);
    execute format('drop policy if exists p_editor_ins on public.%I', r.t);
    execute format('drop policy if exists p_editor_upd on public.%I', r.t);
    execute format('create policy p_editor_sel on public.%I for select to authenticated using (public.has_perm(%L))', r.t, r.p);
    execute format('create policy p_editor_ins on public.%I for insert to authenticated with check (public.has_perm(%L))', r.t, r.p);
    execute format('create policy p_editor_upd on public.%I for update to authenticated using (public.has_perm(%L)) with check (public.has_perm(%L))', r.t, r.p, r.p);
  end loop;
end $$;
-- القراءة العامة (الموقع)
drop policy if exists p_read on public.blog_categories; create policy p_read on public.blog_categories for select using (true);
drop policy if exists p_read on public.tags;            create policy p_read on public.tags            for select using (true);
drop policy if exists p_read on public.authors;         create policy p_read on public.authors         for select using (true);
drop policy if exists p_read on public.pages;           create policy p_read on public.pages           for select using (true);
drop policy if exists p_read on public.media;           create policy p_read on public.media           for select using (true);
-- الصور: من يملك صلاحية المكتبة يحذف أيضاً
drop policy if exists p_media_del on public.media;
create policy p_media_del on public.media for delete to authenticated using (public.has_perm('media'));

-- المحررون يقرؤون القوائم المرجعية التي تظهر في نماذجهم
drop policy if exists p_ref_read on public.service_phases;
-- (قراءتها عامة أصلاً عبر p_read)

-- رفع الصور واستبدالها وحذفها من المخزن
drop policy if exists media_write on storage.objects;
create policy media_write on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (public.has_perm('projects') or public.has_perm('posts')
    or public.has_perm('services') or public.has_perm('media') or public.has_perm('seo')));
drop policy if exists media_update on storage.objects;
create policy media_update on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.has_perm('media'));
drop policy if exists media_delete on storage.objects;
create policy media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.has_perm('media'));

-- أين تُستخدم صورة؟ (لمنع حذف صورة مستخدمة)
create or replace function public.media_usage(p_url text) returns table(kind text, title text)
language sql stable security definer set search_path = public as $$
  select 'مشروع', title_ar from projects where cover_url = p_url or gallery ? p_url
  union all select 'مقال', title_ar from posts where cover_url = p_url or body_ar like '%'||p_url||'%' or body_en like '%'||p_url||'%'
  union all select 'خدمة', title_ar from services where cover_url = p_url
  union all select 'عميل', name from clients where logo_url = p_url
  union all select 'كاتب', name_ar from authors where avatar_url = p_url
$$;
revoke all on function public.media_usage(text) from public, anon;
grant execute on function public.media_usage(text) to authenticated;

-- استبدال صورة في كل مكان تُستخدم فيه
create or replace function public.media_replace(p_old text, p_new text) returns int
language plpgsql security definer set search_path = public as $$
declare n int := 0; c int;
begin
  if not public.has_perm('media') then raise exception 'not allowed'; end if;
  update projects set cover_url = p_new where cover_url = p_old; get diagnostics c = row_count; n := n + c;
  update projects set gallery = (select coalesce(jsonb_agg(case when x = to_jsonb(p_old) then to_jsonb(p_new) else x end), '[]') from jsonb_array_elements(gallery) x)
    where gallery ? p_old; get diagnostics c = row_count; n := n + c;
  update posts set cover_url = p_new where cover_url = p_old; get diagnostics c = row_count; n := n + c;
  update posts set body_ar = replace(body_ar, p_old, p_new), body_en = replace(body_en, p_old, p_new)
    where body_ar like '%'||p_old||'%' or body_en like '%'||p_old||'%'; get diagnostics c = row_count; n := n + c;
  update services set cover_url = p_new where cover_url = p_old; get diagnostics c = row_count; n := n + c;
  update clients set logo_url = p_new where logo_url = p_old; get diagnostics c = row_count; n := n + c;
  update authors set avatar_url = p_new where avatar_url = p_old; get diagnostics c = row_count; n := n + c;
  update media set url = p_new, updated_at = now() where url = p_old;
  return n;
end $$;
revoke all on function public.media_replace(text, text) from public, anon;
grant execute on function public.media_replace(text, text) to authenticated;

-- ─────────── نقل البيانات الحالية ───────────
insert into public.blog_categories (key, name_ar, name_en, sort) values
  ('tips','نصائح الإنتاج','Production Tips',10), ('mkt','التسويق بالفيديو','Video Marketing',20),
  ('motion','موشن وأنيميشن','Motion',30), ('bts','من الكواليس','Behind the Scenes',40)
on conflict (key) do nothing;
update public.posts p set category_id = c.id from public.blog_categories c
  where p.category_id is null and c.name_ar = p.tag_ar;

insert into public.authors (slug, name_ar, name_en, role_ar, role_en, bio_ar, bio_en, sort)
select 'amr-ali', 'عمرو علي', 'Amr Ali', 'منتج منفذ', 'Executive Producer',
 'خبرة أكثر من 15 عاماً في المجال الفني وصناعة المحتوى البصري. حاصل على دبلوم في الإخراج من أكاديمية نيويورك للأفلام، وشارك في تكوين وإدارة العديد من الفرق الفنية في أكثر من دولة، وفي إنتاج أكثر من 200 عمل فني على مدار 15 عاماً.',
 'Over 15 years in the creative industry and visual content production. Holds a diploma in directing from the New York Film Academy, has built and led creative teams in several countries, and has taken part in producing more than 200 works over 15 years.',
 10
where not exists (select 1 from public.authors where slug = 'amr-ali');
update public.posts set author_id = (select id from public.authors where slug = 'amr-ali') where author_id is null;
update public.services set slug=$q$ideas$q$, lead_ar=$q$قبل أي تصوير نحتاج فكرة واضحة. نجلس معك لنفهم الهدف والجمهور والرسالة، ثم نقترح أفكاراً إبداعية تخدم ذلك، ونخرج بموجز مكتوب تعتمده قبل أن نبدأ.$q$, lead_en=$q$Before any shoot comes a clear idea. We sit with you to understand the goal, audience and message, propose creative directions that serve them, and end with a written brief you approve before we start.$q$, includes=$q$[["جلسة اكتشاف لفهم الهدف والجمهور","A discovery session on goal and audience"],["أكثر من اتجاه إبداعي للمقارنة","Several creative directions to compare"],["مراجع بصرية ولوحات مزاج","Visual references and mood boards"],["موجز إبداعي مكتوب ومعتمد منك","A written creative brief you sign off"],["رسالة رئيسية مختصرة لكل جمهور","A short key message for each audience"]]$q$::jsonb, works=$q$["child-right","asrarco","muhaidib"]$q$::jsonb where slug=$q$creative-ideas$q$;
update public.services set slug=$q$script$q$, lead_ar=$q$نكتب قصصاً بلغة الجمهور السعودي، سواء كان فيلماً قصيراً أو إعلاناً أو حلقة برنامج، ونرفقها بلوح تصوير يوضّح كل لقطة قبل أن نصل إلى موقع التصوير.$q$, lead_en=$q$We write stories in the language of the Saudi audience — short film, commercial or programme episode — with a storyboard that shows every shot before we reach the set.$q$, includes=$q$[["سيناريو كامل بالحوار والوصف","A full script with dialogue and action"],["لوح تصوير يوضّح كل لقطة","A storyboard for every shot"],["نص التعليق الصوتي عند الحاجة","Voiceover copy when needed"],["نسخ مختصرة للمنصات المختلفة","Cut-down versions for each platform"],["جولات مراجعة قبل الاعتماد النهائي","Review rounds before final approval"]]$q$::jsonb, works=$q$["medical-drama","shokran","medical-show"]$q$::jsonb where slug=$q$scriptwriting$q$;
update public.services set slug=$q$campaigns$q$, lead_ar=$q$نحوّل الهدف التسويقي إلى حملة مرحلية: ماذا ننتج، ولأي منصة، ومتى ينشر، وكيف نقيس النتيجة. وتتوزّع الميزانية على القنوات حسب ما يخدم الهدف.$q$, lead_en=$q$We turn a marketing goal into a staged campaign: what to make, for which platform, when it goes out and how we measure it, with the budget split across channels to serve the goal.$q$, includes=$q$[["استراتيجية الحملة ومراحلها","Campaign strategy and stages"],["أهداف قابلة للقياس لكل مرحلة","Measurable goals for each stage"],["خطة محتوى لكل منصة","A content plan for each platform"],["توزيع الميزانية على القنوات","Budget split across channels"],["جدول نشر وإنتاج متكامل","A combined production and publishing schedule"]]$q$::jsonb, works=$q$["tasooma","maiz","muhaidib"]$q$::jsonb where slug=$q$campaign-planning$q$;
update public.services set slug=$q$film$q$, lead_ar=$q$ننتج الأفلام القصيرة والوثائقية والدراما والأفلام المؤسسية بفريق وتجهيزات كاملة، من أول يوم تصوير حتى النسخة النهائية، في الاستوديو أو في المواقع الخارجية.$q$, lead_en=$q$We produce short films, documentaries, drama and corporate films with a full crew and kit, from the first shoot day to the final cut, in studio or on location.$q$, includes=$q$[["إدارة الإنتاج والمواقع والتصاريح","Production, location and permit management"],["اختيار الممثلين والمواهب","Casting and talent"],["فريق تصوير وإضاءة وصوت كامل","A full camera, lighting and sound crew"],["إخراج وإدارة يوم التصوير","Direction and on-set management"],["مونتاج وتلوين وصوت حتى النسخة النهائية","Edit, grade and sound through to final"]]$q$::jsonb, works=$q$["shokran","wasad","trump"]$q$::jsonb where slug=$q$film-production$q$;
update public.services set slug=$q$commercials$q$, lead_ar=$q$إعلانات تلفزيونية ورقمية تبدأ من فكرة تبيع، لا من مشاهد جميلة فقط. نكتب ونصوّر ونسلّم بكل المقاسات التي تحتاجها كل منصة.$q$, lead_en=$q$TV and digital commercials that start from an idea that sells, not just pretty shots. We write, shoot and deliver in every size each platform needs.$q$, includes=$q$[["فكرة وسيناريو مبنيان على هدف الحملة","Idea and script built on the campaign goal"],["تصوير بالممثلين أو المنتج","Shooting with talent or product"],["نسخ 16:9 و1:1 و9:16 للمنصات","16:9, 1:1 and 9:16 versions"],["نسخ قصيرة للإعلانات الممولة","Short cut-downs for paid ads"],["تعليق صوتي وموسيقى ومؤثرات","Voiceover, music and sound design"]]$q$::jsonb, works=$q$["muhaidib","zamalek","asrarco"]$q$::jsonb where slug=$q$commercials$q$;
update public.services set slug=$q$photo$q$, lead_ar=$q$تصوير فوتوغرافي للمنتجات والفعاليات ومقرات الشركات، بإضاءة وتجهيزات احترافية، ويمكن تنفيذه في يوم التصوير نفسه مع الفيديو.$q$, lead_en=$q$Product, event and corporate photography with professional lighting and kit — and it can run on the same day as your video shoot.$q$, includes=$q$[["تصوير المنتجات في الاستوديو","Studio product photography"],["تغطية الفعاليات والمؤتمرات والمعارض","Events, conferences and exhibitions"],["تصوير المقرات وفرق العمل","Offices, facilities and teams"],["معالجة وتلوين الصور","Retouching and colour"],["تسليم بمقاسات الطباعة والمنصات","Delivery sized for print and social"]]$q$::jsonb, works=$q$["maiz","hemmtk","wasad-buildex"]$q$::jsonb where slug=$q$photography$q$;
update public.services set slug=$q$motion$q$, lead_ar=$q$نصمّم ونحرّك فيديوهات تشرح فكرتك بوضوح: إنفوجرافيك متحرك، وأنيميشن ثنائي وثلاثي الأبعاد، ومؤثرات CGI، ومقدّمات وشارات للبرامج.$q$, lead_en=$q$We design and animate videos that explain your idea clearly: animated infographics, 2D and 3D animation, CGI, and openers and idents for shows.$q$, includes=$q$[["فيديو تعريفي للشركة أو المنتج","Company or product explainer"],["إنفوجرافيك متحرك للتقارير والبيانات","Animated infographics for reports and data"],["أنيميشن ثلاثي الأبعاد ومؤثرات CGI","3D animation and CGI"],["مقدّمات وشارات للبرامج والقنوات","Openers and idents for shows and channels"],["تعليق صوتي وموسيقى ومؤثرات","Voiceover, music and sound design"]]$q$::jsonb, works=$q$["trump","far7a","thaqafiya-eid"]$q$::jsonb where slug=$q$motion-animation$q$;
update public.services set slug=$q$editing$q$, lead_ar=$q$المونتاج هو المكان الذي تتشكّل فيه القصة فعلاً. نركّب المادة، ونصحّح الألوان، ونضيف المؤثرات البصرية، ونصمّم الصوت حتى تخرج النسخة النهائية جاهزة لكل منصة.$q$, lead_en=$q$The edit is where the story really takes shape. We cut the footage, grade the colour, add visual effects and design the sound until the final version is ready for every platform.$q$, includes=$q$[["مونتاج القصة والإيقاع","Story and pacing edit"],["تصحيح وتلوين الألوان","Colour correction and grading"],["مؤثرات بصرية وتنظيف اللقطات","Visual effects and shot clean-up"],["تصميم الصوت والمكساج","Sound design and mix"],["ترجمة ونسخ بكل المقاسات","Subtitles and every delivery size"]]$q$::jsonb, works=$q$["medical-show","thaqafiya-eid","se7a"]$q$::jsonb where slug=$q$editing-vfx$q$;
update public.services set slug=$q$identity$q$, lead_ar=$q$نبني هوية بصرية تعكس شخصيتك في كل تفصيل، من الشعار والألوان والخطوط إلى الحركة على الشاشة، ونجمعها في دليل استخدام واضح لفريقك.$q$, lead_en=$q$We build a visual identity that reflects who you are in every detail — logo, colour and type through to motion on screen — gathered in a clear usage guide for your team.$q$, includes=$q$[["شعار ونظام ألوان وخطوط","Logo, colour and type system"],["هوية متحركة وشارات للفيديو","Motion identity and video idents"],["قوالب للسوشيال والعروض","Social and presentation templates"],["دليل استخدام الهوية","A brand usage guide"],["ملفات جاهزة للطباعة والشاشة","Files ready for print and screen"]]$q$::jsonb, works=$q$["mesh","thaqafiya-eid","far7a"]$q$::jsonb where slug=$q$brand-identity$q$;
