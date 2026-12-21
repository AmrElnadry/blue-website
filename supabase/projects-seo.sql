-- خانات SEO للمشاريع (نفس خانات الخدمات والمقالات)
alter table public.projects
  add column if not exists seo_title_ar text,
  add column if not exists seo_title_en text,
  add column if not exists seo_desc_ar text,
  add column if not exists seo_desc_en text,
  add column if not exists schema_extra text;
notify pgrst, 'reload schema';
