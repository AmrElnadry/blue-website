/* ═══════════════════════════════════════════════════════════
   Blue — لوحة التحكم
   ═══════════════════════════════════════════════════════════ */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// روابط الدعوة واستعادة كلمة المرور تصل بـ #access_token…&type=invite|recovery
// أو بـ #error=… لو انتهت صلاحيتها. نقرأها هنا، والمكتبة تستخدم الرمز لتسجيل الدخول.
const AUTH_HASH = new URLSearchParams(location.hash.slice(1));
const AUTH_TYPE = AUTH_HASH.get('type');
const AUTH_ERR  = AUTH_HASH.get('error_code') || AUTH_HASH.get('error');
const sb = createClient(window.SB_URL, window.SB_KEY);
const $  = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ─────────── تنبيهات ─────────── */
function toast(msg, kind = 'ok') {
  const d = document.createElement('div');
  d.className = kind; d.textContent = msg;
  $('#toast').appendChild(d);
  setTimeout(() => { d.style.opacity = '0'; d.style.transition = 'opacity .3s';
    setTimeout(() => d.remove(), 300); }, 3200);
}

/* ─────────── أيقونات ─────────── */
const I = {
  home:'M3 10l9-7 9 7v10a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z',
  film:'M3 4h18v16H3zM7 4v16M17 4v16M3 10h18M3 14h18',
  tag :'M3 7l4-4h14v14l-4 4H3zM16 8h.01',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  pen :'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z',
  user:'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z',
  mail:'M4 4h16v16H4zM4 7l8 6 8-6',
  cog :'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 008.6 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 8.6a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z',
  layer:'M12 2l9 5-9 5-9-5zM3 12l9 5 9-5M3 17l9 5 9-5',
  edit:'M11 4H4v16h16v-7M18.5 2.5a2.1 2.1 0 013 3L12 15l-4 1 1-4z',
  trash:'M3 6h18M8 6V4h8v2M19 6v14H5V6M10 11v6M14 11v6',
  eye:'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 100-6 3 3 0 000 6z',
  img:'M3 3h18v18H3zM3 16l5-5 4 4 3-3 6 6M15.5 8.5h.01',
  hash:'M4 9h16M4 15h16M10 3L8 21M16 3l-2 18',
  doc:'M14 2H6v20h12V6zM14 2v4h4M8 13h8M8 17h5',
  clock:'M12 22a10 10 0 100-20 10 10 0 000 20zM12 6v6l4 2'
};
const ico = (d, cls = 'ic') =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

/* ═══════════════════════════════════════════════════════════
   تعريف الأقسام
   ═══════════════════════════════════════════════════════════ */
/* إعدادات SEO لكل صفحة: عنوان ووصف وأكواد Schema إضافية */
const SEO_BOX = (fallback, faqs = true) => ({ box:'إعدادات SEO', fields:[
  {n:'seo_title', t:'text', i18n:true, label:'عنوان SEO (Title)', count:60,
   hint:'اتركه فارغاً لاستخدام العنوان الأساسي. الأفضل ألا يزيد على 60 حرفاً.'},
  {n:'seo_desc', t:'textarea', i18n:true, rows:3, label:'وصف SEO (Meta description)', count:160,
   hint:`اتركه فارغاً لاستخدام ${fallback}. الأفضل بين 120 و160 حرفاً.`},
  {n:'schema_extra', t:'code', label:'Schema Markup / أكواد إضافية',
   hint:'اختياري: الصق كود JSON-LD كاملاً مع وسم &lt;script&gt;.' + (faqs ? ' الأسئلة الشائعة تُضاف تلقائياً كـ FAQPage من قسمها.' : '')}
]});
const FAQS = {n:'faqs', t:'rep', label:'الأسئلة الشائعة (FAQs)', add:'+ إضافة سؤال',
  item:[{k:'q', label:'السؤال'}, {k:'a', label:'الإجابة', ta:true}],
  hint:'تظهر أسفل الصفحة كقائمة قابلة للفتح، وتُضاف لجوجل كبيانات FAQPage منظّمة.'};
const COVER_META = [{n:'cover_alt', t:'text', i18n:true, label:'وصف الصورة (ALT)',
    hint:'يصف الصورة لمحركات البحث وقارئات الشاشة. اتركه فارغاً لاستخدام العنوان.'},
  {n:'cover_title', t:'text', label:'عنوان الصورة (يظهر عند المرور عليها)'}];

/* آخر جزء من رابط الصفحة. فارغ = يتولّد من الاسم الإنجليزي */
const SLUG = (path, from) => ({n:'slug', t:'slug', from, path, label:'رابط الصفحة (آخر جزء من الـ URL)'});
const slugCol = (path, pub = () => true) => ({h:'الرابط', render:r => !r.slug ? '—' : pub(r)
  ? `<a class="sluglnk" href="${path}${encodeURIComponent(r.slug)}" target="_blank" rel="noopener" dir="ltr" onclick="event.stopPropagation()">${path}${esc(r.slug)}</a>`
  : `<span class="sluglnk" dir="ltr">${path}${esc(r.slug)}</span>`});

const SECTIONS = {
  dash: { label:'نظرة عامة', icon:I.home, custom:'dash' },

  projects: {
    label:'المشاريع', icon:I.film, table:'projects',
    desc:'الأعمال التي تظهر في صفحة «أعمالنا» والصفحة الرئيسية',
    order:[{col:'sort'},{col:'created_at',asc:false}],
    cols:[
      {h:'', render:r => r.cover_url
        ? `<img class="thumb" src="${esc(r.cover_url)}" loading="lazy">`
        : `<div class="nothumb">▣</div>`},
      {h:'المشروع', render:r =>
        `<div class="ttl">${esc(r.title_ar)}</div><div class="sub">${esc(r.title_en)}</div>`},
      {h:'التصنيف', render:r => esc(r._cat || '—')},
      slugCol('/project/', r => r.published),
      {h:'السنة', render:r => r.year || '—'},
      {h:'الحالة', render:r =>
        (r.published ? '<span class="pill on">منشور</span>' : '<span class="pill off">مخفي</span>') +
        (r.featured ? ' <span class="fstar" title="مُبرز في الصفحة الرئيسية" aria-label="مُبرز"><svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg></span>' : '')}
    ],
    fields:[
      {n:'title', t:'text', i18n:true, label:'عنوان المشروع', req:true},
      SLUG('/project/','title_en'),
      {g:[{n:'category_id', t:'ref', ref:'categories', label:'التصنيف'},
          {n:'year', t:'number', label:'السنة', ph:'2025'},
          {n:'client', t:'text', i18n:true, keys:{ar:'client', en:'client_en'}, label:'اسم العميل'}]},
      {n:'video_url', t:'text', label:'رابط الفيديو', dir:'ltr',
       ph:'https://vimeo.com/… أو https://youtube.com/…'},
      {n:'ratio', t:'hidden'}, {n:'duration', t:'hidden'},
      {n:'cover_url', t:'image', label:'صورة الغلاف', frames:'video_url',
       hint:'يُفضّل مقاس عريض 16:9 بعرض 1600 بكسل على الأقل.'},
      {n:'summary', t:'textarea', i18n:true, label:'وصف مختصر',
       hint:'سطر أو سطران يظهران في بطاقة المشروع.'},
      {n:'body', t:'md', i18n:true, label:'تفاصيل المشروع', rows:8},
      SEO_BOX('الوصف المختصر', false),
      {n:'gallery', t:'gallery', label:'معرض الصور'},
      {g:[{n:'published', t:'bool', label:'منشور على الموقع', def:true},
          {n:'featured',  t:'bool', label:'★ إبراز في الصفحة الرئيسية',
           hint:'المشاريع المُبرزة تظهر أولاً في الصفحة الرئيسية.'},
          {n:'sort', t:'number', label:'ترتيب العرض', def:0,
           hint:'الأصغر يظهر أولاً.'}]}
    ]
  },

  categories: {
    label:'التصنيفات', icon:I.tag, table:'categories', perm:'categories',
    desc:'تصنيفات المشاريع المستخدمة في أزرار التصفية',
    order:[{col:'sort'}],
    cols:[
      {h:'التصنيف', render:r =>
        `<div class="ttl">${esc(r.name_ar)}</div><div class="sub">${esc(r.name_en)}</div>`},
      slugCol('/portfolio/'),
      {h:'الترتيب', render:r => r.sort}
    ],
    fields:[
      {n:'name', t:'text', i18n:true, label:'اسم التصنيف', req:true},
      SLUG('/portfolio/','name_en'),
      {n:'key',  t:'slug', from:'name_en', auto:true},
      {n:'sort', t:'number', label:'الترتيب', def:0,
       hint:'ترتيب الزر في فلاتر صفحة الأعمال. الأصغر يظهر أولاً.'}
    ]
  },

  phases: {
    label:'مراحل الإنتاج', icon:I.layer, table:'service_phases', perm:'services',
    desc:'المراحل التي تُجمَّع تحتها الخدمات',
    order:[{col:'sort'}],
    cols:[
      {h:'المرحلة', render:r =>
        `<div class="ttl">${esc(r.name_ar)}</div><div class="sub">${esc(r.name_en)}</div>`},
      {h:'الوصف', render:r => `<div class="sub">${esc((r.note_ar||'').slice(0,70))}</div>`},
      {h:'الترتيب', render:r => r.sort}
    ],
    fields:[
      {n:'name', t:'text', i18n:true, label:'اسم المرحلة', req:true},
      {n:'note', t:'textarea', i18n:true, label:'وصف المرحلة'},
      {n:'sort', t:'number', label:'الترتيب', def:0}
    ]
  },

  services: {
    label:'الخدمات', icon:I.grid, table:'services',
    desc:'الخدمات المعروضة في صفحة «خدماتنا»',
    order:[{col:'sort'}],
    cols:[
      {h:'الخدمة', render:r =>
        `<div class="ttl">${esc(r.title_ar)}</div><div class="sub">${esc(r.title_en)}</div>`},
      slugCol('/service/', r => r.published),
      {h:'المرحلة', render:r => esc(r._phase || '—')},
      {h:'الحالة', render:r =>
        r.published ? '<span class="pill on">منشور</span>' : '<span class="pill off">مخفي</span>'}
    ],
    fields:[
      {n:'title', t:'text', i18n:true, label:'اسم الخدمة', req:true},
      SLUG('/service/','title_en'),
      {n:'phase_id', t:'ref', ref:'service_phases', label:'المرحلة'},
      {n:'desc', t:'textarea', i18n:true, label:'وصف مختصر', rows:2, hint:'سطر يظهر في قائمة الخدمات.'},
      SEO_BOX('مقدّمة الخدمة'),
      {n:'lead', t:'textarea', i18n:true, label:'مقدّمة صفحة الخدمة', rows:4},
      {n:'includes', t:'rep', pair:true, label:'ماذا يشمل العمل', add:'+ إضافة بند', item:[{k:'t', label:'البند'}]},
      {n:'body', t:'md', i18n:true, label:'محتوى إضافي في صفحة الخدمة', rows:8,
       hint:'اختياري. يظهر بعد «ماذا يشمل العمل».'},
      {n:'works', t:'multiref', ref:'projects', val:'slug', label:'أعمال ذات صلة',
       hint:'تظهر في صفحة الخدمة. أول عمل تظهر صورته عند المرور على الخدمة في صفحة «خدماتنا».'},
      {n:'cover_url', t:'image', label:'صورة الخدمة'},
      {g:COVER_META},
      FAQS,
      {g:[{n:'published', t:'bool', label:'منشور', def:true},
          {n:'sort', t:'number', label:'الترتيب', def:0}]}
    ]
  },

  posts: {
    label:'المدونة', icon:I.pen, table:'posts',
    desc:'المقالات والرؤى',
    order:[{col:'published_at',asc:false}],
    cols:[
      {h:'', render:r => r.cover_url
        ? `<img class="thumb" src="${esc(r.cover_url)}" loading="lazy">`
        : `<div class="nothumb">▣</div>`},
      {h:'المقال', render:r =>
        `<div class="ttl">${esc(r.title_ar)}</div><div class="sub">${esc(r.title_en)}</div>`},
      slugCol('/article/', r => r.published),
      {h:'التاريخ', render:r => r.published_at
        ? new Date(r.published_at).toLocaleDateString('ar-EG',
            {year:'numeric',month:'short',day:'numeric'}) : '—'},
      {h:'الحالة', render:r =>
        r.published ? '<span class="pill on">منشور</span>' : '<span class="pill off">مسودة</span>'}
    ],
    fields:[
      {n:'title', t:'text', i18n:true, label:'عنوان المقال', req:true},
      SLUG('/article/','title_en'),
      {n:'excerpt', t:'textarea', i18n:true, label:'مقتطف', rows:3},
      SEO_BOX('المقتطف'),
      {n:'body', t:'md', i18n:true, label:'نص المقال', rows:16},
      {n:'cover_url', t:'image', label:'صورة المقال'},
      {g:COVER_META},
      {g:[{n:'category_id', t:'ref', ref:'blog_categories', label:'القسم', add:true},
          {n:'tag_ids', t:'multiref', ref:'tags', label:'الوسوم (Tags)', add:true}]},
      {g:[{n:'author_id', t:'ref', ref:'authors', label:'الكاتب'},
          {n:'read_minutes', t:'number', label:'دقائق القراءة'}]},
      FAQS,
      {g:[{n:'published', t:'bool', label:'منشور'},
          {n:'published_at', t:'date', label:'تاريخ النشر'}]}
    ]
  },

  blogcats: {
    label:'أقسام المدونة', icon:I.tag, table:'blog_categories', perm:'categories',
    desc:'الأقسام التي تُصنَّف تحتها المقالات وتظهر كأزرار تصفية في المدونة',
    order:[{col:'sort'}],
    cols:[
      {h:'القسم', render:r => `<div class="ttl">${esc(r.name_ar)}</div><div class="sub">${esc(r.name_en)}</div>`},
      slugCol('/blog/'),
      {h:'الترتيب', render:r => r.sort}
    ],
    fields:[
      {n:'name', t:'text', i18n:true, label:'اسم القسم', req:true},
      SLUG('/blog/','name_en'),
      {n:'key', t:'slug', from:'name_en', auto:true},
      {n:'sort', t:'number', label:'الترتيب', def:0, hint:'الأصغر يظهر أولاً.'}
    ]
  },

  tags: {
    label:'الوسوم', icon:I.hash, table:'tags', perm:'tags',
    desc:'قائمة الوسوم (Tags) الثابتة التي تُختار منها وسوم كل مقال',
    order:[{col:'sort'},{col:'name_ar'}],
    cols:[
      {h:'الوسم', render:r => `<div class="ttl">#${esc(r.name_ar)}</div><div class="sub">${esc(r.name_en)}</div>`},
      slugCol('/tag/'),
      {h:'الترتيب', render:r => r.sort}
    ],
    fields:[
      {n:'name', t:'text', i18n:true, label:'اسم الوسم', req:true},
      SLUG('/tag/','name_en'),
      {n:'sort', t:'number', label:'الترتيب', def:0}
    ]
  },

  authors: {
    label:'الكتّاب', icon:I.user, table:'authors', perm:'seo',
    desc:'صفحات تعريف الكتّاب: تُربط بالمقالات وتراها محركات البحث، ولا تظهر في قائمة الموقع',
    order:[{col:'sort'}],
    cols:[
      {h:'', render:r => r.avatar_url ? `<img class="thumb" style="border-radius:50%;width:44px" src="${esc(r.avatar_url)}">` : `<div class="nothumb">●</div>`},
      {h:'الكاتب', render:r => `<div class="ttl">${esc(r.name_ar)}</div><div class="sub">${esc(r.role_ar || '')}</div>`},
      slugCol('/author/')
    ],
    fields:[
      {n:'name', t:'text', i18n:true, label:'الاسم', req:true},
      SLUG('/author/','name_en'),
      {n:'role', t:'text', i18n:true, label:'المسمّى الوظيفي'},
      {n:'bio', t:'textarea', i18n:true, label:'نبذة', rows:6},
      {n:'avatar_url', t:'image', label:'الصورة الشخصية'},
      {n:'links', t:'lines', label:'روابط حساباته', dir:'ltr', ph:'https://www.linkedin.com/in/…',
       hint:'رابط في كل سطر (LinkedIn، IMDb، Behance…). تُضاف لجوجل لتأكيد هوية الكاتب.'},
      {n:'sort', t:'number', label:'الترتيب', def:0}
    ]
  },

  pages: {
    label:'إعدادات الصفحات', icon:I.doc, table:'pages', pk:'key', perm:'seo', noadd:true, nodel:true,
    desc:'عنوان ووصف وأسئلة شائعة لكل صفحة رئيسية في الموقع',
    order:[{col:'sort'}],
    cols:[
      {h:'الصفحة', render:r => `<div class="ttl">${esc(r.label)}</div>`},
      {h:'عنوان SEO', render:r => `<div class="sub">${esc(r.seo_title_ar || '— الافتراضي —')}</div>`},
      {h:'الأسئلة', render:r => (r.faqs || []).length || '—'}
    ],
    fields:[
      {n:'seo_title', t:'text', i18n:true, label:'عنوان SEO (Title)', count:60,
       hint:'اتركه فارغاً لإبقاء العنوان الحالي. الأفضل ألا يزيد على 60 حرفاً.'},
      {n:'seo_desc', t:'textarea', i18n:true, rows:3, label:'وصف SEO (Meta description)', count:160,
       hint:'اتركه فارغاً لإبقاء الوصف الحالي. الأفضل بين 120 و160 حرفاً.'},
      FAQS,
      {n:'schema_extra', t:'code', label:'Schema Markup / أكواد إضافية',
       hint:'اختياري: الصق كود JSON-LD كاملاً مع وسم &lt;script&gt;.'}
    ]
  },

  media: { label:'الصور', icon:I.img, custom:'media', perm:'media',
    desc:'كل صور الموقع في مكان واحد: العنوان والوصف ونص ALT، والاستبدال والحذف' },

  clients: {
    label:'العملاء', icon:I.user, table:'clients',
    desc:'شعارات العملاء في الشريط المتحرك',
    order:[{col:'sort'}],
    cols:[
      {h:'', render:r => r.logo_url
        ? `<img class="thumb" style="object-fit:contain;background:#fff1" src="${esc(r.logo_url)}">`
        : `<div class="nothumb">▣</div>`},
      {h:'العميل', render:r => `<div class="ttl">${esc(r.name)}</div>`},
      {h:'الموقع', render:r => r.website
        ? `<a href="${esc(r.website)}" target="_blank" rel="noopener">${esc(r.website)}</a>` : '—'},
      {h:'الترتيب', render:r => r.sort}
    ],
    fields:[
      {n:'name', t:'text', label:'اسم العميل', req:true},
      {n:'logo_url', t:'image', label:'الشعار'},
      {n:'website', t:'text', label:'الموقع الإلكتروني', dir:'ltr', ph:'https://'},
      {n:'sort', t:'number', label:'الترتيب', def:0}
    ]
  },

  inquiries: {
    label:'الرسائل', icon:I.mail, table:'inquiries', readonly:true,
    desc:'الرسائل الواردة من نموذج «تواصل معنا»',
    order:[{col:'created_at',asc:false}],
    cols:[
      {h:'المُرسِل', render:r =>
        `<div class="ttl">${esc(r.name)}</div><div class="sub" dir="ltr">${esc(r.email||r.phone||'')}</div>`},
      {h:'الخدمة', render:r => esc(r.service || '—')},
      {h:'الرسالة', render:r => `<div class="sub">${esc((r.message||'').slice(0,80))}…</div>`},
      {h:'التاريخ', render:r => new Date(r.created_at).toLocaleDateString('ar-EG',
        {year:'numeric',month:'short',day:'numeric'})},
      {h:'الحالة', render:r => r.status === 'new'
        ? '<span class="pill new">جديدة</span>'
        : `<span class="pill off">${esc({read:'مقروءة',replied:'تم الرد',archived:'مؤرشفة'}[r.status]||r.status)}</span>`}
    ]
  },

  settings: { label:'الإعدادات', icon:I.cog, custom:'settings', perm:'_owner',
    desc:'بيانات التواصل والروابط التي تظهر في كل صفحات الموقع' },

  team: { label:'الفريق', icon:I.user, custom:'team', perm:'_owner',
    desc:'من يدخل لوحة التحكم وصلاحية كل شخص' },

  audit: { label:'سجل التعديلات', icon:I.clock, custom:'audit', perm:'_owner',
    desc:'كل إضافة وتعديل وحذف في لوحة التحكم: من قام به ومتى' }
};

