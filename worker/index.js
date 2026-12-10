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
    // نسخة www → النطاق الأساسي (301) مباشرة للرابط النهائي في خطوة واحدة
    const www = url.hostname.startsWith("www.");
    if (www) url.hostname = url.hostname.slice(4);
    if (get && !www) {
      const sm = /^\/(?:(page|service|project|post|author)-)?sitemap\.xml$/.exec(url.pathname);
      if (sm) return sitemap(sm[1], ctx);
    }

    // كل لغة لها رابط ثابت: /ar/... و /en/...
    const lm = /^\/(ar|en)(\/.*)?$/.exec(url.pathname);
    const lang = lm ? lm[1] : null;
    let rest = lm ? (lm[2] || "") : url.pathname;   // مسار الصفحة بدون بادئة اللغة

    if (get && !rest.startsWith("/admin")) {
      if (lang && rest === "") return redirect(url, `/${lang}/`);            // /ar → /ar/
      const isFile = /\.[a-z0-9]+$/i.test(rest) && !/\.html$/i.test(rest);
      if (!isFile && !rest.startsWith("/assets/")) {
        const clean = cleanPath(rest);
        if (!lang && rest !== "/") return redirect(url, "/ar" + (clean || rest)); // الروابط القديمة بدون لغة → العربية
        if (lang && clean) return redirect(url, `/${lang}` + (clean === "/" ? "/" : clean));
      }
    }
    if (rest === "/admin") return redirect(url, "/admin/");
    if (www) return Response.redirect(url.toString(), 301);

    // الملفات (صور، CSS، JS) تحت /ar أو /en تُخدم من مكانها الأصلي
    const aurl = new URL(url); aurl.pathname = rest || "/";
    if (req.headers.get("Range") && /\.mp4$/i.test(rest) && req.method === "GET") return range(req, env, aurl);

    // صفحات HTML: نطلب النسخة كاملة دائماً، لأن ردّ «لم يتغيّر» (304) يعرض نسخة قديمة بدون بيانات SEO
    const isPage = req.method === "GET" && !rest.startsWith("/admin") && /(^|\/)([^./]+|[^/]+\.html)?$/.test(rest);
    const h = new Headers(req.headers);
    if (isPage) { h.delete("If-None-Match"); h.delete("If-Modified-Since"); }
    const res = await env.ASSETS.fetch(new Request(aurl.toString(), { method: req.method, headers: h, redirect: "manual" }));
    if (!isPage || res.status !== 200 || !(res.headers.get("content-type") || "").includes("text/html")) return res;

    const L = lang || "ar";   // الرئيسية بدون لغة (/) تُعرض بالعربية وتشاور على /ar/
    const path = rest.replace(/\/+$/, "") || "/";
    let seo = null;
    try { seo = await withTimeout(buildSeo(path, url.searchParams, L, ctx), 1500); } catch (e) { console.error("seo", e && e.message); }
    return rewrite(res, seo || { schemas: [], faqs: [] }, L, path, url.searchParams);
  },
};

const redirect = (url, path) => { const u = new URL(url); const [p, q] = path.split("?"); u.pathname = p; if (q) u.search = "?" + q; return Response.redirect(u.toString(), 301); };

/* ─────────── الروابط الأساسية ─────────── */
// الصفحات التي يحدّد محتواها مُعامل في الرابط، وما عداها يُحذف من الـ Canonical (مثل utm)
const KEY_PARAM = { "/service": "s", "/article": "a", "/author": "u", "/project": "w" };
const langUrl = (lang, path, params) => {
  const k = KEY_PARAM[path], v = k && params && params.get(k);
  return `${SITE}/${lang}${path === "/" ? "/" : path}${v ? `?${k}=${enc(v)}` : ""}`;
};
// يرجّع المسار الأساسي لو كان المطلوب صيغة قديمة (.html، /index، شَرطة في الآخر)، وإلا null
function cleanPath(p) {
  if (/^\/service-motion(\.html)?\/?$/.test(p)) return "/service?s=motion";
  let n = p;
  if (n.length > 1 && n.endsWith("/")) n = n.replace(/\/+$/, "");
  if (/\.html$/.test(n)) n = n.slice(0, -5);
  if (n === "/index" || n === "") n = "/";
  if (n === "/404") return null;
  return n !== p ? n : null;
}

