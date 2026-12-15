// Blue — خادم صغير أمام ملفات الموقع الثابتة، لشيئين:
// 1) طلبات الفيديو الجزئية (Range): آيفون وسفاري لا يشغّلان الفيديو بدونها.
// 2) SEO من لوحة التحكم: عنوان الصفحة ووصفها، الأسئلة الشائعة، وبيانات Schema
//    تُكتب داخل HTML نفسه قبل وصوله للمتصفح، فتراها محركات البحث ومنصّات المشاركة
//    حتى بدون تشغيل JavaScript. لو تأخّرت قاعدة البيانات تُخدم الصفحة كما هي.
const SB = "https://fiqwmxniyuljjxeadlhx.supabase.co";
const KEY = "sb_publishable_LJR3ko3O9Q48M_imT92zKA_-Zn9hUDA"; // مفتاح عام (نفس assets/config.js)
const SITE = "https://blue-network.sa";
const ORG = {
  "@type": "Organization", "@id": SITE + "/#org", name: "Blue Production House",
  legalName: "مؤسسة شبكة ازرق للخدمات التسويقية", identifier: "7043407464", url: SITE + "/", logo: SITE + "/assets/apple-touch-icon.png",
};
const PAGES = { "/": "home", "/index": "home", "/about": "about", "/services": "services",
  "/portfolio": "portfolio", "/blog": "blog", "/contact": "contact" };
// عناوين ووصف افتراضية للنسخة الإنجليزية من الصفحات الثابتة (لو لوحة التحكم فاضية)
const STATIC_EN = {
  home: ["Blue — Video & Commercial Production in Riyadh", "We tell brand and project stories visually to the highest standards — professional production from the first idea to a complete, memorable picture."],
  about: ["About — Blue", "We make pictures worth telling. Meet the Blue team and our story in visual production since 2014."],
  services: ["Services — Blue", "From idea to final cut: one team covering pre-production, filming and post-production."],
  portfolio: ["Work — Blue", "100+ projects across commercials, drama, corporate films, programs and motion graphics."],
  blog: ["Blog — Blue", "Ideas, experience and behind-the-scenes from inside the production house — lessons from 100+ projects."],
  contact: ["Contact — Blue", "Tell us about your project and we'll get back to you soon. Blue Production House, Riyadh."],
  reel: ["Showreel — Blue", "Blue Production House showreel 2026 — we make pictures worth telling."],
};
const LANGS = ["ar", "en"];