/* الصلاحيات: المالك يرى كل شيء. المحرر يرى الأقسام التي في perms فقط
   (projects و/أو posts) ويضيف ويعدّل بدون حذف.
   الحماية الفعلية في قاعدة البيانات (supabase/roles.sql و permissions.sql)؛ هنا نخفي ما لا يخصّه فقط. */
let role = null, perms = [];
const PERM_NAMES = {
  projects:   'المشاريع',
  posts:      'المدونة',
  services:   'الخدمات ومراحلها',
  categories: 'تصنيفات المشاريع وأقسام المدونة',
  tags:       'الوسوم (Tags)',
  media:      'مكتبة الصور',
  seo:        'إعدادات الصفحات والكتّاب (SEO)'
};
const PERM_DESC = {
  projects:   'الأعمال التي تظهر في «أعمالنا» والصفحة الرئيسية',
  posts:      'المقالات وإعدادات SEO والأسئلة الشائعة لكل مقال',
  services:   'صفحات الخدمات وتفاصيلها وإعدادات SEO لكل خدمة',
  categories: 'إضافة التصنيفات والأقسام وتعديلها',
  tags:       'قائمة الوسوم الثابتة للمقالات',
  media:      'نص ALT والعنوان والوصف لكل صورة، والاستبدال والحذف',
  seo:        'عنوان ووصف وأسئلة الصفحات الرئيسية، وصفحات الكتّاب'
};
const permOf = k => (SECTIONS[k] && SECTIONS[k].perm) || k;
const allowed = k => role === 'owner' || (permOf(k) !== '_owner' && perms.includes(permOf(k)) && k !== 'dash');
const firstSection = () => role === 'owner' ? 'dash' : Object.keys(SECTIONS).find(allowed);
const canDelete = k => allowed(k) && !(SECTIONS[k] || {}).nodel;

/* ═══════════════════════════════════════════════════════════
   المصادقة
   ═══════════════════════════════════════════════════════════ */
let user = null;

async function boot() {
  const { data } = await sb.auth.getSession();
  if (AUTH_HASH.has('access_token') || AUTH_ERR) history.replaceState(null, '', location.pathname + location.search);
  if (data.session && (AUTH_TYPE === 'invite' || AUTH_TYPE === 'recovery')) {
    user = data.session.user; return showPwForm(AUTH_TYPE);
  }
  if (data.session) { user = data.session.user; enterApp(); return; }
  $('#login').style.display = 'grid';
  if (AUTH_ERR) {
    const err = $('#loginErr');
    err.textContent = /expired|otp/i.test(AUTH_ERR)
      ? 'انتهت صلاحية الرابط أو استُخدم من قبل. اضغط «نسيت كلمة المرور؟» بالأسفل ليصلك رابط جديد.'
      : 'تعذّر فتح الرابط. اضغط «نسيت كلمة المرور؟» ليصلك رابط جديد.';
    err.classList.add('on');
  }
}

function showPwForm(type) {
  $('#login').style.display = 'grid';
  $('#loginForm').hidden = true; $('#pwForm').hidden = false;
  $('#pwTitle').textContent = type === 'invite' ? 'أهلاً بك في فريق Blue' : 'كلمة مرور جديدة';
  $('#pwSub').textContent = (type === 'invite' ? 'اختر كلمة مرور لحسابك ' : 'اختر كلمة مرور جديدة لـ ') + '\u2066' + user.email + '\u2069';
  $('#pw1').focus();
}

$('#pwForm').addEventListener('submit', async e => {
  e.preventDefault();
  const err = $('#pwErr'), btn = $('#pwBtn');
  err.classList.remove('on');
  if ($('#pw1').value !== $('#pw2').value) { err.textContent = 'كلمتا المرور غير متطابقتين.'; err.classList.add('on'); return; }
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
  const { error } = await sb.auth.updateUser({ password: $('#pw1').value });
  btn.disabled = false; btn.textContent = 'حفظ والدخول';
  if (error) {
    err.textContent = /should be|least|weak/i.test(error.message) ? 'كلمة المرور قصيرة أو ضعيفة، جرّب كلمة أطول.'
      : /different/i.test(error.message) ? 'اختر كلمة مرور مختلفة عن السابقة.' : error.message;
    err.classList.add('on'); return;
  }
  $('#pwForm').hidden = true; $('#loginForm').hidden = false;
  enterApp();
});

$('#forgot').addEventListener('click', async () => {
  const email = $('#email').value.trim(), err = $('#loginErr');
  err.classList.remove('on'); document.querySelector('.okmsg')?.remove();
  if (!email) { err.textContent = 'اكتب بريدك الإلكتروني أولاً ثم اضغط «نسيت كلمة المرور؟».'; err.classList.add('on'); $('#email').focus(); return; }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/admin/' });
  if (error) { err.textContent = /seconds/i.test(error.message) ? 'انتظر دقيقة ثم حاول مرة أخرى.' : /rate/i.test(error.message) ? 'وصلنا للحد الأقصى من رسائل البريد في الساعة. حاول مرة أخرى بعد ساعة.' : error.message; err.classList.add('on'); return; }
  err.insertAdjacentHTML('afterend', '<div class="okmsg">لو البريد مسجّل عندنا، سيصلك رابط لاختيار كلمة مرور جديدة خلال دقائق.</div>');
});

$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = $('#loginBtn'), err = $('#loginErr');
  err.classList.remove('on');
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
  const { data, error } = await sb.auth.signInWithPassword({
    email: $('#email').value.trim(), password: $('#pass').value });
  btn.disabled = false; btn.textContent = 'دخول';
  if (error) {
    err.textContent = /invalid/i.test(error.message)
      ? 'البريد أو كلمة المرور غير صحيحة.' : error.message;
    err.classList.add('on'); return;
  }
  user = data.user; enterApp();
});

$('#logout').addEventListener('click', async () => {
  await sb.auth.signOut(); location.reload();
});

async function enterApp() {
  $('#login').style.display = 'none';
  $('#app').classList.add('on');
  const { data: me } = await sb.from('team').select('role,perms').eq('user_id', user.id).maybeSingle();
  role = me ? me.role : null; perms = (me && me.perms) || [];
  $('#who').textContent = user.email + (role === 'editor' ? ' · محرر' : '');
  if (!role || (role === 'editor' && !perms.length)) {
    $('#nav').innerHTML = '';
    $('#pTitle').textContent = 'لا توجد صلاحية';
    $('#pSub').textContent = '';
    $('#view').innerHTML = `<div class="tbl-wrap"><div class="empty">
      حسابك مسجّل، لكن لم تُمنح له صلاحية بعد.<br>اطلب من مالك الحساب إضافتك من قسم «الفريق».</div></div>`;
    return;
  }
  buildNav();
  go(location.hash.slice(1) || firstSection());
}

/* ═══════════════════════════════════════════════════════════
   التنقّل
   ═══════════════════════════════════════════════════════════ */
let current = 'dash';
const counts = {};

function buildNav() {
  $('#nav').innerHTML = Object.entries(SECTIONS).filter(([k]) => allowed(k)).map(([k, s]) =>
    `<button data-k="${k}">${ico(s.icon)}<span>${s.label}</span>
      <span class="count" id="c-${k}" style="display:none"></span></button>`).join('');
  $('#nav').querySelectorAll('button').forEach(b =>
    b.onclick = () => { go(b.dataset.k); $('#aside').classList.remove('open'); });
}

$('#menuBtn').onclick = () => $('#aside').classList.toggle('open');

