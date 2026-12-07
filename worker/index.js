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

export default {
  // مهمة يومية (9:00 صباحاً بتوقيت الرياض): طلب خفيف على Supabase يمنع إيقاف المشروع
  // (الخطة المجانية توقف المشروع بعد 7 أيام بلا نشاط)
  async scheduled(event, env, ctx) {
    ctx.waitUntil(fetch(`${SB}/rest/v1/settings?select=key&limit=1`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } })
      .then((r) => console.log(`[keepalive] ${new Date().toISOString()} → ${r.status}`)));
  },

  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    // نسخة www وأي رابط قديم (.html أو /index أو شَرطة في الآخر) → تحويل دائم 301 للرابط الأساسي
    if (url.hostname.startsWith("www.")) { url.hostname = url.hostname.slice(4); return Response.redirect(url.toString(), 301); }
    if (req.method === "GET" || req.method === "HEAD") {
      const sm = /^\/(?:(page|service|project|post|author)-)?sitemap\.xml$/.exec(url.pathname);
      if (sm) return sitemap(sm[1], ctx);
      const to = cleanPath(url.pathname);
      if (to) { const [p, q] = to.split("?"); url.pathname = p; if (q) url.search = "?" + q; return Response.redirect(url.toString(), 301); }
    }
    if (req.headers.get("Range") && /\.mp4$/i.test(url.pathname) && req.method === "GET") return range(req, env, url);

    // صفحات HTML (بدون امتداد أو .html): نطلب النسخة كاملة دائماً، لأن ردّ «لم يتغيّر» (304)
    // يجعل المتصفح يعرض نسخته القديمة بدون بيانات SEO المحدّثة
    const isPage = req.method === "GET" && !url.pathname.startsWith("/admin") && /(^|\/)([^./]+|[^/]+\.html)?$/.test(url.pathname);
    let areq = req;
    if (isPage) { const h = new Headers(req.headers); h.delete("If-None-Match"); h.delete("If-Modified-Since"); areq = new Request(req, { headers: h }); }
    const res = await env.ASSETS.fetch(areq);
    if (!isPage || res.status !== 200 || !(res.headers.get("content-type") || "").includes("text/html")) return res;

    let seo = null;
    try { seo = await withTimeout(buildSeo(url, ctx), 1500); } catch (e) { console.error("seo", e && e.message); }
    return rewrite(res, seo || { schemas: [], faqs: [] }, canonicalFor(url));
  },
};