/* ─────────── بيانات SEO لكل نوع صفحة، باللغة المطلوبة ─────────── */
async function buildSeo(path, q, L, ctx) {
  const en = L === "en";
  const pick = (r, f) => (en ? r[f + "_en"] || r[f + "_ar"] : r[f + "_ar"]);
  const out = { schemas: [], faqs: [], extra: "" };
  const link = langUrl(L, path, q);

  if (PAGES[path] || path === "/reel") {
    const key = PAGES[path] || "reel";
    const r = key === "reel" ? null : (await sb(`pages?key=eq.${key}&select=*`, ctx))?.[0];
    const def = en ? STATIC_EN[key] : null;
    out.title = (r && pick(r, "seo_title")) || def?.[0]; out.desc = (r && pick(r, "seo_desc")) || def?.[1];
    out.faqs = r?.faqs || []; out.extra = r?.schema_extra || "";
  } else if (path === "/article" && q.get("a")) {
    const r = (await sb(`posts?slug=eq.${enc(q.get("a"))}&published=eq.true&select=slug,title_ar,title_en,excerpt_ar,excerpt_en,cover_url,published_at,created_at,tag_ids,seo_title_ar,seo_title_en,seo_desc_ar,seo_desc_en,schema_extra,faqs,blog_categories(name_ar,name_en),authors(slug,name_ar,name_en,role_ar,role_en,avatar_url)`, ctx))?.[0];
    if (!r) return null;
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
        url: langUrl(L, "/author", new URLSearchParams({ u: a.slug })), image: abs(a.avatar_url) } : ORG,
      publisher: ORG,
    });
  } else if (path === "/service" && q.get("s")) {
    const r = (await sb(`services?slug=eq.${enc(q.get("s"))}&published=eq.true&select=slug,title_ar,title_en,desc_ar,desc_en,lead_ar,lead_en,cover_url,seo_title_ar,seo_title_en,seo_desc_ar,seo_desc_en,schema_extra,faqs`, ctx))?.[0];
    if (!r) return null;
    Object.assign(out, { title: pick(r, "seo_title") || `${pick(r, "title")} — Blue`, desc: pick(r, "seo_desc") || pick(r, "lead") || pick(r, "desc"),
      image: abs(r.cover_url), faqs: r.faqs || [], extra: r.schema_extra || "" });
    out.schemas.push({ "@context": "https://schema.org", "@type": "Service", name: pick(r, "title"), description: out.desc,
      url: link, inLanguage: L, provider: ORG, areaServed: { "@type": "Country", name: "Saudi Arabia" } });
  } else if (path === "/project" && q.get("w")) {
    const r = (await sb(`projects?slug=eq.${enc(q.get("w"))}&published=eq.true&select=slug,title_ar,title_en,summary_ar,summary_en,cover_url`, ctx))?.[0];
    if (!r) return null;
    Object.assign(out, { title: `${pick(r, "title")} — Blue`, desc: pick(r, "summary"), image: abs(r.cover_url) });
  } else if (path === "/author" && q.get("u")) {
    const r = (await sb(`authors?slug=eq.${enc(q.get("u"))}&select=*`, ctx))?.[0];
    if (!r) return null;
    const role = pick(r, "role");
    Object.assign(out, { title: `${pick(r, "name")}${role ? " — " + role : ""} | Blue`, desc: (pick(r, "bio") || "").slice(0, 300),
      image: abs(r.avatar_url), ogType: "profile" });
    out.schemas.push({ "@context": "https://schema.org", "@type": "ProfilePage", url: link, inLanguage: L,
      mainEntity: { "@type": "Person", name: pick(r, "name"), alternateName: (en ? r.name_ar : r.name_en) || undefined, jobTitle: role || undefined,
        description: pick(r, "bio") || undefined, image: abs(r.avatar_url), url: link, worksFor: ORG,
        sameAs: (r.links || []).length ? r.links : undefined } });
    out.author = r;
  } else return null;

  const faqs = (out.faqs || []).filter((f) => f && f.q_ar && f.a_ar);
  out.faqs = faqs;
  if (faqs.length) out.schemas.push({ "@context": "https://schema.org", "@type": "FAQPage", inLanguage: L,
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: pick(f, "q"), acceptedAnswer: { "@type": "Answer", text: pick(f, "a") } })) });
  return out;
}