function go(k) {
  if (!SECTIONS[k] || !allowed(k)) k = firstSection();
  current = k; location.hash = k;
  const s = SECTIONS[k];
  $('#nav').querySelectorAll('button').forEach(b =>
    b.classList.toggle('on', b.dataset.k === k));
  $('#pTitle').textContent = s.label;
  $('#pSub').textContent = s.desc || '';
  $('#pTools').innerHTML = (s.table && !s.readonly && !s.noadd)
    ? (k === 'projects' ? `<button class="btn ghost" id="impBtn">استيراد من فيديو</button>` : '') +
      `<button class="btn" id="addBtn">+ إضافة</button>` : '';
  if ($('#addBtn')) $('#addBtn').onclick = () => openForm(k, null);
  if ($('#impBtn')) $('#impBtn').onclick = () => openImport();
  $('#view').innerHTML = '<div class="loading"><span class="spin"></span></div>';
  if (s.custom === 'dash')      renderDash();
  else if (s.custom === 'settings') renderSettings();
  else if (s.custom === 'team')     renderTeam();
  else if (s.custom === 'media')    renderMedia();
  else if (s.custom === 'audit')    renderAudit();
  else                          renderList(k);
}

/* ═══════════════════════════════════════════════════════════
   جلب البيانات
   ═══════════════════════════════════════════════════════════ */
const cache = {};
async function lookup(table) {
  if (cache[table]) return cache[table];
  const { data } = await sb.from(table).select('*').order('sort').order('created_at', { ascending: false });
  cache[table] = data || [];
  return cache[table];
}

async function renderList(k) {
  const s = SECTIONS[k];
  let q = sb.from(s.table).select('*');
  (s.order || []).forEach(o => q = q.order(o.col, { ascending: o.asc !== false }));
  const { data, error } = await q;
  if (error) { $('#view').innerHTML = `<div class="empty">تعذّر الجلب: ${esc(error.message)}</div>`; return; }

  counts[k] = data.length;
  const c = $(`#c-${k}`);
  if (c) { c.textContent = data.length; c.style.display = data.length ? '' : 'none'; }

  // أسماء مرجعية
  if (k === 'projects') {
    const cats = await lookup('categories');
    data.forEach(r => r._cat = (cats.find(c => c.id === r.category_id) || {}).name_ar);
  }
  if (k === 'services') {
    const ph = await lookup('service_phases');
    data.forEach(r => r._phase = (ph.find(p => p.id === r.phase_id) || {}).name_ar);
  }

  if (!data.length) {
    $('#view').innerHTML =
      `<div class="tbl-wrap"><div class="empty"><div class="big">▦</div>
       لا توجد عناصر بعد.${s.readonly ? '' : ' اضغط «إضافة» للبدء.'}</div></div>`;
    return;
  }

  $('#view').innerHTML = `<div class="tbl-wrap"><table>
    <thead><tr>${s.cols.map(c => `<th>${c.h}</th>`).join('')}<th></th></tr></thead>
    <tbody>${data.map((r, i) => `<tr data-i="${i}">
      ${s.cols.map(c => `<td>${c.render(r)}</td>`).join('')}
      <td><div class="acts">
        ${s.readonly
          ? `<button class="icbtn" data-a="view" title="عرض">${ico(I.eye,'')}</button>`
          : `<button class="icbtn" data-a="edit" title="تعديل">${ico(I.edit,'')}</button>`}
        ${canDelete(k) ? `<button class="icbtn del" data-a="del" title="حذف">${ico(I.trash,'')}</button>` : ''}
      </div></td></tr>`).join('')}</tbody></table></div>`;

  $('#view').querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    const row = data[+b.closest('tr').dataset.i];
    if (b.dataset.a === 'del')  del(k, row);
    else if (b.dataset.a === 'view') viewRow(k, row);
    else openForm(k, row);
  });
}

async function del(k, row) {
  const name = row.title_ar || row.name_ar || row.name || row.label || 'هذا العنصر';
  if (!confirm(`حذف «${name}» نهائياً؟\nلا يمكن التراجع عن هذا الإجراء.`)) return;
  const pk = SECTIONS[k].pk || 'id';
  const { error } = await sb.from(SECTIONS[k].table).delete().eq(pk, row[pk]);
  if (error) return toast('تعذّر الحذف: ' + error.message, 'bad');
  toast('تم الحذف'); delete cache[SECTIONS[k].table]; renderList(k);
}

/* ═══════════════════════════════════════════════════════════
   رفع الملفات
   ═══════════════════════════════════════════════════════════ */
async function upload(file, register = true) {
  const ext  = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb.storage.from('media').upload(name, file,
    { cacheControl: '31536000', upsert: false });
  if (error) throw error;
  const url = sb.storage.from('media').getPublicUrl(name).data.publicUrl;
  if (register) await sb.from('media').insert({ url, path: name }).then(() => {}, () => {});
  return url;
}

/* ═══════════════════════════════════════════════════════════
   النموذج
   ═══════════════════════════════════════════════════════════ */
let formState = {};

function flat(fields) {
  return fields.flatMap(f => f.g ? f.g : f.box ? flat(f.fields) : [f]);
}
/* اسم العمود في قاعدة البيانات لكل لغة (keys يسمح بأسماء مخصّصة مثل client / client_en) */
const keyOf  = (f, lang) => f.keys ? f.keys[lang] : (f.i18n && f.t !== 'rep') ? `${f.n}_${lang}` : f.n;
const keysOf = f => (f.i18n && f.t !== 'rep') ? [keyOf(f, 'ar'), keyOf(f, 'en')] : [f.n];
const optName = o => o.name_ar || o.title_ar || o.label || o.name || '';

function fieldHTML(f, v, lang) {
  if (f.auto || f.t === 'hidden') return '';
  const name = keyOf(f, lang);
  const val  = v[name];
  const dir  = f.dir || (f.i18n && lang === 'en' ? 'ltr' : (f.t === 'slug' ? 'ltr' : 'rtl'));
  const lbl  = `<label>${f.label}${f.req ? ' <span class="req">*</span>' : ''}</label>`;
  const hint = f.hint ? `<div class="hint">${f.hint}</div>` : '';

  const cnt = f.count ? `<span class="cnt" data-cnt="${name}" data-max="${f.count}"></span>` : '';
  switch (f.t) {
    case 'slug':
      return `<div class="field">${lbl}<div class="slugrow" dir="ltr"><span class="pre">blue-network.sa${f.path}</span>
        <input class="inp" data-f="${name}" dir="ltr" value="${esc(val)}" placeholder="يتولّد من الاسم الإنجليزي" spellcheck="false" autocapitalize="off"></div>
        <div class="slugprev" data-slugprev="${name}" data-path="${f.path}" data-old="${esc(val)}"></div></div>`;
    case 'md':
      return `<div class="field">${lbl}<div class="mdbar" data-md="${name}">${MD_TOOLS.map(([a, t, ic]) =>
          `<button type="button" data-mda="${a}" title="${t}">${ic}</button>`).join('')}</div>
        <textarea class="inp mdta" data-f="${name}" dir="${dir}" rows="${f.rows || 10}">${esc(val)}</textarea>
        <div class="htmlbox" hidden><textarea class="inp code" dir="ltr" rows="8" spellcheck="false"
          placeholder="الصق كود HTML هنا"></textarea>
          <div class="htmlacts"><button type="button" class="btn sm" data-html="go">إدراج الكود</button>
          <button type="button" class="btn ghost sm" data-html="x">إلغاء</button></div></div>
        ${hint || '<div class="hint">## عنوان رئيسي · ### عنوان فرعي · **خط عريض** · - قائمة · > اقتباس · [نص](رابط)</div>'}</div>`;
    case 'code':
      return `<div class="field">${lbl}<textarea class="inp code" data-f="${name}" dir="ltr" rows="${f.rows || 6}"
        spellcheck="false">${esc(val)}</textarea>${hint}</div>`;
    case 'lines':
      return `<div class="field">${lbl}<textarea class="inp" data-f="${name}" data-lines="1" dir="${dir}" rows="${f.rows || 3}"
        placeholder="${f.ph || ''}">${esc((val || []).join('\n'))}</textarea>${hint}</div>`;
    case 'rep':
      return `<div class="field">${lbl}<div data-rep="${f.n}" data-l="${lang}">${repBox(f, lang)}</div>${hint}</div>`;
    case 'multiref':
      return `<div class="field">${lbl}<div data-mref="${f.n}">${mrefBox(f)}</div>${hint}</div>`;
    case 'textarea':
      if (f.count) return `<div class="field">${lbl}<textarea class="inp" data-f="${name}" dir="${dir}"
        rows="${f.rows || 4}" placeholder="${f.ph || ''}">${esc(val)}</textarea>${cnt}${hint}</div>`;
      return `<div class="field">${lbl}<textarea class="inp" data-f="${name}" dir="${dir}"
        rows="${f.rows || 4}" placeholder="${f.ph || ''}">${esc(val)}</textarea>${hint}</div>`;
    case 'bool':
      return `<div class="field"><label class="chk"><input type="checkbox" data-f="${name}"
        ${val ? 'checked' : ''}><span>${f.label}</span></label>${hint}</div>`;
    case 'number':
      return `<div class="field">${lbl}<input class="inp" type="number" data-f="${name}"
        dir="ltr" value="${val ?? ''}" placeholder="${f.ph || ''}">${hint}</div>`;
    case 'date':
      return `<div class="field">${lbl}<input class="inp" type="date" data-f="${name}" dir="ltr"
        value="${val ? new Date(val).toISOString().slice(0,10) : ''}">${hint}</div>`;
    case 'ref':
      return `<div class="field">${lbl}<div class="selrow"><select class="inp" data-f="${name}">
        <option value="">— بدون —</option>
        ${(cache[f.ref] || []).map(o =>
          `<option value="${o.id}" ${o.id === val ? 'selected' : ''}>${esc(optName(o))}</option>`).join('')}
        </select>${f.add ? `<button type="button" class="btn ghost sm" data-quick="${f.ref}" data-for="${name}" title="إضافة جديد">+</button>` : ''}</div>${hint}</div>`;
    case 'image':
      return `<div class="field">${lbl}<div data-img="${name}">${imgBox(name, val)}</div>${f.frames ? `
        <button type="button" class="btn ghost sm framesbtn" data-frames="${name}" data-src="${f.frames}">🎞 اختيار لقطة من الفيديو</button>
        <div class="frames" data-framesbox="${name}"></div>` : ''}${hint}</div>`;
    case 'gallery':
      return `<div class="field">${lbl}<div data-gal="${name}">${galBox(name, val || [])}</div>${hint}</div>`;
    default:
      return `<div class="field">${lbl}<input class="inp" data-f="${name}" dir="${dir}"
        value="${esc(val)}" placeholder="${f.ph || ''}">${cnt}${hint}</div>`;
  }
}

const imgBox = (name, url) => url
  ? `<div class="prev"><img src="${esc(url)}"><button type="button" class="rm" data-rm="${name}">&times;</button></div>`
  : `<div class="drop" data-drop="${name}"><div class="ic">⬆</div>
     <div class="t">اسحب الصورة هنا أو اضغط للاختيار</div>
     <div class="upbar"><i></i></div></div>`;

const galBox = (name, arr) =>
  `<div class="drop" data-drop="${name}" data-multi="1"><div class="ic">⬆</div>
    <div class="t">اسحب الصور هنا أو اضغط للاختيار (يمكن اختيار عدة صور)</div>
    <div class="upbar"><i></i></div></div>
   <div class="gal">${arr.map((u, i) =>
    `<div class="prev"><img src="${esc(u)}">
     <button type="button" class="rm" data-galrm="${name}" data-i="${i}">&times;</button></div>`).join('')}</div>`;

/* ─────────── قوائم متكررة: الأسئلة الشائعة وبنود الخدمة ───────────
   الأسئلة تُحفظ [{q_ar,a_ar,q_en,a_en}]، والبنود [[عربي, إنجليزي]] */