export default {
  // مهمة يومية (9:00 صباحاً بتوقيت الرياض): طلب خفيف على Supabase يمنع إيقاف المشروع
  // (الخطة المجانية توقف المشروع بعد 7 أيام بلا نشاط)
  async scheduled(event, env, ctx) {
    ctx.waitUntil(fetch(`${SB}/rest/v1/settings?select=key&limit=1`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } })
      .then((r) => console.log(`[keepalive] ${new Date().toISOString()} → ${r.status}`)));
  },

  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const get = req.method === "GET" || req.method === "HEAD";
    const www = url.hostname.startsWith("www.");
    if (www) url.hostname = url.hostname.slice(4);
    if (get && !www) {
      const sm = /^\/(?:([a-z]+)-)?sitemap\.xml$/.exec(url.pathname);
      if (sm && (!sm[1] || SITEMAPS.includes(sm[1]))) return sitemap(sm[1], ctx);
    }

    // العربية على الدومين الأساسي (/about)، والإنجليزية تحت /en (/en/about). /ar صيغة قديمة تتحوّل للأساسي
    const lm = /^\/(ar|en)(?=\/|$)/.exec(url.pathname);
    const L = lm?.[1] === "en" ? "en" : "ar";
    const rest = lm ? url.pathname.slice(3) : url.pathname;   // المسار بدون اللغة
    const isFile = /^\/(assets|admin)(\/|$)/.test(rest) || (/\.[a-z0-9]+$/i.test(rest) && !/\.html$/i.test(rest));

    if (isFile) {
      if (rest === "/admin") return redirect(url, "/admin/");
      if (www) return redirect(url, url.pathname);
      const aurl = new URL(url); aurl.pathname = rest;
      if (req.method === "GET" && req.headers.get("Range") && /\.mp4$/i.test(rest)) return range(req, env, aurl);
      return env.ASSETS.fetch(new Request(aurl, req));
    }

    // كل الصيغ القديمة (www، /ar، .html، ‎?s=، شَرطة في الآخر) → الرابط الأساسي في خطوة واحدة (301)
    if (get) {
      const to = cleanPath(rest, url.searchParams);
      const final = (L === "en" ? "/en" : "") + to.path;
      if (www || final !== url.pathname || to.drop) {
        if (to.drop) url.searchParams.delete(to.drop);
        if (lm?.[1] !== "ar") return redirect(url, final);
        // المتصفحات التي زارت الموقع قبل 15-12-2026 حفظت تحويل ‎/about → /ar/about‎. لو رجع نفس الطلب فوراً
        // فهذا دوران من ذاكرة المتصفح: نعرض الصفحة نفسها بدل التحويل (والـ Canonical يشاور على الأساسي)
        const mark = "arx=" + hash(url.pathname);
        if (www || !(req.headers.get("Cookie") || "").includes(mark)) {
          const r = redirect(url, final);
          r.headers.set("Cache-Control", "no-store");   // يصل للخادم دائماً ليكتشف الدوران
          r.headers.set("Clear-Site-Data", '"cache"');
          r.headers.append("Set-Cookie", `${mark}; Path=/ar; Max-Age=5; Secure; SameSite=Lax`);
          return r;
        }
      }
    }

    // الصفحات: /service/film تُخدم من service.html وهكذا
    const path = cleanPath(rest, url.searchParams).path;
    const seg = path.split("/").slice(1);
    const route = seg.length === 2 ? ROUTES[seg[0]] : null;
    const file = seg.length > 2 || (seg.length === 2 && !route) ? null : route ? route.file : path;
    const page = { L, path, kind: route ? seg[0] : null, slug: route ? decode(seg[1]) : "" };
    if (page.slug) page.path = `/${page.kind}/${enc(page.slug)}`;
    if (file === null || page.slug === null || NEEDS_SLUG[path]) return notFound(req, env, url, L);

    // نطلب النسخة كاملة دائماً، لأن ردّ «لم يتغيّر» (304) يعرض نسخة قديمة بدون بيانات SEO
    const res = await asset(req, env, url, file);
    if (res.status === 404) return notFound(req, env, url, L);
    if (res.status !== 200 || !(res.headers.get("content-type") || "").includes("text/html")) return res;

    let seo = null;
    try { seo = await withTimeout(buildSeo(page, ctx), 2000); } catch (e) { console.error("seo", e && e.message); }
    if (seo?.missing) {
      // رابط غيّره المحرر من لوحة التحكم → 301 للرابط الجديد، وإلا 404 حقيقية
      const now = await renamed(page, ctx).catch(() => null);
      if (now) return redirect(url, `${L === "en" ? "/en" : ""}/${page.kind}/${enc(now)}`);
      return notFound(req, env, url, L);
    }
    return rewrite(res, seo || { schemas: [], faqs: [] }, L, page.path);
  },
};

/* ─────────── الروابط ─────────── */
// الصفحات التي لها آخر جزء متغيّر: الملف الذي يعرضها، والجدول الذي فيه الرابط
const ROUTES = {
  service:   { file: "/service",   tbl: "services" },
  project:   { file: "/project",   tbl: "projects" },
  article:   { file: "/article",   tbl: "posts" },
  author:    { file: "/author",    tbl: "authors" },
  portfolio: { file: "/portfolio", tbl: "categories" },
  blog:      { file: "/blog",      tbl: "blog_categories" },
  tag:       { file: "/blog",      tbl: "tags" },
};
const OLD_PARAM = { "/service": "s", "/article": "a", "/author": "u", "/project": "w" };
const NEEDS_SLUG = { "/author": 1, "/tag": 1, "/404": 1 };
const PARENT = { "/service": "/services", "/project": "/portfolio", "/article": "/blog" };