/* ─────────── بيانات SEO لكل نوع صفحة ─────────── */
async function buildSeo(url, ctx) {
  const path = url.pathname.replace(/\.html$/, "").replace(/\/+$/, "") || "/";
  const q = url.searchParams;
  const out = { schemas: [], faqs: [], extra: "" };

  if (PAGES[path]) {
    const r = (await sb(`pages?key=eq.${PAGES[path]}&select=*`, ctx))?.[0];
    if (!r) return null;
    out.title = r.seo_title_ar; out.desc = r.seo_desc_ar; out.faqs = r.faqs || []; out.extra = r.schema_extra || "";
  } else if (path === "/article" && q.get("a")) {
    const r = (await sb(`posts?slug=eq.${enc(q.get("a"))}&published=eq.true&select=slug,title_ar,excerpt_ar,cover_url,cover_alt_ar,published_at,created_at,tag_ids,seo_title_ar,seo_desc_ar,schema_extra,faqs,blog_categories(name_ar),authors(slug,name_ar,name_en,role_ar,avatar_url)`, ctx))?.[0];
    if (!r) return null;
    const tags = r.tag_ids?.length ? await sb(`tags?id=in.(${r.tag_ids.join(",")})&select=name_ar`, ctx) : [];
    const link = `${SITE}/article?a=${r.slug}`, img = abs(r.cover_url);
    Object.assign(out, { title: r.seo_title_ar || `${r.title_ar} — Blue`, desc: r.seo_desc_ar || r.excerpt_ar,
      image: img, canonical: link, faqs: r.faqs || [], extra: r.schema_extra || "", ogType: "article" });
    const a = r.authors;
    out.schemas.push({
      "@context": "https://schema.org", "@type": "BlogPosting", headline: r.title_ar, description: out.desc,
      image: img ? [img] : undefined, datePublished: r.published_at || r.created_at, inLanguage: "ar",
      mainEntityOfPage: link, articleSection: r.blog_categories?.name_ar,
      keywords: (tags || []).map((t) => t.name_ar).join("، ") || undefined,
      author: a ? { "@type": "Person", name: a.name_ar, alternateName: a.name_en || undefined, jobTitle: a.role_ar || undefined,
        url: `${SITE}/author?u=${a.slug}`, image: abs(a.avatar_url) } : ORG,
      publisher: ORG,
    });
  } else if (path === "/service" && q.get("s")) {
    const r = (await sb(`services?slug=eq.${enc(q.get("s"))}&published=eq.true&select=slug,title_ar,desc_ar,lead_ar,cover_url,seo_title_ar,seo_desc_ar,schema_extra,faqs`, ctx))?.[0];
    if (!r) return null;
    const link = `${SITE}/service?s=${r.slug}`;
    Object.assign(out, { title: r.seo_title_ar || `${r.title_ar} — Blue`, desc: r.seo_desc_ar || r.lead_ar || r.desc_ar,
      image: abs(r.cover_url), canonical: link, faqs: r.faqs || [], extra: r.schema_extra || "" });
    out.schemas.push({ "@context": "https://schema.org", "@type": "Service", name: r.title_ar, description: out.desc,
      url: link, provider: ORG, areaServed: { "@type": "Country", name: "Saudi Arabia" } });
  } else if (path === "/author" && q.get("u")) {
    const r = (await sb(`authors?slug=eq.${enc(q.get("u"))}&select=*`, ctx))?.[0];
    if (!r) return null;
    const link = `${SITE}/author?u=${r.slug}`;
    Object.assign(out, { title: `${r.name_ar}${r.role_ar ? " — " + r.role_ar : ""} | Blue`, desc: (r.bio_ar || "").slice(0, 300),
      image: abs(r.avatar_url), canonical: link, ogType: "profile" });
    out.schemas.push({ "@context": "https://schema.org", "@type": "ProfilePage", url: link,
      mainEntity: { "@type": "Person", name: r.name_ar, alternateName: r.name_en || undefined, jobTitle: r.role_ar || undefined,
        description: r.bio_ar || undefined, image: abs(r.avatar_url), url: link, worksFor: ORG,
        sameAs: (r.links || []).length ? r.links : undefined } });
    out.author = r;
  } else return null;

  const faqs = (out.faqs || []).filter((f) => f && f.q_ar && f.a_ar);
  out.faqs = faqs;
  if (faqs.length) out.schemas.push({ "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q_ar, acceptedAnswer: { "@type": "Answer", text: f.a_ar } })) });
  return out;
}

/* ─────────── الكتابة داخل HTML ─────────── */
function rewrite(res, s, canonical) {
  const setAttr = (v) => ({ element(e) { if (v) e.setAttribute("content", v); } });
  let rw = new HTMLRewriter()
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
    // Canonical واحد لكل صفحة يشاور على رابطها الأساسي (نحذف أي وسم قديم ونضيف الصحيح)
    .on('link[rel="canonical"]', { element(e) { e.remove(); } })
    .on("head", { element(e) {
      e.append(`<link rel="canonical" href="${esc(canonical)}">`, { html: true });
      const ld = s.schemas.map((o) => `<script type="application/ld+json">${json(o)}</script>`).join("");
      let extra = (s.extra || "").trim();
      if (extra && /^[\[{]/.test(extra)) extra = `<script type="application/ld+json">${extra}</script>`;
      if (ld || extra) e.append(ld + extra, { html: true });
    } });
  if (s.faqs.length) rw = rw.on("#faqs", { element(e) {
    e.removeAttribute("hidden");
    e.setInnerContent(faqHtml(s.faqs), { html: true });
  } });
  if (s.author) rw = rw.on("#author-ssr", { element(e) { e.setInnerContent(authorHtml(s.author), { html: true }); } });
  const h = new Headers(res.headers); h.delete("content-length"); h.delete("etag"); h.delete("last-modified");
  h.set("cache-control", "public, max-age=0, must-revalidate");
  return rw.transform(new Response(res.body, { status: res.status, headers: h }));
}

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function faqHtml(faqs) {
  return `<div class="wrap"><h2 class="display h2" style="margin-bottom:28px" data-ar="الأسئلة الشائعة" data-en="FAQ">الأسئلة الشائعة</h2>
  <div class="faqlist">${faqs.map((f) => `<details class="faq"><summary data-ar="${esc(f.q_ar)}" data-en="${esc(f.q_en || f.q_ar)}">${esc(f.q_ar)}</summary>
    <p data-ar="${esc(f.a_ar)}" data-en="${esc(f.a_en || f.a_ar)}">${esc(f.a_ar)}</p></details>`).join("")}</div></div>`;
}
function authorHtml(a) {
  return `<h1 class="display h2" data-ar="${esc(a.name_ar)}" data-en="${esc(a.name_en || a.name_ar)}">${esc(a.name_ar)}</h1>
  <p class="eyebrow" data-ar="${esc(a.role_ar)}" data-en="${esc(a.role_en || a.role_ar)}">${esc(a.role_ar)}</p>
  <p class="lead" data-ar="${esc(a.bio_ar)}" data-en="${esc(a.bio_en || a.bio_ar)}">${esc(a.bio_ar)}</p>`;
}

/* ─────────── الروابط الأساسية ─────────── */
// الصفحات التي يحدّد محتواها مُعامل في الرابط، وما عداها يُحذف من الـ Canonical (مثل utm)
const KEY_PARAM = { "/service": "s", "/article": "a", "/author": "u", "/project": "w" };
function canonicalFor(url) {
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const k = KEY_PARAM[path], v = k && url.searchParams.get(k);
  return SITE + path + (v ? `?${k}=${enc(v)}` : "");
}
// يرجّع الرابط الأساسي لو كان الرابط المطلوب صيغة قديمة، وإلا null
function cleanPath(p) {
  if (p === "/admin") return "/admin/";
  if (p.startsWith("/admin/") || p.startsWith("/assets/")) return null;
  if (/^\/service-motion(\.html)?\/?$/.test(p)) return "/service?s=motion";
  let n = p;
  if (n.length > 1 && n.endsWith("/")) n = n.replace(/\/+$/, "");
  if (/\.html$/.test(n)) n = n.slice(0, -5);
  if (n === "/index" || n === "") n = "/";
  if (n === "/404") return null;
  return n !== p && !/\.[a-z0-9]+$/i.test(n) ? n : null;
}

/* ─────────── خريطة الموقع (تتحدّث تلقائياً من لوحة التحكم) ───────────
   /sitemap.xml فهرس يشاور على ملف لكل نوع محتوى */
const SITEMAPS = ["page", "service", "project", "post", "author"];
const day = (d) => (d ? String(d).slice(0, 10) : "");
async function sitemapUrls(kind, ctx) {
  const q = (p) => sb(p, ctx).catch(() => null).then((r) => r || []);
  if (kind === "page") return [["/", "", "1.0"], ["/about", "", "0.8"], ["/services", "", "0.9"], ["/portfolio", "", "0.9"],
    ["/blog", "", "0.8"], ["/contact", "", "0.7"], ["/reel", "", "0.6"]];
  if (kind === "service") return (await q("services?published=eq.true&select=slug&order=sort"))
    .map((r) => [`/service?s=${enc(r.slug)}`, "", "0.8"]);
  if (kind === "project") return (await q("projects?published=eq.true&select=slug,updated_at&order=sort"))
    .map((r) => [`/project?w=${enc(r.slug)}`, day(r.updated_at), "0.7"]);
  if (kind === "post") return (await q("posts?published=eq.true&select=slug,published_at,created_at&order=published_at.desc"))
    .map((r) => [`/article?a=${enc(r.slug)}`, day(r.published_at || r.created_at), "0.7"]);
  if (kind === "author") return (await q("authors?select=slug,created_at&order=sort"))
    .map((r) => [`/author?u=${enc(r.slug)}`, day(r.created_at), "0.4"]);
  return null;
}
const xmlRes = (body) => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}\n`,
  { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
async function sitemap(kind, ctx) {
  if (!kind) {
    const lists = await Promise.all(SITEMAPS.map((k) => sitemapUrls(k, ctx)));
    const items = SITEMAPS.map((k, i) => {
      const last = lists[i].map((u) => u[1]).filter(Boolean).sort().pop();
      return `  <sitemap><loc>${SITE}/${k}-sitemap.xml</loc>${last ? `<lastmod>${last}</lastmod>` : ""}</sitemap>`;
    });
    return xmlRes(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join("\n")}\n</sitemapindex>`);
  }
  const urls = await sitemapUrls(kind, ctx);
  return xmlRes(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map(([u, m, p]) => `  <url><loc>${esc(SITE + u)}</loc>${m ? `<lastmod>${m}</lastmod>` : ""}<priority>${p}</priority></url>`).join("\n") +
    `\n</urlset>`);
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