const repGet = (f, it, k, lang) => f.pair ? (it[lang === 'ar' ? 0 : 1] || '') : (it[`${k}_${lang}`] || '');
function repBox(f, lang) {
  const arr = formState[f.n] || [];
  const dir = lang === 'en' ? 'ltr' : 'rtl';
  return `<div class="rep">${arr.map((it, i) => `<div class="repit">
      <span class="repn">${i + 1}</span><div class="repf">${f.item.map(x => x.ta
        ? `<textarea class="inp" rows="3" dir="${dir}" placeholder="${x.label}${lang === 'en' ? ' (English)' : ''}" data-ri="${i}" data-rk="${x.k}" data-rl="${lang}" data-rn="${f.n}">${esc(repGet(f, it, x.k, lang))}</textarea>`
        : `<input class="inp" dir="${dir}" placeholder="${x.label}${lang === 'en' ? ' (English)' : ''}" data-ri="${i}" data-rk="${x.k}" data-rl="${lang}" data-rn="${f.n}" value="${esc(repGet(f, it, x.k, lang))}">`).join('')}</div>
      <div class="repact">${i ? `<button type="button" class="icbtn" data-rup="${f.n}" data-i="${i}" title="لأعلى">↑</button>` : ''}
      <button type="button" class="icbtn del" data-rdel="${f.n}" data-i="${i}" title="حذف">${ico(I.trash, '')}</button></div>
    </div>`).join('')}</div>
    <button type="button" class="btn ghost sm" data-radd="${f.n}">${f.add || '+ إضافة'}</button>`;
}
/* اختيار متعدد من قائمة (الوسوم، الأعمال ذات الصلة) */
function mrefBox(f) {
  const list = cache[f.ref] || [], key = f.val || 'id', sel = formState[f.n] || [];
  const byKey = v => list.find(o => o[key] === v);
  return `<div class="chips">${sel.map(v => `<span class="chip">${esc(optName(byKey(v) || {}) || v)}
      <button type="button" data-mrm="${f.n}" data-v="${esc(v)}" aria-label="إزالة">&times;</button></span>`).join('') || '<span class="sub">لم يُختر شيء بعد</span>'}</div>
    <div class="selrow"><select class="inp" data-madd="${f.n}"><option value="">— اختر لإضافته —</option>
      ${list.filter(o => !sel.includes(o[key])).map(o => `<option value="${esc(o[key])}">${esc(optName(o))}</option>`).join('')}</select>
      ${f.add ? `<button type="button" class="btn ghost sm" data-quick="${f.ref}" data-mfor="${f.n}" title="إضافة جديد">+</button>` : ''}</div>`;
}
/* شريط أدوات محرر المقال (Markdown) */
const MD_TOOLS = [
  ['b', 'خط عريض', '<b>B</b>'], ['h2', 'عنوان رئيسي', 'H2'], ['h3', 'عنوان فرعي', 'H3'],
  ['ul', 'قائمة نقطية', '•≡'], ['ol', 'قائمة مرقّمة', '1≡'], ['q', 'اقتباس', '❝'],
  ['link', 'رابط', '🔗'], ['img', 'إدراج صورة', '🖼'], ['tbl', 'جدول', '▦'], ['html', 'لصق كود HTML', '&lt;/&gt; كود']
];
/* تحويل النص المنسّق المنسوخ من Word أو Google Docs لتنسيق المحرّر. كود HTML نفسه لا يمر من هنا: يُحفظ كما هو */
function htmlToMd(html) {
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  const okUrl = u => /^(https?:\/\/|\/)/.test(u || '') ? u.replace(/[()\s]/g, encodeURIComponent) : '';
  const SKIP = /^(SCRIPT|STYLE|NOSCRIPT|IFRAME|OBJECT|EMBED|svg|SVG|BUTTON|FORM|INPUT|SELECT|TEXTAREA|HEAD|TITLE|META|LINK|TEMPLATE)$/;
  const BLOCK = /^(P|DIV|SECTION|ARTICLE|HEADER|FOOTER|MAIN|ASIDE|FIGURE|FIGCAPTION|H[1-6]|UL|OL|LI|BLOCKQUOTE|TABLE|PRE|HR|DL|DT|DD)$/;
  const clean = t => t.replace(/[\s\u00a0]+/g, ' ');
  // نص سطر واحد مع الخط العريض والروابط والصور
  const inline = n => {
    if (n.nodeType === 3) return clean(n.nodeValue);
    if (n.nodeType !== 1 || SKIP.test(n.tagName)) return '';
    const kids = () => [...n.childNodes].map(inline).join('');
    switch (n.tagName) {
      case 'BR': return ' ';
      case 'IMG': { const u = okUrl(n.getAttribute('src')); return u ? `![${clean(n.getAttribute('alt') || '').replace(/[\[\]]/g, '')}](${u})` : ''; }
      case 'A': { const t = kids().trim(), u = okUrl(n.getAttribute('href'));
        return t && u && !t.startsWith('![') ? `[${t.replace(/[\[\]]/g, '')}](${u})` : t; }
      case 'B': case 'STRONG': { const t = kids(); return t.trim() ? ` **${t.trim()}** ` : t; }
      default: return kids();
    }
  };
  const out = [];
  const para = t => { t = t.replace(/ {2,}/g, ' ').replace(/\*\* \*\*/g, ' ').trim(); if (t) out.push(t); };
  const walk = n => {
    let buf = '';
    const flush = () => { para(buf); buf = ''; };
    for (const c of n.childNodes) {
      if (c.nodeType === 1 && SKIP.test(c.tagName)) continue;
      if (c.nodeType !== 1 || !BLOCK.test(c.tagName)) {
        if (c.nodeType === 1 && c.tagName === 'BR' && /\S/.test(buf)) { flush(); continue; }
        buf += inline(c); continue;
      }
      flush();
      const t = c.tagName;
      if (/^H[12]$/.test(t)) { const x = inline(c).replace(/\*\*/g, '').trim(); if (x) out.push('## ' + x); }
      else if (/^H[3-6]$/.test(t)) { const x = inline(c).replace(/\*\*/g, '').trim(); if (x) out.push('### ' + x); }
      else if (t === 'UL' || t === 'OL') {
        const items = [...c.children].filter(li => li.tagName === 'LI').map(li => inline(li).replace(/ {2,}/g, ' ').trim()).filter(Boolean);
        if (items.length) out.push(items.map((x, i) => (t === 'OL' ? `${i + 1}. ` : '- ') + x).join('\n'));
      }
      else if (t === 'BLOCKQUOTE') { const x = inline(c).replace(/ {2,}/g, ' ').trim(); if (x) out.push('> ' + x); }
      else if (t === 'TABLE') {
        const rows = [...c.querySelectorAll('tr')].map(tr => [...tr.children].map(td => inline(td).replace(/ {2,}/g, ' ').replace(/\|/g, '/').trim()));
        const w = Math.max(0, ...rows.map(r => r.length));
        if (rows.length && w) out.push([rows[0], Array(w).fill('---'), ...rows.slice(1)]
          .map(r => '| ' + Array.from({ length: w }, (_, i) => r[i] || ' ').join(' | ') + ' |').join('\n'));
      }
      else if (t === 'HR') {}
      else if (t === 'PRE') para(clean(c.textContent));
      else walk(c);   // p / div / section … ممكن يكون جوّاها عناوين أو قوائم
    }
    flush();
  };
  walk(doc.body);
  return out.join('\n\n');
}
/* إدراج كتلة محتوى مكان المؤشر، مفصولة بسطر فاضي عن اللي قبلها وبعدها */
function mdInsert(ta, md) {
  const a = ta.selectionStart, z = ta.selectionEnd, v = ta.value;
  const pre = v.slice(0, a).replace(/\s*$/, ''), post = v.slice(z).replace(/^\s*/, '');
  const head = (pre ? pre + '\n\n' : '') + md;
  ta.value = head + (post ? '\n\n' + post : '');
  ta.focus(); ta.setSelectionRange(head.length, head.length);
  ta.dispatchEvent(new Event('input'));
}
/* كود HTML يُحفظ كما هو بين سطرين ```html و ``` ، والموقع يعرضه بتنسيقه (rawHtml في site.js) */
const rawBlock = html => '```html\n' + html.replace(/\r/g, '').replace(/^\s*```.*$/gm, '').trim() + '\n```';
const looksHtml = t => /<\/?(p|div|h[1-6]|ul|ol|li|table|tr|td|strong|b|a|br|img|span|section|article|blockquote)\b[^>]*>/i.test(t);

function mdApply(ta, a) {
  const s0 = ta.selectionStart, s1 = ta.selectionEnd, v = ta.value, selT = v.slice(s0, s1);
  const lineStart = v.lastIndexOf('\n', s0 - 1) + 1;
  const put = (txt, from = s0, to = s1, cur) => {
    ta.value = v.slice(0, from) + txt + v.slice(to);
    const c = cur ?? from + txt.length; ta.focus(); ta.setSelectionRange(c, c);
    ta.dispatchEvent(new Event('input'));
  };
  const prefix = p => {
    const block = v.slice(lineStart, s1);
    put(block.split('\n').map((l, i) => (p === '1. ' ? `${i + 1}. ` : p) + l.replace(/^(#{2,3} |[-*] |\d+[.)] |> )/, '')).join('\n'), lineStart, s1);
  };
  if (a === 'b') return put(`**${selT || 'نص عريض'}**`);
  if (a === 'h2') return prefix('## ');
  if (a === 'h3') return prefix('### ');
  if (a === 'ul') return prefix('- ');
  if (a === 'ol') return prefix('1. ');
  if (a === 'q') return prefix('> ');
  if (a === 'link') {
    const u = prompt('الرابط (يبدأ بـ https:// أو / لصفحة داخل الموقع):', 'https://');
    if (u && u !== 'https://') put(`[${selT || 'نص الرابط'}](${u.trim()})`);
    return;
  }
  if (a === 'html') {
    const box = ta.closest('.field').querySelector('.htmlbox');
    box.hidden = !box.hidden; if (!box.hidden) box.querySelector('textarea').focus();
    return;
  }
  if (a === 'tbl') return put(`\n| العمود الأول | العمود الثاني |\n| --- | --- |\n| … | … |\n`);
  if (a === 'img') {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    i.onchange = async () => {
      if (!i.files[0]) return;
      try { toast('جاري رفع الصورة…'); const url = await upload(i.files[0]);
        const alt = prompt('وصف الصورة (ALT) لمحركات البحث:', '') || '';
        put(`\n![${alt}](${url})\n`, ta.selectionStart, ta.selectionEnd);
      } catch (e) { toast('تعذّر الرفع: ' + e.message, 'bad'); }
    };
    i.click();
  }
}

async function openForm(k, row) {
  const s = SECTIONS[k];
  // تحميل القوائم المرجعية
  for (const f of flat(s.fields)) if (f.t === 'ref' || f.t === 'multiref') await lookup(f.ref);

  formState = JSON.parse(JSON.stringify(row || {}));
  if (!row) flat(s.fields).forEach(f => {
    if (f.def !== undefined) formState[f.n] = f.def;
  });

  const hasI18n = flat(s.fields).some(f => f.i18n);
  const body = hasI18n
    ? `<div class="lang-tabs"><button data-l="ar" class="on">عربي</button>
        <button data-l="en">English</button></div>
       <div class="pane on" data-p="ar">${s.fields.map(f => grp(f, formState, 'ar')).join('')}</div>
       <div class="pane" data-p="en">${s.fields.map(f => grp(f, formState, 'en')).join('')}</div>`
    : s.fields.map(f => grp(f, formState, 'ar')).join('');

  $('#mTitle').textContent = (row ? 'تعديل: ' : 'إضافة ') +
    (row ? (row.title_ar || row.name_ar || row.name || row.label || '') : s.label.replace(/^ال/, ''));
  $('#mBody').innerHTML = body;
  $('#modal').classList.add('on');
  wire(k);
  $('#mSave').onclick = () => save(k, row);
}

/* يرسم مجموعة أو حقلاً مفرداً، ويُخفي الحقول غير المتعلقة باللغة في لسان english */
function grp(f, v, lang) {
  if (f.box) {
    const inner = f.fields.map(x => grp(x, v, lang)).join('');
    if (!inner) return '';
    const has = f.fields.some(x => keysOf(x).some(key => String(v[key] ?? '').trim()));
    return `<details class="fbox"${has ? ' open' : ''}><summary>${f.box}</summary><div class="fboxin">${inner}</div></details>`;
  }
  if (f.g) {
    const items = lang === 'en' ? f.g.filter(x => x.i18n) : f.g;
    if (!items.length) return '';
    return `<div class="row c${items.length}">${items.map(x => fieldHTML(x, v, lang)).join('')}</div>`;
  }
  if (lang === 'en' && !f.i18n && f.t !== 'rep') return '';
  return fieldHTML(f, v, lang);
}

function wire(k) {
  const M = $('#mBody');

  M.querySelectorAll('.lang-tabs button').forEach(b => b.onclick = () => {
    M.querySelectorAll('.lang-tabs button').forEach(x => x.classList.toggle('on', x === b));
    M.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.dataset.p === b.dataset.l));
  });

  M.querySelectorAll('[data-f]').forEach(el => {
    const h = () => {
      formState[el.dataset.f] = el.type === 'checkbox' ? el.checked
        : el.type === 'number' ? (el.value === '' ? null : +el.value)
        : el.dataset.lines ? el.value.split('\n').map(x => x.trim()).filter(Boolean)
        : el.value;
      const c = M.querySelector(`[data-cnt="${el.dataset.f}"]`);
      if (c) { const n = el.value.length, mx = +c.dataset.max; c.textContent = `${n} / ${mx}`; c.classList.toggle('over', n > mx); }
    };
    el.addEventListener('input', h); el.addEventListener('change', h);
    if (M.querySelector(`[data-cnt="${el.dataset.f}"]`)) h();
  });
  wireExtras(k);

  // رابط الصفحة: يتولّد من الاسم الإنجليزي للعناصر الجديدة حتى يكتبه المحرر بنفسه، مع معاينة للرابطين
  const s = SECTIONS[k];
  flat(s.fields).filter(f => f.t === 'slug' && f.path).forEach(f => {
    const src = M.querySelector(`[data-f="${f.from}"]`), dst = M.querySelector(`[data-f="${f.n}"]`);
    const box = M.querySelector(`[data-slugprev="${f.n}"]`);
    if (!dst || dst.dataset.wired) return;
    dst.dataset.wired = '1';
    const show = () => {
      const v = slugify(dst.value), old = box.dataset.old, u = `https://blue-network.sa`;
      box.innerHTML = !v ? '<span>اتركه فارغاً ليتولّد من الاسم الإنجليزي.</span>'
        : `<span>عربي: <bdi dir="ltr">${u}${f.path}${esc(v)}</bdi></span><span>إنجليزي: <bdi dir="ltr">${u}/en${f.path}${esc(v)}</bdi></span>`
          + (old && v !== old ? `<span class="chg">بعد الحفظ الرابط القديم <bdi dir="ltr">${f.path}${esc(old)}</bdi> هيبطّل يفتح.</span>` : '');
    };
    if (src && !dst.value) src.addEventListener('input', () => {
      if (dst.dataset.touched) return;
      dst.value = slugify(src.value); formState[f.n] = dst.value; show();
    });
    dst.addEventListener('input', () => { dst.dataset.touched = dst.value ? '1' : ''; show(); });
    dst.addEventListener('blur', () => { dst.value = slugify(dst.value); formState[f.n] = dst.value; show(); });
    show();
  });

  // الرفع
  M.querySelectorAll('[data-drop]').forEach(d => {
    const name  = d.dataset.drop;
    const multi = !!d.dataset.multi;
    const pick = () => {
      const i = document.createElement('input');
      i.type = 'file'; i.accept = 'image/*'; i.multiple = multi;
      i.onchange = () => handleFiles(name, [...i.files], multi, d, k);
      i.click();
    };
    d.onclick = pick;
    d.ondragover = e => { e.preventDefault(); d.classList.add('over'); };
    d.ondragleave = () => d.classList.remove('over');
    d.ondrop = e => { e.preventDefault(); d.classList.remove('over');
      handleFiles(name, [...e.dataTransfer.files], multi, d, k); };
  });

  wireFrames(k);

  M.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => {
    const n = b.dataset.rm; formState[n] = null;
    b.closest(`[data-img="${n}"]`).innerHTML = imgBox(n, null); wire(k);
  });

  M.querySelectorAll('[data-galrm]').forEach(b => b.onclick = () => {
    const n = b.dataset.galrm;
    formState[n] = (formState[n] || []).filter((_, i) => i !== +b.dataset.i);
    b.closest(`[data-gal="${n}"]`).innerHTML = galBox(n, formState[n]); wire(k);
  });
}

function wireExtras(k) {
  const M = $('#mBody'), s = SECTIONS[k], fld = n => flat(s.fields).find(f => f.n === n);
  const redrawRep = n => M.querySelectorAll(`[data-rep="${n}"]`).forEach(b => { b.innerHTML = repBox(fld(n), b.dataset.l); });
  const redrawM = n => M.querySelectorAll(`[data-mref="${n}"]`).forEach(b => { b.innerHTML = mrefBox(fld(n)); });
  M.querySelectorAll('[data-rn]').forEach(el => el.oninput = () => {
    const f = fld(el.dataset.rn), arr = formState[f.n] = formState[f.n] || [], i = +el.dataset.ri;
    if (f.pair) { const p = arr[i] = arr[i] || ['', '']; p[el.dataset.rl === 'ar' ? 0 : 1] = el.value; }
    else (arr[i] = arr[i] || {})[`${el.dataset.rk}_${el.dataset.rl}`] = el.value;
  });
  M.querySelectorAll('[data-radd]').forEach(b => b.onclick = () => {
    const f = fld(b.dataset.radd);
    (formState[f.n] = formState[f.n] || []).push(f.pair ? ['', ''] : {});
    redrawRep(f.n); wire(k);
    const box = b.closest('[data-rep]'); box.querySelector('.repit:last-child input, .repit:last-child textarea')?.focus();
  });
  M.querySelectorAll('[data-rdel]').forEach(b => b.onclick = () => {
    const n = b.dataset.rdel; formState[n].splice(+b.dataset.i, 1); redrawRep(n); wire(k);
  });
  M.querySelectorAll('[data-rup]').forEach(b => b.onclick = () => {
    const n = b.dataset.rup, i = +b.dataset.i, a = formState[n]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; redrawRep(n); wire(k);
  });
  M.querySelectorAll('[data-madd]').forEach(sel => sel.onchange = () => {
    if (!sel.value) return; const n = sel.dataset.madd;
    (formState[n] = formState[n] || []).push(sel.value); redrawM(n); wire(k);
  });
  M.querySelectorAll('[data-mrm]').forEach(b => b.onclick = () => {
    const n = b.dataset.mrm; formState[n] = (formState[n] || []).filter(v => v !== b.dataset.v); redrawM(n); wire(k);
  });
  // إضافة قسم أو وسم جديد من داخل النموذج مباشرة
  M.querySelectorAll('[data-quick]').forEach(b => b.onclick = async () => {
    const t = b.dataset.quick;
    const ar = (prompt('الاسم بالعربية:') || '').trim(); if (!ar) return;
    const en = (prompt('الاسم بالإنجليزية:') || '').trim();
    const row = { name_ar: ar, name_en: en || null, slug: await freeSlug(t, 'slug', slugify(en || ar) || 'x') };
    if (t === 'blog_categories') row.key = `${row.slug}-${Date.now().toString(36).slice(-3)}`;
    const { data, error } = await sb.from(t).insert(row).select().single();
    if (error) return toast('تعذّرت الإضافة: ' + error.message, 'bad');
    delete cache[t]; await lookup(t);
    if (b.dataset.mfor) { const n = b.dataset.mfor; (formState[n] = formState[n] || []).push(data.id); redrawM(n); }
    else { formState[b.dataset.for] = data.id;
      const fdef = flat(s.fields).find(f => f.n === b.dataset.for);
      b.closest('.field').outerHTML = fieldHTML(fdef, formState, 'ar'); }
    wire(k); toast(`تمت إضافة «${ar}»`);
  });
  M.querySelectorAll('[data-mda]').forEach(b => b.onclick = () => {
    const ta = b.closest('.field').querySelector('textarea.mdta'); mdApply(ta, b.dataset.mda);
  });
  // صندوق «لصق كود HTML»: يحوّل ويُدرج مكان المؤشر
  M.querySelectorAll('[data-html]').forEach(b => b.onclick = () => {
    const field = b.closest('.field'), box = field.querySelector('.htmlbox'), src = box.querySelector('textarea');
    const ta = field.querySelector('textarea.mdta');
    if (b.dataset.html === 'go') {
      if (!src.value.trim()) return toast('الصق الكود الأول.', 'bad');
      mdInsert(ta, rawBlock(src.value)); toast('تم إدراج الكود');
    }
    src.value = ''; box.hidden = true;
  });
  // لصق مباشر في المحرّر: كود HTML يُدرج كما هو، والنص المنسّق (Word أو Google Docs) يتحوّل لتنسيق المحرّر
  M.querySelectorAll('textarea.mdta').forEach(ta => ta.addEventListener('paste', e => {
    const d = e.clipboardData; if (!d) return;
    const html = d.getData('text/html'), txt = d.getData('text/plain');
    const inCode = (ta.value.slice(0, ta.selectionStart).match(/^```/gm) || []).length % 2;
    if (inCode) return;   // تعديل داخل كود موجود: لصق عادي
    if (looksHtml(txt)) { e.preventDefault(); mdInsert(ta, rawBlock(txt)); return toast('تم إدراج الكود'); }
    if (!html || !looksHtml(html)) return;
    const md = htmlToMd(html); if (!md) return;
    e.preventDefault(); mdInsert(ta, md); toast('تم تحويل المحتوى المنسوخ لتنسيق المحرّر');
  }));
}

async function handleFiles(name, files, multi, drop, k) {
  files = files.filter(f => f.type.startsWith('image/'));
  if (!files.length) return;
  const bar = drop.querySelector('.upbar'), fill = bar.querySelector('i');
  bar.classList.add('on');
  try {
    const urls = [];
    for (let i = 0; i < files.length; i++) {
      urls.push(await upload(files[i]));
      fill.style.width = ((i + 1) / files.length * 100) + '%';
    }
    if (multi) {
      formState[name] = [...(formState[name] || []), ...urls];
      drop.closest(`[data-gal="${name}"]`).innerHTML = galBox(name, formState[name]);
    } else {
      formState[name] = urls[0];
      drop.closest(`[data-img="${name}"]`).innerHTML = imgBox(name, urls[0]);
    }
    wire(k); toast(`تم رفع ${urls.length} صورة`);
  } catch (e) {
    toast('تعذّر الرفع: ' + e.message, 'bad');
  } finally { bar.classList.remove('on'); fill.style.width = '0'; }
}

/* حروف وأرقام (إنجليزي أو عربي) وشرطات فقط */
const slugify = s => String(s || '').toLowerCase().normalize('NFC').replace(/[\u064B-\u0652\u0640'’]/g, '')
  .replace(/[^a-z0-9\u0621-\u064A\u0660-\u0669]+/g, '-').slice(0, 70).replace(/^-+|-+$/g, '');
/* أول رابط متاح: film ثم film-2 … */
async function freeSlug(table, col, base) {
  const { data } = await sb.from(table).select(col).like(col, `${base}%`);
  const used = new Set((data || []).map(r => r[col]));
  let v = base, i = 2; while (used.has(v)) v = `${base}-${i++}`;
  return v;
}

async function save(k, row, skipEn = false) {
  const s = SECTIONS[k], btn = $('#mSave');
  $('#enWarn')?.remove();
  // أبعاد الفيديو ومدته تُقرأ تلقائياً من Vimeo (الريلز الطولية تظهر بشكلها في الموقع)
  if (k === 'projects' && formState.video_url && (!formState.ratio || formState.video_url !== row?.video_url)) {
    const ref = videoRefA(String(formState.video_url));
    if (ref.vid) {
      try {
        const o = await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent('https://vimeo.com/' + ref.vid)}`).then(r => r.ok ? r.json() : null);
        if (o && o.width && o.height) { formState.ratio = `${o.width}/${o.height}`; if (o.duration) formState.duration = Math.round(o.duration); }
      } catch {}
    } else if (ref.yt) formState.ratio = /shorts\//.test(formState.video_url) ? '9/16' : '16/9';
  }
  const payload = {};
  flat(s.fields).forEach(f => {
    keysOf(f).forEach(key => {
      let v = formState[key];
      if (f.t === 'bool')   v = !!v;
      if (f.t === 'number' && v === '') v = null;
      if (f.t === 'ref' && !v) v = null;
      if (f.t === 'gallery' || f.t === 'multiref' || f.t === 'lines') v = v || [];
      if (f.t === 'rep') v = (v || []).filter(it => f.pair ? (it[0] || it[1] || '').trim()
        : Object.values(it).some(x => String(x || '').trim()));
      payload[key] = v === undefined ? null : v;
    });
  });

  // تحقّق: الحقول المطلوبة
  const filled = key => String(payload[key] ?? '').trim() !== '';
  for (const f of flat(s.fields).filter(f => f.req && !f.auto)) {
    if (f.i18n && !filled(keyOf(f, 'ar'))) { showLang('ar', keyOf(f, 'ar')); return toast(`برجاء كتابة «${f.label}» بالعربية.`, 'bad'); }
    if (f.i18n && !filled(keyOf(f, 'en'))) { showLang('en', keyOf(f, 'en')); return toast(`برجاء كتابة «${f.label}» بالإنجليزية.`, 'bad'); }
    if (!f.i18n && !filled(f.n)) return toast(`الحقل «${f.label}» مطلوب.`, 'bad');
  }
  // تنبيه: حقول مكتوبة بالعربي وناقصة بالإنجليزي
  const missing = flat(s.fields).filter(f => f.i18n && f.t !== 'rep' && !f.req && filled(keyOf(f, 'ar')) && !filled(keyOf(f, 'en')));
  // الأسئلة الشائعة: سؤال بلا إجابة أو العكس
  for (const f of flat(s.fields).filter(f => f.t === 'rep' && !f.pair)) {
    const bad = (payload[f.n] || []).findIndex(it => !!(it.q_ar || '').trim() !== !!(it.a_ar || '').trim());
    if (bad >= 0) { showLang('ar'); return toast(`«${f.label}»: السؤال رقم ${bad + 1} ينقصه سؤال أو إجابة.`, 'bad'); }
  }
  if (missing.length && !skipEn) {
    const names = missing.map(f => `«${f.label}»`).join('، ');
    $('#mBody').insertAdjacentHTML('afterbegin', `<div class="enwarn" id="enWarn">
      <b>ناقص بالإنجليزية:</b> برجاء كتابة ${names} بالإنجليزية في تبويب English، حتى تظهر في النسخة الإنجليزية من الموقع.
      <div class="acts"><button type="button" class="btn sm" id="enGo">إكمال بالإنجليزية</button>
      <button type="button" class="btn ghost sm" id="enSkip">حفظ بدون الإنجليزية</button></div></div>`);
    $('#enWarn').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    $('#enGo').onclick = () => { $('#enWarn').remove(); showLang('en', keyOf(missing[0], 'en')); };
    $('#enSkip').onclick = () => save(k, row, true);
    return;
  }
  // الروابط: ما كتبه المحرر كما هو (مع منع التكرار)، والفارغ يتولّد من الاسم الإنجليزي.
  // الحقول auto معرّفات داخلية تُولَّد مرة واحدة ولا تتغيّر.
  for (const f of flat(s.fields).filter(f => f.t === 'slug')) {
    if (f.auto && row) { delete payload[f.n]; continue; }
    const typed = f.auto ? '' : slugify(payload[f.n]);
    if (typed) {
      payload[f.n] = typed;
      if (row && typed === row[f.n]) continue;
      const { data: dup } = await sb.from(s.table).select('id').eq(f.n, typed).limit(1);
      if (dup?.length && dup[0].id !== row?.id) { showLang('ar', f.n); return toast(`الرابط «${typed}» مستخدم من قبل. اختر رابطاً آخر.`, 'bad'); }
      continue;
    }
    if (row?.[f.n]) { delete payload[f.n]; continue; }   // مسح الخانة في عنصر موجود = يبقى رابطه كما هو
    const base = slugify(payload[f.from]) || slugify(payload[f.from.replace(/_en$/, '_ar')]) || `item-${Date.now().toString(36)}`;
    payload[f.n] = await freeSlug(s.table, f.n, base);
  }

  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
  const { error } = row
    ? await sb.from(s.table).update(payload).eq(s.pk || 'id', row[s.pk || 'id'])
    : await sb.from(s.table).insert(payload);
  btn.disabled = false; btn.textContent = 'حفظ';

  if (error) {
    return toast(/duplicate|unique/i.test(error.message)
      ? 'الرابط مستخدم من قبل. غيّره وحاول مرة أخرى.'
      : 'تعذّر الحفظ: ' + error.message, 'bad');
  }
  toast(row ? 'تم حفظ التعديلات' : 'تمت الإضافة');
  delete cache[s.table];
  closeModal(); renderList(k);
}

/* ينقل إلى لسان اللغة ويحدّد الحقل المطلوب */
function showLang(lang, key) {
  const M = $('#mBody');
  M.querySelector(`.lang-tabs button[data-l="${lang}"]`)?.click();
  const el = M.querySelector(`[data-f="${key}"]`);
  if (el) { el.classList.add('need'); el.focus(); el.addEventListener('input', () => el.classList.remove('need'), { once: true }); }
}

/* ─────────── اختيار غلاف من لقطات الفيديو ─────────── */
let vimeoApi;
const loadVimeoApi = () => vimeoApi ||= new Promise((ok, no) => {
  const sc = document.createElement('script');
  sc.src = 'https://player.vimeo.com/api/player.js'; sc.onload = ok; sc.onerror = no;
  document.head.appendChild(sc);
});
function wireFrames(k) {
  $('#mBody').querySelectorAll('[data-frames]').forEach(b => b.onclick = async () => {
    const name = b.dataset.frames, box = $('#mBody').querySelector(`[data-framesbox="${name}"]`);
    if (box.classList.contains('on')) { box.classList.remove('on'); box.innerHTML = ''; return; }
    const u = String(formState[b.dataset.src] || '').trim();
    const ref = videoRefA(u);
    const setCover = url => {
      formState[name] = url;
      $('#mBody').querySelector(`[data-img="${name}"]`).innerHTML = imgBox(name, url);
      box.classList.remove('on'); box.innerHTML = ''; wire(k); toast('تم اختيار صورة الغلاف');
    };
    box.classList.add('on');
    if (!u) { box.innerHTML = '<div class="fhint">أضف «رابط الفيديو» أولاً، ثم اختر اللقطة.</div>'; return; }

    if (ref.vid) {
      box.innerHTML = `<div class="fplayer"><iframe src="https://player.vimeo.com/video/${ref.vid}?dnt=1&title=0&byline=0&portrait=0&muted=1"
          allow="autoplay; fullscreen" allowfullscreen></iframe></div>
        <div class="fbar"><span class="fhint">شغّل الفيديو وأوقفه عند اللقطة المناسبة، ثم اضغط الزر.</span>
        <button type="button" class="btn sm" data-grab>استخدم هذه اللقطة</button></div>`;
      await loadVimeoApi();
      const player = new Vimeo.Player(box.querySelector('iframe'));
      box.querySelector('[data-grab]').onclick = async e => {
        const g = e.currentTarget; g.disabled = true; g.innerHTML = '<span class="spin"></span> جاري تجهيز الصورة…';
        try {
          await player.pause().catch(() => {});
          const time = await player.getCurrentTime();
          const { data, error } = await sb.functions.invoke('vimeo-frame', { body: { video_url: u, time } });
          let code = data && data.error;
          if (error) { try { code = (await error.context.json()).error; } catch { code = 'net'; } }
          if (code || !data?.url) throw new Error(({
            no_token: 'لم يُضبط رمز Vimeo في الإعدادات بعد.',
            bad_token: 'رمز Vimeo غير صالح. أنشئ رمزاً جديداً.',
            scope: 'رمز Vimeo ينقصه صلاحية. أنشئ رمزاً جديداً بصلاحيات Public و Private و Edit و Upload.',
            no_access: 'هذا الفيديو ليس على حساب Blue في Vimeo.',
            not_allowed: 'حسابك لا يملك صلاحية المشاريع.',
            not_ready: 'Vimeo لم يجهّز الصورة بعد. حاول مرة أخرى بعد ثوانٍ.'
          })[code] || 'تعذّر جلب اللقطة. حاول مرة أخرى.');
          setCover(data.url);
        } catch (err) { toast(err.message, 'bad'); g.disabled = false; g.textContent = 'استخدم هذه اللقطة'; }
      };
    } else if (ref.yt) {
      const shots = ['maxresdefault', 'maxres1', 'maxres2', 'maxres3'].map(n => `https://i.ytimg.com/vi/${ref.yt}/${n}.jpg`);
      box.innerHTML = `<div class="fhint">اختر لقطة (يوتيوب يوفّر 4 لقطات من بداية الفيديو ومنتصفه):</div>
        <div class="fgrid">${shots.map(x => `<button type="button" data-pick="${x}"><img src="${x}"
          onerror="this.src=this.src.replace(/maxres(default|\d)/,m=>m==='maxresdefault'?'hqdefault':'hq'+m.slice(-1))"></button>`).join('')}</div>`;
      box.querySelectorAll('[data-pick]').forEach(x => x.onclick = () => setCover(x.querySelector('img').src));
    } else if (ref.gd) {
      const x = `https://drive.google.com/thumbnail?id=${ref.gd}&sz=w1920`;
      box.innerHTML = `<div class="fhint">جوجل درايف يوفّر لقطة واحدة فقط:</div>
        <div class="fgrid"><button type="button" data-pick><img src="${x}"></button></div>`;
      box.querySelector('[data-pick]').onclick = () => setCover(x);
    } else {
      box.innerHTML = '<div class="fhint">الرابط غير مدعوم. استخدم رابط Vimeo أو YouTube أو Google Drive.</div>';
    }
  });
}
function videoRefA(u) {
  let m;
  if ((m = u.match(/vimeo\.com\/(?:video\/|channels\/[\w-]+\/)?(\d+)/))) return { vid: m[1] };
  if ((m = u.match(/drive\.google\.com\/file\/d\/([\w-]+)/))) return { gd: m[1] };
  if ((m = u.match(/(?:youtu\.be\/|[?&]v=|shorts\/|embed\/)([\w-]{11})/))) return { yt: m[1] };
  return {};
}

function closeModal() {
  $('#modal').classList.remove('on'); $('#mBody').innerHTML = '';
  $('#mSave').style.display = ''; $('#mSave').textContent = 'حفظ';
}
$('#mX').onclick = closeModal;
$('#mCancel').onclick = closeModal;
$('#modal').onclick = e => { if (e.target.id === 'modal') closeModal(); };

/* ═══════════════════════════════════════════════════════════
   عرض رسالة واردة
   ═══════════════════════════════════════════════════════════ */
async function viewRow(k, r) {
  $('#mTitle').textContent = 'رسالة من ' + r.name;
  const line = (l, v) => v
    ? `<div class="field"><label>${l}</label><div>${esc(v)}</div></div>` : '';
  $('#mBody').innerHTML = `
    ${line('الاسم', r.name)}
    <div class="row c2">
      ${line('البريد', r.email)}${line('الهاتف', r.phone)}
    </div>
    <div class="row c2">
      ${line('الشركة', r.company)}${line('الخدمة', r.service)}
    </div>
    ${line('الميزانية', r.budget)}
    <div class="field"><label>الرسالة</label>
      <div style="background:var(--card2);padding:14px;border-radius:10px;white-space:pre-wrap">${esc(r.message)}</div>
    </div>
    <div class="field"><label>الحالة</label>
      <select class="inp" id="stat">
        ${[['new','جديدة'],['read','مقروءة'],['replied','تم الرد'],['archived','مؤرشفة']]
          .map(([v, t]) => `<option value="${v}" ${r.status === v ? 'selected' : ''}>${t}</option>`).join('')}
      </select></div>
    <div class="hint">وردت في ${new Date(r.created_at).toLocaleString('ar-EG')}</div>`;
  $('#modal').classList.add('on');
  $('#mSave').textContent = 'حفظ الحالة';
  $('#mSave').onclick = async () => {
    const { error } = await sb.from('inquiries')
      .update({ status: $('#stat').value }).eq('id', r.id);
    if (error) return toast('تعذّر الحفظ', 'bad');
    toast('تم التحديث'); closeModal(); renderList('inquiries');
  };
}

/* ═══════════════════════════════════════════════════════════
   نظرة عامة
   ═══════════════════════════════════════════════════════════ */
async function renderDash() {
  const q = t => sb.from(t).select('id', { count: 'exact', head: true });
  const [pr, po, sv, cl, inq] = await Promise.all([
    q('projects'), q('posts'), q('services'), q('clients'),
    sb.from('inquiries').select('id', { count: 'exact', head: true }).eq('status', 'new')
  ]);
  const { data: recent } = await sb.from('inquiries')
    .select('*').order('created_at', { ascending: false }).limit(5);

  const stat = (n, l) => `<div class="stat"><div class="n">${n ?? 0}</div><div class="l">${l}</div></div>`;
  $('#view').innerHTML = `
    <div class="stats">
      ${stat(pr.count, 'مشروع')}${stat(sv.count, 'خدمة')}
      ${stat(po.count, 'مقال')}${stat(cl.count, 'عميل')}
      ${stat(inq.count, 'رسالة جديدة')}
    </div>
    <div class="phead" style="margin-bottom:14px"><h2 style="font-size:16px">آخر الرسائل</h2></div>
    <div class="tbl-wrap">${(recent && recent.length) ? `<table>
      <thead><tr><th>المُرسِل</th><th>الخدمة</th><th>التاريخ</th><th>الحالة</th></tr></thead>
      <tbody>${recent.map(r => `<tr>
        <td><div class="ttl">${esc(r.name)}</div><div class="sub" dir="ltr">${esc(r.email || '')}</div></td>
        <td>${esc(r.service || '—')}</td>
        <td>${new Date(r.created_at).toLocaleDateString('ar-EG')}</td>
        <td>${r.status === 'new' ? '<span class="pill new">جديدة</span>'
                                 : '<span class="pill off">—</span>'}</td>
      </tr>`).join('')}</tbody></table>`
      : '<div class="empty">لا توجد رسائل بعد.</div>'}</div>`;
}

/* ═══════════════════════════════════════════════════════════
   الفريق (للمالك فقط)
   ═══════════════════════════════════════════════════════════ */
const accessLabel = m => m.role === 'owner' ? 'صلاحيات كاملة'
  : (m.perms || []).map(p => PERM_NAMES[p] || p).join('، ') || 'بدون صلاحية';

async function renderTeam() {
  const { data, error } = await sb.from('team').select('*').order('created_at');
  if (error) { $('#view').innerHTML = `<div class="empty">تعذّر الجلب: ${esc(error.message)}</div>`; return; }
  const opt = (v, l, d) => `<label style="display:flex;gap:10px;align-items:flex-start;padding:10px 0;cursor:pointer">
      <input type="${v === 'full' ? 'radio' : 'checkbox'}" ${v === 'full' ? 'name="tmFull"' : ''} value="${v}" data-p="${v}" style="margin-top:4px">
      <span><b style="font-weight:600">${l}</b><br><span class="sub">${d}</span></span></label>`;
  $('#view').innerHTML = `
    <div class="tbl-wrap" style="padding:20px;margin-bottom:18px">
      <h3 style="font-size:15px;margin-bottom:6px" id="tmHead">إضافة شخص</h3>
      <p class="sub" style="margin-bottom:14px">اكتب بريده واختر صلاحياته. إن لم يكن له حساب تصله دعوة على بريده فيها رابط لتعيين كلمة المرور والدخول.</p>
      <div class="field"><label>البريد الإلكتروني</label><input class="inp" id="tmEmail" type="email" dir="ltr"></div>
      <div class="field"><label>الصلاحيات</label>
        ${opt('full', 'صلاحيات كاملة', 'كل أقسام لوحة التحكم، بما فيها الرسائل والإعدادات والفريق وسجل التعديلات')}
        <div style="border-top:1px solid rgba(255,255,255,.08);margin:4px 0"></div>
        ${Object.keys(PERM_NAMES).map(p => opt(p, PERM_NAMES[p], PERM_DESC[p])).join('')}
        <p class="sub">اختر قسماً أو أكثر. صاحب الصلاحية يضيف ويعدّل ويحذف داخل أقسامه فقط، وكل ما يفعله يظهر لك في «سجل التعديلات».</p>
      </div>
      <div style="display:flex;gap:8px;margin-top:12px">
        <button class="btn" id="tmAdd">إضافة</button>
        <button class="btn ghost" id="tmReset" style="display:none">إلغاء التعديل</button>
      </div>
    </div>
    <div class="tbl-wrap"><table>
      <thead><tr><th>البريد</th><th>الصلاحيات</th><th></th></tr></thead>
      <tbody>${(data || []).map((m, i) => `<tr>
        <td dir="ltr" style="text-align:right">${esc(m.email)}</td>
        <td>${esc(accessLabel(m))}</td>
        <td><div class="acts">${m.user_id === user.id ? '<span class="sub">أنت</span>' : `
          <button class="icbtn" data-e="${i}" title="تعديل الصلاحيات">${ico(I.edit,'')}</button>
          <button class="icbtn del" data-x="${i}" title="إزالة من الفريق">${ico(I.trash,'')}</button>`}</div></td>
      </tr>`).join('')}</tbody></table></div>`;

  const V = $('#view'), box = p => V.querySelector(`[data-p="${p}"]`);
  // «كاملة» تلغي الاختيارات الجزئية والعكس
  const PK = Object.keys(PERM_NAMES);
  box('full').onchange = () => { if (box('full').checked) PK.forEach(p => box(p).checked = false); };
  PK.forEach(p => box(p).onchange = () => { if (box(p).checked) box('full').checked = false; });

  const reset = () => {
    $('#tmEmail').value = ''; $('#tmEmail').disabled = false;
    ['full', ...PK].forEach(p => box(p).checked = false);
    $('#tmHead').textContent = 'إضافة شخص'; $('#tmAdd').textContent = 'إضافة'; $('#tmReset').style.display = 'none';
  };
  $('#tmReset').onclick = reset;

  $('#tmAdd').onclick = async () => {
    const email = $('#tmEmail').value.trim();
    if (!email) return toast('اكتب البريد الإلكتروني.', 'bad');
    const full = box('full').checked;
    const ps = PK.filter(p => box(p).checked);
    if (!full && !ps.length) return toast('اختر صلاحية واحدة على الأقل.', 'bad');
    const { data: res, error } = await sb.rpc('team_add',
      { p_email: email, p_role: full ? 'owner' : 'editor', p_perms: ps });
    if (error) return toast('تعذّر الحفظ: ' + error.message, 'bad');
    if (res === 'self') return toast('لا يمكنك تقليل صلاحياتك بنفسك.', 'bad');
    if (res === 'no_user') {
      // لا يوجد حساب: نرسل له دعوة على بريده ونضيفه للفريق في خطوة واحدة
      const btn = $('#tmAdd'), txt = btn.textContent; btn.disabled = true; btn.textContent = 'جارٍ إرسال الدعوة…';
      const { data: r, error: e } = await sb.functions.invoke('team-invite',
        { body: { email, role: full ? 'owner' : 'editor', perms: ps } });
      btn.disabled = false; btn.textContent = txt;
      let code = r && r.error;
      if (e && !code) { try { code = (await e.context.json()).error; } catch (_) { code = 'net'; } }
      if (code) return toast({
        rate_limit: 'تم إرسال دعوات كثيرة خلال الساعة الأخيرة. حاول لاحقاً.',
        bad_email: 'البريد الإلكتروني غير صحيح.',
        not_allowed: 'إضافة أشخاص للفريق متاحة لأصحاب الصلاحيات الكاملة فقط.',
      }[code] || 'تعذّر إرسال الدعوة. حاول مرة أخرى.', 'bad');
      toast('تم إرسال الدعوة إلى ' + email + '، وسيظهر له ما اخترته من صلاحيات بعد الدخول.');
      return renderTeam();
    }
    toast('تم الحفظ'); renderTeam();
  };

  V.querySelectorAll('[data-e]').forEach(b => b.onclick = () => {
    const m = data[+b.dataset.e];
    $('#tmEmail').value = m.email; $('#tmEmail').disabled = true;
    box('full').checked = m.role === 'owner';
    PK.forEach(p => box(p).checked = m.role !== 'owner' && (m.perms || []).includes(p));
    $('#tmHead').textContent = 'تعديل صلاحيات ' + m.email;
    $('#tmAdd').textContent = 'حفظ'; $('#tmReset').style.display = '';
    $('#tmEmail').scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
  V.querySelectorAll('[data-x]').forEach(b => b.onclick = async () => {
    const m = data[+b.dataset.x];
    if (!confirm(`إزالة ${m.email} من الفريق؟\nيبقى حسابه موجوداً لكنه لن يرى شيئاً في لوحة التحكم.`)) return;
    const { error } = await sb.from('team').delete().eq('user_id', m.user_id);
    if (error) return toast('تعذّرت الإزالة: ' + error.message, 'bad');
    toast('تمت الإزالة'); renderTeam();
  });
}

/* ═══════════════════════════════════════════════════════════
   مكتبة الصور
   ═══════════════════════════════════════════════════════════ */
const fileName = u => decodeURIComponent(String(u).split('?')[0].split('/').pop() || '');
const storagePath = u => { const m = String(u).match(/\/storage\/v1\/object\/public\/media\/(.+)$/); return m ? decodeURIComponent(m[1]) : null; };
let mediaRows = [], mediaFilter = '';

/* يضيف للمكتبة أي صورة مستخدمة في الموقع وليست مسجّلة بعد */
async function mediaSync() {
  const urls = new Set();
  const add = u => { if (u && typeof u === 'string' && /\.(jpe?g|png|webp|gif|avif|svg)(\?|$)/i.test(u)) urls.add(u); };
  const q = (t, c) => sb.from(t).select(c).then(r => r.data || []);
  const [pr, po, sv, cl, au, st] = await Promise.all([
    q('projects', 'cover_url,gallery,body_ar,body_en'), q('posts', 'cover_url,body_ar,body_en'), q('services', 'cover_url,body_ar,body_en'),
    q('clients', 'logo_url'), q('authors', 'avatar_url'), q('settings', 'key,value')]);
  pr.forEach(r => { add(r.cover_url); (r.gallery || []).forEach(add); });
  // صور المحتوى: داخل المحرّر أو داخل كود HTML/CSS
  [...pr, ...po, ...sv].forEach(r => [r.body_ar, r.body_en].forEach(b =>
    (String(b || '').match(/(?:https?:\/\/|\/assets\/)[^\s"'()<>]+/g) || []).forEach(add)));
  po.forEach(r => add(r.cover_url)); sv.forEach(r => add(r.cover_url)); cl.forEach(r => add(r.logo_url)); au.forEach(r => add(r.avatar_url));
  st.forEach(r => Object.values(r.value || {}).forEach(add));
  for (const folder of ['', 'covers']) {
    const { data } = await sb.storage.from('media').list(folder, { limit: 1000 });
    (data || []).filter(o => o.id).forEach(o => add(sb.storage.from('media').getPublicUrl((folder ? folder + '/' : '') + o.name).data.publicUrl));
  }
  const { data: have } = await sb.from('media').select('url');
  const known = new Set((have || []).map(r => r.url));
  const rows = [...urls].filter(u => !known.has(u)).map(url => ({ url, path: storagePath(url) }));
  if (rows.length) await sb.from('media').upsert(rows, { onConflict: 'url', ignoreDuplicates: true });
}

async function renderMedia() {
  $('#pTools').innerHTML = `<button class="btn" id="mUp">+ رفع صور</button>`;
  $('#mUp').onclick = () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = true;
    i.onchange = async () => {
      for (const f of i.files) { try { await upload(f); } catch (e) { toast('تعذّر رفع ' + f.name + ': ' + e.message, 'bad'); } }
      toast(`تم رفع ${i.files.length} صورة`); setTimeout(renderMedia, 400);
    };
    i.click();
  };
  try { await mediaSync(); } catch {}
  const { data, error } = await sb.from('media').select('*').order('created_at', { ascending: false });
  if (error) { $('#view').innerHTML = `<div class="empty">تعذّر الجلب: ${esc(error.message)}</div>`; return; }
  mediaRows = data || [];
  const noAlt = mediaRows.filter(r => !r.alt_ar).length;
  $('#view').innerHTML = `
    <div class="mtools">
      <input class="inp" id="mq" placeholder="ابحث باسم الملف أو العنوان أو الوصف…" value="${esc(mediaFilter)}">
      <label class="chk"><input type="checkbox" id="mNoAlt"><span>بدون نص ALT فقط (${noAlt})</span></label>
    </div>
    <div class="mgrid" id="mgrid"></div>`;
  const draw = () => {
    const q = mediaFilter.trim().toLowerCase(), onlyNo = $('#mNoAlt').checked;
    const list = mediaRows.filter(r => (!onlyNo || !r.alt_ar) &&
      (!q || [fileName(r.url), r.title, r.alt_ar, r.alt_en, r.description].some(x => String(x || '').toLowerCase().includes(q))));
    $('#mgrid').innerHTML = list.map(r => `<button type="button" class="mcard" data-id="${r.id}">
        <span class="mimg"><img src="${esc(r.url)}" loading="lazy" alt=""></span>
        <span class="mname" dir="ltr">${esc(fileName(r.url))}</span>
        <span class="mmeta">${r.alt_ar ? '<span class="pill on">ALT ✓</span>' : '<span class="pill off">بدون ALT</span>'}${r.path ? '' : ' <span class="pill off" title="صورة من ملفات الموقع">ثابتة</span>'}</span>
      </button>`).join('') || '<div class="empty">لا توجد صور مطابقة.</div>';
    $('#mgrid').querySelectorAll('[data-id]').forEach(b => b.onclick = () => openMedia(mediaRows.find(r => r.id === b.dataset.id)));
  };
  $('#mq').oninput = e => { mediaFilter = e.target.value; draw(); };
  $('#mNoAlt').onchange = draw;
  const c = $('#c-media'); if (c) { c.textContent = mediaRows.length; c.style.display = mediaRows.length ? '' : 'none'; }
  draw();
}

async function openMedia(r) {
  $('#mTitle').textContent = fileName(r.url);
  $('#mBody').innerHTML = `<div class="mprev"><img src="${esc(r.url)}" alt=""></div>
    <div class="hint" dir="ltr" style="text-align:left;word-break:break-all;margin-bottom:14px">${esc(r.url)}</div>
    <div class="field"><label>عنوان الصورة (Title)</label><input class="inp" id="mdT" value="${esc(r.title)}"><div class="hint">يظهر عند المرور على الصورة.</div></div>
    <div class="row c2">
      <div class="field"><label>نص ALT بالعربية</label><input class="inp" id="mdA" value="${esc(r.alt_ar)}"></div>
      <div class="field"><label>ALT text (English)</label><input class="inp" id="mdE" dir="ltr" value="${esc(r.alt_en)}"></div>
    </div>
    <div class="hint" style="margin:-8px 0 14px">نص ALT يصف محتوى الصورة لمحركات البحث وقارئات الشاشة، ويُطبَّق تلقائياً في كل مكان تظهر فيه الصورة على الموقع.</div>
    <div class="field"><label>الوصف (Description)</label><textarea class="inp" id="mdD" rows="3">${esc(r.description)}</textarea></div>
    <div class="field"><label>مستخدمة في</label><div id="mdU" class="sub"><span class="spin"></span></div></div>
    <div class="macts">
      <button type="button" class="btn ghost" id="mdRep">استبدال الصورة</button>
      <button type="button" class="btn ghost danger" id="mdDel">حذف الصورة</button>
    </div>`;
  $('#modal').classList.add('on');
  const { data: uses } = await sb.rpc('media_usage', { p_url: r.url });
  $('#mdU').innerHTML = (uses && uses.length)
    ? uses.map(u => `<span class="chip">${esc(u.kind)}: ${esc(u.title)}</span>`).join(' ')
    : 'غير مستخدمة حالياً في أي مشروع أو مقال أو خدمة.';
  $('#mSave').textContent = 'حفظ';
  $('#mSave').onclick = async () => {
    const { error } = await sb.from('media').update({ title: $('#mdT').value.trim() || null, alt_ar: $('#mdA').value.trim() || null,
      alt_en: $('#mdE').value.trim() || null, description: $('#mdD').value.trim() || null, updated_at: new Date().toISOString() }).eq('id', r.id);
    if (error) return toast('تعذّر الحفظ: ' + error.message, 'bad');
    toast('تم الحفظ'); closeModal(); renderMedia();
  };
  $('#mdRep').onclick = () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    i.onchange = async () => {
      const f = i.files[0]; if (!f) return;
      const b = $('#mdRep'); b.disabled = true; b.innerHTML = '<span class="spin"></span> جاري الاستبدال…';
      try {
        const url = await upload(f, false);   // سجل الصورة القديمة ينتقل للجديدة ببياناته (ALT والعنوان)
        const { data: n, error } = await sb.rpc('media_replace', { p_old: r.url, p_new: url });
        if (error) throw error;
        await sb.from('media').update({ path: storagePath(url) }).eq('url', url);
        if (r.path) await sb.storage.from('media').remove([r.path]);
        toast(`تم استبدال الصورة${n ? ` في ${n} مكان` : ''}`); closeModal(); renderMedia();
      } catch (e) { toast('تعذّر الاستبدال: ' + e.message, 'bad'); b.disabled = false; b.textContent = 'استبدال الصورة'; }
    };
    i.click();
  };
  $('#mdDel').onclick = async () => {
    if (uses && uses.length) return toast('الصورة مستخدمة في: ' + uses.map(u => u.title).join('، ') + '. استبدلها أو أزلها من هناك أولاً.', 'bad');
    if (!confirm(`حذف «${fileName(r.url)}» نهائياً؟\nلا يمكن التراجع عن هذا الإجراء.`)) return;
    if (r.path) { const { error } = await sb.storage.from('media').remove([r.path]); if (error) return toast('تعذّر الحذف: ' + error.message, 'bad'); }
    const { error } = await sb.from('media').delete().eq('id', r.id);
    if (error) return toast('تعذّر الحذف: ' + error.message, 'bad');
    toast('تم حذف الصورة'); closeModal(); renderMedia();
  };
}

/* ═══════════════════════════════════════════════════════════
   سجل التعديلات (للمالك فقط)
   ═══════════════════════════════════════════════════════════ */
const TBL_NAMES = { projects:'المشاريع', posts:'المدونة', services:'الخدمات', service_phases:'مراحل الإنتاج',
  categories:'التصنيفات', blog_categories:'أقسام المدونة', tags:'الوسوم', authors:'الكتّاب', pages:'إعدادات الصفحات',
  media:'الصور', clients:'العملاء', settings:'الإعدادات', team:'الفريق' };
const ACT = { insert:['إضافة','on'], update:['تعديل','new'], delete:['حذف','del'] };
let auditRows = [];
async function renderAudit() {
  const { data, error } = await sb.from('audit_log').select('*').order('at', { ascending: false }).limit(300);
  if (error) { $('#view').innerHTML = `<div class="empty">تعذّر الجلب: ${esc(error.message)}</div>`; return; }
  auditRows = data || [];
  const who = [...new Set(auditRows.map(r => r.email || '—'))];
  $('#view').innerHTML = `<div class="mtools">
      <select class="inp" id="auW"><option value="">كل الأشخاص</option>${who.map(w => `<option>${esc(w)}</option>`).join('')}</select>
      <select class="inp" id="auA"><option value="">كل العمليات</option>${Object.entries(ACT).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select>
      <select class="inp" id="auT"><option value="">كل الأقسام</option>${Object.entries(TBL_NAMES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
    </div><div class="tbl-wrap" id="auBox"></div>`;
  const draw = () => {
    const W = $('#auW').value, A = $('#auA').value, T = $('#auT').value;
    const list = auditRows.filter(r => (!W || (r.email || '—') === W) && (!A || r.action === A) && (!T || r.tbl === T));
    $('#auBox').innerHTML = list.length ? `<table><thead><tr><th>الوقت</th><th>الشخص</th><th>العملية</th><th>القسم</th><th>العنصر</th><th>ما تغيّر</th></tr></thead>
      <tbody>${list.map(r => `<tr data-id="${r.id}" style="cursor:pointer">
        <td class="sub" style="white-space:nowrap">${new Date(r.at).toLocaleString('ar-EG', { dateStyle:'medium', timeStyle:'short' })}</td>
        <td dir="ltr" style="text-align:right">${esc(r.email || '—')}</td>
        <td><span class="pill ${ACT[r.action]?.[1] || ''}">${ACT[r.action]?.[0] || r.action}</span></td>
        <td>${esc(TBL_NAMES[r.tbl] || r.tbl)}</td>
        <td><div class="ttl">${esc(String(r.title || '').slice(0, 60))}</div></td>
        <td class="sub" dir="ltr" style="text-align:right">${esc((r.changed || []).join(', ').slice(0, 60))}</td>
      </tr>`).join('')}</tbody></table>` : '<div class="empty">لا توجد عمليات مسجّلة بعد.</div>';
    $('#auBox').querySelectorAll('[data-id]').forEach(tr => tr.onclick = () => auditView(auditRows.find(r => r.id == tr.dataset.id)));
  };
  ['auW', 'auA', 'auT'].forEach(id => $('#' + id).onchange = draw);
  draw();
}
function auditView(r) {
  const fmt = v => v == null ? '—' : typeof v === 'object' ? JSON.stringify(v, null, 1) : String(v);
  const keys = r.action === 'update' ? (r.changed || []) : Object.keys(r.new_row || r.old_row || {}).filter(k => !['id', 'created_at', 'updated_at'].includes(k));
  $('#mTitle').textContent = `${ACT[r.action]?.[0] || r.action}: ${r.title || ''}`;
  $('#mBody').innerHTML = `<div class="hint" style="margin-bottom:14px">${esc(r.email || '—')} · ${new Date(r.at).toLocaleString('ar-EG')} · ${esc(TBL_NAMES[r.tbl] || r.tbl)}</div>
    <div class="tbl-wrap"><table><thead><tr><th>الحقل</th>${r.action !== 'insert' ? '<th>قبل</th>' : ''}${r.action !== 'delete' ? '<th>بعد</th>' : ''}</tr></thead><tbody>
    ${keys.map(k => `<tr><td dir="ltr" style="text-align:right">${esc(k)}</td>
      ${r.action !== 'insert' ? `<td><div class="adiff">${esc(fmt((r.old_row || {})[k]).slice(0, 600))}</div></td>` : ''}
      ${r.action !== 'delete' ? `<td><div class="adiff">${esc(fmt((r.new_row || {})[k]).slice(0, 600))}</div></td>` : ''}</tr>`).join('')}
    </tbody></table></div>`;
  $('#modal').classList.add('on'); $('#mSave').style.display = 'none';
}

/* ═══════════════════════════════════════════════════════════
   الإعدادات
   ═══════════════════════════════════════════════════════════ */
const SETTING_FIELDS = [
  { key:'contact', label:'بيانات التواصل', fields:[
    { n:'email',    label:'البريد الإلكتروني', dir:'ltr' },
    { n:'phone',    label:'رقم الهاتف', dir:'ltr' },
    { n:'whatsapp', label:'واتساب', dir:'ltr', hint:'بصيغة دولية بدون + مثل 9665xxxxxxxx' },
    { n:'address_ar', label:'العنوان (عربي)' },
    { n:'address_en', label:'العنوان (إنجليزي)', dir:'ltr' },
    { n:'map_embed', label:'رابط الخريطة (Google Maps)', dir:'ltr', t:'textarea',
      hint:'افتح الموقع على خرائط جوجل ← مشاركة ← تضمين خريطة ← انسخ قيمة src من داخل الكود. اتركه فارغاً لإخفاء الخريطة من صفحة التواصل.' }
  ]},
  { key:'social', label:'روابط التواصل الاجتماعي', fields:[
    { n:'instagram', label:'إنستغرام', dir:'ltr' },
    { n:'x',         label:'إكس (تويتر)', dir:'ltr' },
    { n:'linkedin',  label:'لينكدإن', dir:'ltr' },
    { n:'youtube',   label:'يوتيوب', dir:'ltr' },
    { n:'vimeo',     label:'فيميو', dir:'ltr' },
    { n:'tiktok',    label:'تيك توك', dir:'ltr' }
  ]},
  { key:'home', label:'الصفحة الرئيسية', fields:[
    { n:'hero_video', label:'رابط فيديو الواجهة', dir:'ltr',
      hint:'رابط Vimeo أو YouTube الذي يعمل في خلفية أعلى الصفحة.' },
    { n:'headline_ar', label:'العنوان الرئيسي (عربي)' },
    { n:'headline_en', label:'العنوان الرئيسي (إنجليزي)', dir:'ltr' },
    { n:'intro_ar', label:'النص التعريفي (عربي)', t:'textarea' },
    { n:'intro_en', label:'النص التعريفي (إنجليزي)', t:'textarea', dir:'ltr' }
  ]},
  { key:'seo', label:'تحسين محركات البحث', fields:[
    { n:'title_ar', label:'عنوان الموقع (عربي)' },
    { n:'title_en', label:'عنوان الموقع (إنجليزي)', dir:'ltr' },
    { n:'desc_ar',  label:'وصف الموقع (عربي)', t:'textarea' },
    { n:'desc_en',  label:'وصف الموقع (إنجليزي)', t:'textarea', dir:'ltr' },
    { n:'og_image', label:'صورة المشاركة', t:'image',
      hint:'تظهر عند مشاركة رابط الموقع. المقاس المفضّل 1200×630.' }
  ]}
];

let settingsData = {};

async function renderSettings() {
  const { data } = await sb.from('settings').select('*');
  settingsData = {};
  (data || []).forEach(r => settingsData[r.key] = r.value || {});

  $('#view').innerHTML = SETTING_FIELDS.map(sec => `
    <div class="tbl-wrap" style="margin-bottom:18px;padding:22px">
      <h3 style="font-size:15px;font-weight:600;margin-bottom:18px">${sec.label}</h3>
      ${sec.fields.map(f => {
        const v = (settingsData[sec.key] || {})[f.n] || '';
        const id = `${sec.key}.${f.n}`;
        const hint = f.hint ? `<div class="hint">${f.hint}</div>` : '';
        if (f.t === 'image')
          return `<div class="field"><label>${f.label}</label>
            <div data-img="${id}">${imgBox(id, v)}</div>${hint}</div>`;
        if (f.t === 'textarea')
          return `<div class="field"><label>${f.label}</label>
            <textarea class="inp" data-s="${id}" dir="${f.dir || 'rtl'}">${esc(v)}</textarea>${hint}</div>`;
        return `<div class="field"><label>${f.label}</label>
          <input class="inp" data-s="${id}" dir="${f.dir || 'rtl'}" value="${esc(v)}">${hint}</div>`;
      }).join('')}
    </div>`).join('') +
    `<button class="btn" id="saveSet">حفظ الإعدادات</button>`;

  // ربط حقول الصور داخل الإعدادات
  formState = {};
  SETTING_FIELDS.forEach(sec => sec.fields.filter(f => f.t === 'image').forEach(f => {
    formState[`${sec.key}.${f.n}`] = (settingsData[sec.key] || {})[f.n] || null;
  }));
  wireSettingsImages();

  $('#saveSet').onclick = async () => {
    const out = {};
    SETTING_FIELDS.forEach(sec => out[sec.key] = { ...(settingsData[sec.key] || {}) });
    $('#view').querySelectorAll('[data-s]').forEach(el => {
      const [k, n] = el.dataset.s.split('.');
      out[k][n] = el.value;
    });
    Object.keys(formState).forEach(id => {
      const [k, n] = id.split('.');
      if (out[k]) out[k][n] = formState[id];
    });
    const rows = Object.entries(out).map(([key, value]) => ({ key, value }));
    const { error } = await sb.from('settings').upsert(rows, { onConflict: 'key' });
    if (error) return toast('تعذّر الحفظ: ' + error.message, 'bad');
    toast('تم حفظ الإعدادات');
  };
}

function wireSettingsImages() {
  const V = $('#view');
  V.querySelectorAll('[data-drop]').forEach(d => {
    const name = d.dataset.drop;
    const pick = () => {
      const i = document.createElement('input');
      i.type = 'file'; i.accept = 'image/*';
      i.onchange = async () => {
        const bar = d.querySelector('.upbar'); bar.classList.add('on');
        try {
          const url = await upload(i.files[0]);
          formState[name] = url;
          d.closest(`[data-img="${name}"]`).innerHTML = imgBox(name, url);
          wireSettingsImages(); toast('تم رفع الصورة');
        } catch (e) { toast('تعذّر الرفع: ' + e.message, 'bad'); }
        finally { bar.classList.remove('on'); }
      };
      i.click();
    };
    d.onclick = pick;
    d.ondragover = e => { e.preventDefault(); d.classList.add('over'); };
    d.ondragleave = () => d.classList.remove('over');
    d.ondrop = async e => {
      e.preventDefault(); d.classList.remove('over');
      const f = [...e.dataTransfer.files].find(x => x.type.startsWith('image/'));
      if (!f) return;
      try { const url = await upload(f); formState[name] = url;
        d.closest(`[data-img="${name}"]`).innerHTML = imgBox(name, url);
        wireSettingsImages(); toast('تم رفع الصورة');
      } catch (er) { toast('تعذّر الرفع: ' + er.message, 'bad'); }
    };
  });
  V.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => {
    const n = b.dataset.rm; formState[n] = null;
    b.closest(`[data-img="${n}"]`).innerHTML = imgBox(n, null); wireSettingsImages();
  });
}

/* ─────────── زر إظهار كلمة المرور ─────────── */
const EYE = '<svg class="on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>'
  + '<svg class="off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-2.4 3.3M6.6 6.6C3.7 8.5 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M3 3l18 18"/></svg>';
document.querySelectorAll('input[type="password"]').forEach(inp => {
  const wrap = document.createElement('div'); wrap.className = 'pwwrap';
  inp.replaceWith(wrap); wrap.appendChild(inp);
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'pweye'; b.innerHTML = EYE;
  b.setAttribute('aria-label', 'إظهار كلمة المرور');
  b.onclick = () => {
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    b.classList.toggle('on', show);
    b.setAttribute('aria-label', show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور');
    inp.focus();
  };
  wrap.appendChild(b);
});

/* ─────────── تشغيل ─────────── */
window.addEventListener('hashchange', () => {
  const k = location.hash.slice(1);
  if (user && k && k !== current && !k.includes('=')) go(k);
});
boot();

/* ═══════════════════════════════════════════════════════════
   استيراد مشاريع من روابط Vimeo / YouTube
   ═══════════════════════════════════════════════════════════ */
function parseVideo(url) {
  url = url.trim();
  if (!url) return null;
  let m;
  if ((m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)))
    return { kind:'vimeo', id:m[1], url:`https://vimeo.com/${m[1]}` };
  if ((m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/)))
    return { kind:'yt', id:m[1], url:`https://www.youtube.com/watch?v=${m[1]}` };
  return null;
}

async function fetchMeta(v) {
  const out = { title:'', cover:'', url:v.url, kind:v.kind };
  if (v.kind === 'yt') {
    out.cover = `https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`;
    try {
      const r = await fetch(
        `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(v.url)}`);
      if (r.ok) { const j = await r.json(); out.title = j.title || ''; }
    } catch {}
  } else {
    try {
      const r = await fetch(
        `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(v.url)}&width=1600`);
      if (r.ok) {
        const j = await r.json();
        out.title = j.title || '';
        out.cover = (j.thumbnail_url || '').replace(/_\d+x\d+(\.\w+)?$/, '_1600');
      }
    } catch {}
  }
  return out;
}

let importRows = [];

async function openImport() {
  await lookup('categories');
  $('#mTitle').textContent = 'استيراد مشاريع من روابط الفيديو';
  $('#mBody').innerHTML = `
    <div class="field">
      <label>روابط الفيديوهات</label>
      <textarea class="inp" id="impLinks" dir="ltr" rows="9"
        placeholder="https://vimeo.com/123456789&#10;https://youtu.be/xxxxxxxxxxx&#10;..."></textarea>
      <div class="hint">رابط واحد في كل سطر. يدعم Vimeo و YouTube.
        سأجلب العنوان وصورة الغلاف من كل رابط تلقائياً.</div>
    </div>
    <button class="btn ghost" id="impFetch">جلب البيانات</button>
    <div id="impOut" style="margin-top:20px"></div>`;
  $('#modal').classList.add('on');
  $('#mSave').style.display = 'none';
  $('#impFetch').onclick = doFetch;
}

async function doFetch() {
  const btn = $('#impFetch');
  const links = $('#impLinks').value.split('\n').map(parseVideo).filter(Boolean);
  if (!links.length) return toast('لم أجد أي رابط صالح.', 'bad');

  btn.disabled = true; btn.innerHTML = '<span class="spin"></span> جاري الجلب…';
  importRows = [];
  for (const v of links) importRows.push(await fetchMeta(v));
  btn.disabled = false; btn.textContent = 'جلب البيانات';

  const cats = cache['categories'] || [];
  $('#impOut').innerHTML = `
    <div class="tbl-wrap"><table>
      <thead><tr><th></th><th>العنوان</th><th>التصنيف</th><th>السنة</th><th></th></tr></thead>
      <tbody>${importRows.map((r, i) => `<tr data-i="${i}">
        <td><img class="thumb" src="${esc(r.cover)}"
             onerror="this.style.visibility='hidden'"></td>
        <td><input class="inp" data-t="${i}" value="${esc(r.title)}" placeholder="عنوان المشروع"></td>
        <td><select class="inp" data-c="${i}">
            <option value="">— بدون —</option>
            ${cats.map(c => `<option value="${c.id}">${esc(c.name_ar)}</option>`).join('')}
          </select></td>
        <td><input class="inp" data-y="${i}" dir="ltr" style="width:80px"
             value="${new Date().getFullYear()}"></td>
        <td><button class="icbtn del" data-x="${i}">${ico(I.trash,'')}</button></td>
      </tr>`).join('')}</tbody></table></div>
    <button class="btn" id="impGo" style="margin-top:16px">
      إضافة ${importRows.length} مشروع</button>
    <div class="hint" style="margin-top:8px">
      العناوين تُحفظ بالعربية والإنجليزية معاً؛ يمكنك تعديلها لاحقاً من قائمة المشاريع.</div>`;

  $('#impOut').querySelectorAll('[data-x]').forEach(b => b.onclick = () => {
    importRows.splice(+b.dataset.x, 1);
    if (importRows.length) doRender(); else $('#impOut').innerHTML = '';
  });
  $('#impGo').onclick = doImport;
}
const doRender = () => $('#impFetch').click();

async function doImport() {
  const btn = $('#impGo');
  const O = $('#impOut');
  const rows = importRows.map((r, i) => {
    const t = O.querySelector(`[data-t="${i}"]`).value.trim();
    return {
      title_ar: t, title_en: t,
      slug: slugify(t) || `project-${Date.now()}-${i}`,
      category_id: O.querySelector(`[data-c="${i}"]`).value || null,
      year: +O.querySelector(`[data-y="${i}"]`).value || null,
      cover_url: r.cover || null,
      video_url: r.url,
      published: true, sort: i
    };
  }).filter(r => r.title_ar);

  if (!rows.length) return toast('اكتب عنواناً لكل مشروع على الأقل.', 'bad');

  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
  const { error } = await sb.from('projects').insert(rows);
  btn.disabled = false; btn.textContent = 'إضافة';
  if (error) return toast('تعذّرت الإضافة: ' + error.message, 'bad');
  toast(`تمت إضافة ${rows.length} مشروع`);
  $('#mSave').style.display = '';
  closeModal(); renderList('projects');
}