// يرجّع المسار الأساسي لأي صيغة قديمة، و drop = المُعامل القديم الذي صار جزءاً من المسار
function cleanPath(p, q) {
  let n = p.replace(/\/{2,}/g, "/").replace(/\/+$/, "").replace(/\.html$/, "");
  if (n === "" || n === "/index") return { path: "/" };
  if (n === "/service-motion") return { path: "/service/motion" };
  const k = OLD_PARAM[n];
  if (k && q.get(k)) return { path: `${n}/${enc(q.get(k))}`, drop: k };
  return { path: PARENT[n] || n };
}
const decode = (s) => { try { const d = decodeURIComponent(s); return d.includes("/") ? null : d; } catch { return null; } };
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
const langUrl = (lang, path) => SITE + (lang === "en" ? "/en" : "") + (path === "/" ? "/" : path);
function redirect(url, path) {
  const u = new URL(url); u.pathname = path;
  return new Response(null, { status: 301, headers: { location: u.toString(), "cache-control": "public, max-age=3600" } });
}
function asset(req, env, url, file) {
  const u = new URL(url); u.pathname = file; u.search = "";
  const h = new Headers(req.headers); h.delete("If-None-Match"); h.delete("If-Modified-Since"); h.delete("Range");
  return env.ASSETS.fetch(new Request(u, { method: req.method, headers: h, redirect: "manual" }));
}
async function notFound(req, env, url, L) {
  const res = await asset(req, env, url, "/404");
  return rewrite(new Response(res.body, { status: 404, headers: res.headers }), { schemas: [], faqs: [], title: L === "en" ? "Page not found — Blue" : undefined }, L, null);
}
async function renamed(page, ctx) {
  const tbl = ROUTES[page.kind].tbl;
  const r = (await sb(`slug_redirects?tbl=eq.${tbl}&old_slug=eq.${enc(page.slug)}&select=row_id`, ctx))?.[0];
  if (!r) return null;
  return (await sb(`${tbl}?id=eq.${r.row_id}&select=slug`, ctx))?.[0]?.slug || null;
}