/* ─────────── الكتابة داخل HTML ─────────── */
function rewrite(res, s, L, path, params) {
  const en = L === "en";
  const canonical = langUrl(L, path, params);
  const setAttr = (v) => ({ element(e) { if (v) e.setAttribute("content", v); } });
  // الروابط الداخلية تبقى في نفس اللغة
  const fixHref = { element(e) {
    const h = e.getAttribute("href");
    if (h && /^\/(?!\/|ar\/|en\/|ar$|en$|assets\/|admin)/.test(h)) e.setAttribute("href", `/${L}${h}`);
  } };
  const alt = (l) => `<link rel="alternate" hreflang="${l}" href="${esc(langUrl(l, path, params))}">`;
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
      e.append(`<link rel="canonical" href="${esc(canonical)}">` + LANGS.map(alt).join("") +
        `<link rel="alternate" hreflang="x-default" href="${esc(langUrl("ar", path, params))}">` +
        `<meta property="og:locale:alternate" content="${en ? "ar_SA" : "en_US"}">`, { html: true });
      const ld = s.schemas.map((o) => `<script type="application/ld+json">${json(o)}</script>`).join("");
      let extra = (s.extra || "").trim();
      if (extra && /^[\[{]/.test(extra)) extra = `<script type="application/ld+json">${extra}</script>`;
      if (ld || extra) e.append(ld + extra, { html: true });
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
const SITEMAPS = ["page", "service", "project", "post", "author"];
const day = (d) => (d ? String(d).slice(0, 10) : "");
async function sitemapUrls(kind, ctx) {
  const q = (p) => sb(p, ctx).catch(() => null).then((r) => r || []);
  const P = (path, k, v) => [path, k ? new URLSearchParams({ [k]: v }) : null];
  if (kind === "page") return [["/", "1.0"], ["/about", "0.8"], ["/services", "0.9"], ["/portfolio", "0.9"],
    ["/blog", "0.8"], ["/contact", "0.7"], ["/reel", "0.6"]].map(([p, pr]) => [...P(p), "", pr]);
  if (kind === "service") return (await q("services?published=eq.true&select=slug&order=sort"))
    .map((r) => [...P("/service", "s", r.slug), "", "0.8"]);
  if (kind === "project") return (await q("projects?published=eq.true&select=slug,updated_at&order=sort"))
    .map((r) => [...P("/project", "w", r.slug), day(r.updated_at), "0.7"]);
  if (kind === "post") return (await q("posts?published=eq.true&select=slug,published_at,created_at&order=published_at.desc"))
    .map((r) => [...P("/article", "a", r.slug), day(r.published_at || r.created_at), "0.7"]);
  if (kind === "author") return (await q("authors?select=slug,created_at&order=sort"))
    .map((r) => [...P("/author", "u", r.slug), day(r.created_at), "0.4"]);
  return null;
}
const xmlRes = (body) => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}\n`,
  { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
async function sitemap(kind, ctx) {
  if (!kind) {
    const lists = await Promise.all(SITEMAPS.map((k) => sitemapUrls(k, ctx)));
    const items = SITEMAPS.map((k, i) => {
      const last = lists[i].map((u) => u[2]).filter(Boolean).sort().pop();
      return `  <sitemap><loc>${SITE}/${k}-sitemap.xml</loc>${last ? `<lastmod>${last}</lastmod>` : ""}</sitemap>`;
    });
    return xmlRes(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join("\n")}\n</sitemapindex>`);
  }
  const rows = await sitemapUrls(kind, ctx);
  const body = rows.flatMap(([path, params, m, pr]) => {
    const alts = LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${esc(langUrl(l, path, params))}"/>`).join("") +
      `<xhtml:link rel="alternate" hreflang="x-default" href="${esc(langUrl("ar", path, params))}"/>`;
    return LANGS.map((l) => `  <url><loc>${esc(langUrl(l, path, params))}</loc>${m ? `<lastmod>${m}</lastmod>` : ""}<priority>${pr}</priority>${alts}</url>`);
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