/* ─────────── بيانات SEO لكل نوع صفحة، باللغة المطلوبة ─────────── */
async function buildSeo({ L, path, kind, slug }, ctx) {
  const en = L === "en";
  const pick = (r, f) => (en ? r[f + "_en"] || r[f + "_ar"] : r[f + "_ar"]);
  const out = { schemas: [], faqs: [], extra: "" };
  const link = langUrl(L, path);
  // صف واحد بالرابط: null لو قاعدة البيانات لم ترد، و missing لو الرابط غير موجود فعلاً
  const one = async (query) => { const rows = await sb(query, ctx); return rows ? rows[0] || { missing: true } : null; };

  if (PAGES[path] || path === "/reel") {
    const key = PAGES[path] || "reel";
    const r = key === "reel" ? null : (await sb(`pages?key=eq.${key}&select=*`, ctx))?.[0];
    const def = en ? STATIC_EN[key] : null;
    out.title = (r && pick(r, "seo_title")) || def?.[0]; out.desc = (r && pick(r, "seo_desc")) || def?.[1];
    out.faqs = r?.faqs || []; out.extra = r?.schema_extra || "";
  } else if (kind === "article") {
    const r = await one(`posts?slug=eq.${enc(slug)}&published=eq.true&select=slug,title_ar,title_en,excerpt_ar,excerpt_en,cover_url,published_at,created_at,tag_ids,seo_title_ar,seo_title_en,seo_desc_ar,seo_desc_en,schema_extra,faqs,blog_categories(name_ar,name_en),authors(slug,name_ar,name_en,role_ar,role_en,avatar_url)`);
    if (!r || r.missing) return r;
    const tags = r.tag_ids?.length ? await sb(`tags?id=in.(${r.tag_ids.join(",")})&select=name_ar,name_en`, ctx) : [];
    const img = abs(r.cover_url), a = r.authors;
    Object.assign(out, { title: pick(r, "seo_title") || `${pick(r, "title")} — Blue`, desc: pick(r, "seo_desc") || pick(r, "excerpt"),
      image: img, faqs: r.faqs || [], extra: r.schema_extra || "", ogType: "article" });
    out.schemas.push({
      "@context": "https://schema.org", "@type": "BlogPosting", headline: pick(r, "title"), description: out.desc,
      image: img ? [img] : undefined, datePublished: r.published_at || r.created_at, inLanguage: L,
      mainEntityOfPage: link, articleSection: r.blog_categories ? pick(r.blog_categories, "name") : undefined,
      keywords: (tags || []).map((t) => pick(t, "name")).join(en ? ", " : "، ") || undefined,
      author: a ? { "@type": "Person", name: pick(a, "name"), jobTitle: pick(a, "role") || undefined,
        url: langUrl(L, "/author/" + enc(a.slug)), image: abs(a.avatar_url) } : ORG,
      publisher: ORG,
    });
  } else if (kind === "service") {
    const r = await one(`services?slug=eq.${enc(slug)}&published=eq.true&select=slug,title_ar,title_en,desc_ar,desc_en,lead_ar,lead_en,cover_url,seo_title_ar,seo_title_en,seo_desc_ar,seo_desc_en,schema_extra,faqs`);
    if (!r || r.missing) return r;
    Object.assign(out, { title: pick(r, "seo_title") || `${pick(r, "title")} — Blue`, desc: pick(r, "seo_desc") || pick(r, "lead") || pick(r, "desc"),
      image: abs(r.cover_url), faqs: r.faqs || [], extra: r.schema_extra || "" });
    out.schemas.push({ "@context": "https://schema.org", "@type": "Service", name: pick(r, "title"), description: out.desc,
      url: link, inLanguage: L, provider: ORG, areaServed: { "@type": "Country", name: "Saudi Arabia" } });
  } else if (kind === "project") {
    const r = await one(`projects?slug=eq.${enc(slug)}&published=eq.true&select=slug,title_ar,title_en,summary_ar,summary_en,cover_url`);
    if (!r || r.missing) return r;
    Object.assign(out, { title: `${pick(r, "title")} — Blue`, desc: pick(r, "summary"), image: abs(r.cover_url) });
  } else if (kind === "author") {
    const r = await one(`authors?slug=eq.${enc(slug)}&select=*`);
    if (!r || r.missing) return r;
    const role = pick(r, "role");
    Object.assign(out, { title: `${pick(r, "name")}${role ? " — " + role : ""} | Blue`, desc: (pick(r, "bio") || "").slice(0, 300),
      image: abs(r.avatar_url), ogType: "profile" });
    out.schemas.push({ "@context": "https://schema.org", "@type": "ProfilePage", url: link, inLanguage: L,
      mainEntity: { "@type": "Person", name: pick(r, "name"), alternateName: (en ? r.name_ar : r.name_en) || undefined, jobTitle: role || undefined,
        description: pick(r, "bio") || undefined, image: abs(r.avatar_url), url: link, worksFor: ORG,
        sameAs: (r.links || []).length ? r.links : undefined } });
    out.author = r;
  } else if (kind === "portfolio" || kind === "blog" || kind === "tag") {
    const r = await one(`${ROUTES[kind].tbl}?slug=eq.${enc(slug)}&select=id,name_ar,name_en`);
    if (!r || r.missing) return r;
    const name = pick(r, "name"), any = await sb(kind === "portfolio" ? `projects?published=eq.true&category_id=eq.${r.id}&select=id&limit=1`
      : kind === "blog" ? `posts?published=eq.true&category_id=eq.${r.id}&select=id&limit=1`
      : `posts?published=eq.true&tag_ids=cs.{${r.id}}&select=id&limit=1`, ctx);
    const hash = kind === "tag" ? "#" : "";
    out.h1 = [hash + r.name_ar, hash + (r.name_en || r.name_ar)];
    out.noindex = !!any && !any.length;   // قسم فارغ: يفتح عادي لكن لا يُفهرس حتى يُنشر فيه محتوى
    if (kind === "portfolio") { out.title = name + (en ? " — Blue Work" : " — أعمال Blue");
      out.desc = en ? `${name}: selected work by Blue Production House, Riyadh.` : `${name}: أعمال مختارة من إنتاج Blue في الرياض.`; }
    else { out.title = name + (en ? " — Blue Blog" : " — مدونة Blue");
      out.desc = en ? `Articles on ${name} from the Blue Production House blog.` : `مقالات ${name} من مدونة Blue للإنتاج المرئي.`; }
  } else return null;

  const faqs = (out.faqs || []).filter((f) => f && f.q_ar && f.a_ar);
  out.faqs = faqs;
  if (faqs.length) out.schemas.push({ "@context": "https://schema.org", "@type": "FAQPage", inLanguage: L,
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: pick(f, "q"), acceptedAnswer: { "@type": "Answer", text: pick(f, "a") } })) });
  return out;
}

/* ─────────── الكتابة داخل HTML ─────────── */
function rewrite(res, s, L, path) {   // path = null لصفحة 404: بدون canonical
  const en = L === "en";
  const canonical = path && langUrl(L, path);
  const setAttr = (v) => ({ element(e) { if (v) e.setAttribute("content", v); } });
  // روابط النسخة الإنجليزية الداخلية تبقى تحت /en
  const fixHref = { element(e) {
    const h = e.getAttribute("href");
    if (en && h && /^\/(?!\/|ar\/|en\/|ar$|en$|assets\/|admin)/.test(h)) e.setAttribute("href", "/en" + h);
  } };
  const alt = (l) => `<link rel="alternate" hreflang="${l}" href="${esc(langUrl(l, path))}">`;
  let rw = new HTMLRewriter()
    .on("html", { element(e) { e.setAttribute("lang", L); e.setAttribute("dir", en ? "ltr" : "rtl"); } })
    .on("title", { element(e) { if (s.title) e.setInnerContent(s.title); } })
    .on('meta[name="description"]', setAttr(s.desc))
    .on('meta[property="og:title"]', setAttr(s.title))
    .on('meta[name="twitter:title"]', setAttr(s.title))
    .on('meta[property="og:description"]', setAttr(s.desc))
    .on('meta[name="twitter:description"]', setAttr(s.desc))
    .on('meta[property="og:image"]', setAttr(s.image))
    .on('meta[name="twitter:image"]', setAttr(s.image))
    .on('meta[property="og:url"]', setAttr(canonical))
    .on('meta[property="og:type"]', setAttr(s.ogType))
    .on('meta[property="og:locale"]', setAttr(en ? "en_US" : "ar_SA"))
    // Canonical لكل نسخة يشاور على نفسها + hreflang للنسختين (نحذف أي وسوم قديمة)
    .on('link[rel="canonical"], link[rel="alternate"][hreflang]', { element(e) { e.remove(); } })
    .on("a[href]", fixHref)
    .on("head", { element(e) {
      if (s.noindex) e.append('<meta name="robots" content="noindex,follow">', { html: true });
      if (path) e.append(`<link rel="canonical" href="${esc(canonical)}">` + LANGS.map(alt).join("") +
        `<link rel="alternate" hreflang="x-default" href="${esc(langUrl("ar", path))}">` +
        `<meta property="og:locale:alternate" content="${en ? "ar_SA" : "en_US"}">`, { html: true });
      const ld = s.schemas.map((o) => `<script type="application/ld+json">${json(o)}</script>`).join("");
      let extra = (s.extra || "").trim();
      if (extra && /^[\[{]/.test(extra)) extra = `<script type="application/ld+json">${extra}</script>`;
      if (ld || extra) e.append(ld + extra, { html: true });
    } });
  if (s.h1) rw = rw.on(".phead h1", { element(e) {
    e.setAttribute("data-ar", s.h1[0]); e.setAttribute("data-en", s.h1[1]); e.setInnerContent(s.h1[en ? 1 : 0]);
  } });
  if (s.faqs.length) rw = rw.on("#faqs", { element(e) {
    e.removeAttribute("hidden");
    e.setInnerContent(faqHtml(s.faqs, en), { html: true });
  } });
  if (s.author) rw = rw.on("#author-ssr", { element(e) { e.setInnerContent(authorHtml(s.author, en), { html: true }); } });
  const h = new Headers(res.headers); h.delete("content-length"); h.delete("etag"); h.delete("last-modified");
  h.set("cache-control", "public, max-age=0, must-revalidate");
  h.set("content-language", L);
  return rw.transform(new Response(res.body, { status: res.status, headers: h }));
}

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// نص باللغتين في data-ar/data-en، والظاهر من البداية بلغة الصفحة
const bi = (tag, attrs, ar, en, isEn) => `<${tag}${attrs} data-ar="${esc(ar)}" data-en="${esc(en || ar)}">${esc(isEn ? en || ar : ar)}</${tag}>`;
function faqHtml(faqs, isEn) {
  return `<div class="wrap">${bi("h2", ' class="display h2" style="margin-bottom:28px"', "الأسئلة الشائعة", "FAQ", isEn)}
  <div class="faqlist">${faqs.map((f) => `<details class="faq">${bi("summary", "", f.q_ar, f.q_en, isEn)}
    ${bi("p", "", f.a_ar, f.a_en, isEn)}</details>`).join("")}</div></div>`;
}
function authorHtml(a, isEn) {
  return `${bi("h1", ' class="display h2"', a.name_ar, a.name_en, isEn)}
  ${bi("p", ' class="eyebrow"', a.role_ar, a.role_en, isEn)}
  ${bi("p", ' class="lead"', a.bio_ar, a.bio_en, isEn)}`;
}

/* ─────────── خريطة الموقع (تتحدّث تلقائياً من لوحة التحكم) ───────────
   /sitemap.xml فهرس يشاور على ملف لكل نوع محتوى، وكل صفحة مكتوبة بنسختيها ar و en مع hreflang */
const SITEMAPS = ["page", "service", "project", "post", "category", "tag", "author"];
const day = (d) => (d ? String(d).slice(0, 10) : "");
async function sitemapUrls(kind, ctx) {
  const q = (p) => sb(p, ctx).catch(() => null).then((r) => r || []);
  const row = (base, r, d, pr) => [`/${base}/${enc(r.slug)}`, day(d), pr];
  if (kind === "page") return [["/", "1.0"], ["/about", "0.8"], ["/services", "0.9"], ["/portfolio", "0.9"],
    ["/blog", "0.8"], ["/contact", "0.7"], ["/reel", "0.6"]].map(([p, pr]) => [p, "", pr]);
  if (kind === "service") return (await q("services?published=eq.true&select=slug&order=sort")).map((r) => row("service", r, "", "0.8"));
  if (kind === "project") return (await q("projects?published=eq.true&select=slug,updated_at&order=sort")).map((r) => row("project", r, r.updated_at, "0.7"));
  if (kind === "post") return (await q("posts?published=eq.true&select=slug,published_at,created_at&order=published_at.desc"))
    .map((r) => row("article", r, r.published_at || r.created_at, "0.7"));
  if (kind === "author") return (await q("authors?select=slug,created_at&order=sort")).map((r) => row("author", r, r.created_at, "0.4"));
  // الأقسام والوسوم: التي فيها محتوى منشور فقط
  const posts = await q("posts?published=eq.true&select=category_id,tag_ids");
  if (kind === "tag") { const used = new Set(posts.flatMap((p) => p.tag_ids || []));
    return (await q("tags?select=id,slug&order=sort")).filter((r) => used.has(r.id)).map((r) => row("tag", r, "", "0.4")); }
  const [pc, bc, pr] = await Promise.all([q("categories?select=id,slug&order=sort"), q("blog_categories?select=id,slug&order=sort"),
    q("projects?published=eq.true&select=category_id")]);
  const up = new Set(pr.map((r) => r.category_id)), ub = new Set(posts.map((r) => r.category_id));
  return [...pc.filter((r) => up.has(r.id)).map((r) => row("portfolio", r, "", "0.6")),
    ...bc.filter((r) => ub.has(r.id)).map((r) => row("blog", r, "", "0.5"))];
}
const xmlRes = (body) => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}\n`,
  { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
async function sitemap(kind, ctx) {
  if (!kind) {
    const lists = await Promise.all(SITEMAPS.map((k) => sitemapUrls(k, ctx)));
    const items = SITEMAPS.flatMap((k, i) => {
      if (!lists[i].length) return [];
      const last = lists[i].map((u) => u[1]).filter(Boolean).sort().pop();
      return `  <sitemap><loc>${SITE}/${k}-sitemap.xml</loc>${last ? `<lastmod>${last}</lastmod>` : ""}</sitemap>`;
    });
    return xmlRes(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join("\n")}\n</sitemapindex>`);
  }
  const rows = await sitemapUrls(kind, ctx);
  const body = rows.flatMap(([path, m, pr]) => {
    const alts = LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${esc(langUrl(l, path))}"/>`).join("") +
      `<xhtml:link rel="alternate" hreflang="x-default" href="${esc(langUrl("ar", path))}"/>`;
    return LANGS.map((l) => `  <url><loc>${esc(langUrl(l, path))}</loc>${m ? `<lastmod>${m}</lastmod>` : ""}<priority>${pr}</priority>${alts}</url>`);
  });
  return xmlRes(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body.join("\n")}\n</urlset>`);
}

/* ─────────── أدوات ─────────── */
const enc = encodeURIComponent;
const abs = (u) => (!u ? undefined : /^https?:/.test(u) ? u : SITE + "/" + String(u).replace(/^\/+/, ""));
const json = (o) => JSON.stringify(o).replace(/</g, "\\u003c");
const withTimeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);

// قراءة من قاعدة البيانات مع نسخة مؤقتة لمدة دقيقة (التعديلات تظهر خلال دقيقة)
async function sb(path, ctx) {
  // مفتاح يتغيّر كل دقيقة، فلا تبقى نسخة قديمة أكثر من دقيقة مهما كان سلوك المخزن المؤقت
  const key = new Request(`${SB}/rest/v1/${path}${path.includes("?") ? "&" : "?"}_m=${Math.floor(Date.now() / 60000)}`);
  const cache = caches.default;
  const hit = await cache.match(key);
  if (hit) return hit.json();
  const r = await fetch(`${SB}/rest/v1/${path}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
  if (!r.ok) return null;
  const body = await r.text();
  ctx.waitUntil(cache.put(key, new Response(body, { headers: { "content-type": "application/json", "cache-control": "max-age=60" } })));
  return JSON.parse(body);
}

async function range(req, env, url) {
  const range = req.headers.get("Range");
  const res = await env.ASSETS.fetch(new Request(url.toString(), { method: "GET" }));
  if (res.status !== 200) return res;
  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  if (!m || (m[1] === "" && m[2] === "")) return new Response(buf, { status: 200, headers: res.headers });
  let start, end;
  if (m[1] === "") { start = Math.max(0, size - Number(m[2])); end = size - 1; }
  else { start = Number(m[1]); end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (start >= size || start > end)
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  const h = new Headers(res.headers);
  h.set("Content-Range", `bytes ${start}-${end}/${size}`);
  h.set("Content-Length", String(end - start + 1));
  h.set("Accept-Ranges", "bytes");
  return new Response(buf.slice(start, end + 1), { status: 206, headers: h });
}
