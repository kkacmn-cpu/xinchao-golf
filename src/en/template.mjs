// 영어 쪽 공통 틀(12-24 총괄 ADS24-1224 7번). 골프(src/en/)와 풀빌라(scripts/en/)가 같은 파일을 쓴다: 한쪽을 고치면 다른 쪽에도 그대로 복사한다.
// 공개 스위치: EN.contact에 영어 문의 길 { label, href }을 넣고 EN.live를 true로 바꾼다. 그 전에는 noindex이고 사이트맵·메뉴·hreflang에 넣지 않는다.
export const EN = {
  service: "Xinchao Travel Booking Service",
  live: false,
  contact: null,
};
if (EN.live && !EN.contact) throw new Error("영어 쪽 공개 전: EN.contact(영어 문의 길)가 비어 있습니다.");

export const esc = (value = "") => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

// 문의 단추 자리. 문의 길이 정해지기 전에는 단추 대신 빈 칸 표시만 나온다.
const askSlot = () => EN.contact
  ? `<a class="btn btn-ask" href="${esc(EN.contact.href)}" data-cta="en-ask">${esc(EN.contact.label)}</a>`
  : `<span class="ask-pending" lang="ko">영어 문의 길 미정</span>`;

const css = (accent) => `
:root{--a:${accent};--ink:#1d2623;--soft:#51605a;--line:#dbe4df;--bg:#f5f8f6}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{margin:0;background:#fff;color:var(--ink);font:400 17px/1.65 "Pretendard Variable",Pretendard,system-ui,-apple-system,"Segoe UI",sans-serif}
img{display:block;max-width:100%}a{color:var(--a)}
.shell{width:100%;max-width:1160px;margin:0 auto;padding:0 20px}
.top{border-bottom:1px solid var(--line)}.top .shell{display:flex;align-items:center;gap:10px;min-height:60px}
.top img{width:32px;height:32px;border-radius:8px}.top strong{font-size:17px;font-weight:700;line-height:1.25}
.hero{background:var(--a);color:#fff}.hero-photo img{width:100%;height:100%;object-fit:cover}
.hero-photo{aspect-ratio:3/2;overflow:hidden}
.hero-copy{padding:28px 20px 32px}.hero-copy p{margin:0}
.where{font-size:16px;opacity:.92}h1{margin:6px 0 12px;font-size:32px;line-height:1.2;font-weight:700;letter-spacing:-.01em}
.lead{font-size:18px;line-height:1.55}
.actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}
.btn,.ask-pending{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:12px 20px;border-radius:10px;font-size:17px;font-weight:700;text-decoration:none}
.btn-ask{background:#fff;color:var(--a)}.btn-line{border:1.5px solid rgba(255,255,255,.75);color:#fff}
.ask-pending{border:2px dashed currentColor;font-weight:400}
.facts{display:grid;grid-template-columns:1fr 1fr;margin:0;border-bottom:1px solid var(--line)}
.facts div{padding:16px 0;border-top:1px solid var(--line)}.facts div:nth-child(-n+2){border-top:0}
.facts div:nth-child(odd){padding-right:14px}.facts div:nth-child(even){padding-left:14px;border-left:1px solid var(--line)}
.facts div:last-child:nth-child(odd){grid-column:1/-1}
dt{font-size:15px;color:var(--soft)}dd{margin:2px 0 0;font-weight:700;line-height:1.4}
section{padding:36px 0}section.tint{background:var(--bg)}
h2{margin:0 0 14px;font-size:25px;line-height:1.28;font-weight:700}h3{margin:22px 0 4px;font-size:18px;line-height:1.4;font-weight:700}
p{margin:0 0 12px}ul,ol{margin:0;padding-left:22px}li{margin:0 0 8px}.facts-note{margin:12px 0 0}.note{color:var(--soft);font-size:16px}
.photos{display:grid;gap:10px}.photos img{width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:10px}
table{width:100%;border-collapse:collapse;font-size:16px;line-height:1.45}caption{text-align:left;color:var(--soft);padding:0 0 10px}
th,td{padding:11px 10px 11px 0;border-top:1px solid var(--line);text-align:left;vertical-align:top}thead th{border-top:0;font-size:15px;color:var(--soft);font-weight:400}tbody th{font-weight:700}tbody tr:last-child>*{border-bottom:1px solid var(--line)}
.two>div+div{margin-top:40px}
.list{display:grid;gap:0;margin:0}.list div{padding:12px 0;border-top:1px solid var(--line)}
.cards{display:grid;gap:14px}.cards a{display:grid;grid-template-columns:128px 1fr;align-items:center;background:#fff;border:1px solid var(--line);border-radius:10px;overflow:hidden;color:inherit;text-decoration:none}
.cards img{width:100%;height:100%;min-height:92px;object-fit:cover}.cards span{display:block;padding:12px 14px 14px;font-size:16px;color:var(--soft)}.cards strong{display:block;color:var(--ink);font-size:17px;line-height:1.35}
.ask{background:var(--a);color:#fff}.ask p{max-width:640px}
footer{padding:26px 0 34px;color:var(--soft);font-size:15px}footer p{margin:0 0 6px}footer strong{color:var(--ink)}
@media (min-width:640px){.photos{grid-template-columns:repeat(3,1fr)}.cards{grid-template-columns:1fr 1fr}.cards a{display:block}.cards img{height:auto;aspect-ratio:3/2}}
@media (min-width:900px){
.hero-in{display:grid;grid-template-columns:5fr 7fr;max-width:1160px;margin:0 auto;padding:0 20px;align-items:center;gap:44px}
.hero-photo{order:2;aspect-ratio:3/2;margin:28px 0;border-radius:12px}.hero-copy{padding:36px 0}h1{font-size:42px}.lead{font-size:19px}
.facts{grid-template-columns:repeat(4,1fr)}.facts div,.facts div:nth-child(odd),.facts div:nth-child(even){border-top:0;border-left:1px solid var(--line);padding:20px 18px}
.facts div:first-child{border-left:0;padding-left:0}.facts div:last-child:nth-child(odd){grid-column:auto}
section{padding:52px 0}h2{font-size:30px}.two{display:grid;grid-template-columns:1fr 1fr;gap:56px}.two>div+div{margin-top:0}.cards{grid-template-columns:repeat(4,1fr)}}
`;

const table = ({ caption, head, rows }) => `<table>${caption ? `<caption>${esc(caption)}</caption>` : ""}<thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(([a, ...rest]) => `<tr><th scope="row">${esc(a)}</th>${rest.map((v) => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const links = (items) => items.map(([title, href]) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>`).join(" · ");
const block = (b) => `<h2>${esc(b.title)}</h2>${b.text ? `<p>${esc(b.text)}</p>` : ""}${b.table ? table(b.table) : ""}${b.dl ? `<dl class="list">${b.dl.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}${b.items ? `<${b.ordered ? "ol" : "ul"}>${b.items.map((x) => `<li>${esc(x)}</li>`).join("")}</${b.ordered ? "ol" : "ul"}>` : ""}${b.qa ? b.qa.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("") : ""}${b.note ? `<p class="note" style="margin-top:14px">${esc(b.note)}</p>` : ""}${b.sources ? `<p class="note" style="margin-top:14px">Sources: ${links(b.sources)}${b.checked ? ` (checked ${esc(b.checked)})` : ""}</p>` : ""}`;

// page: { siteUrl, path, koPath, logo, accent, title, description, h1, where, lead, hero:{src,w,h,alt,focus}, facts:[[k,v]], photos:[{src,alt}], rows:[[block]|[block,block]], ask, others:{title,items:[{href,img,name,line}]}, schema, tracker }
export function enPage(page) {
  const url = page.siteUrl + page.path;
  const fullTitle = `${page.title} | ${EN.service}`;
  const alternates = EN.live ? `\n<link rel="alternate" hreflang="en" href="${url}">\n<link rel="alternate" hreflang="ko" href="${page.siteUrl + page.koPath}">` : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(page.description)}">
<meta name="robots" content="${EN.live ? "index,follow,max-image-preview:large" : "noindex,nofollow"}">
<link rel="canonical" href="${url}">${alternates}
<meta property="og:type" content="website">
<meta property="og:locale" content="en_US">
<meta property="og:site_name" content="${esc(EN.service)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${page.siteUrl + page.hero.src}">
<link rel="icon" href="${page.logo}">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<style>${css(page.accent)}</style>
<script type="application/ld+json">${JSON.stringify(page.schema).replaceAll("<", "\\u003c")}</script>
</head>
<body>
<header class="top"><div class="shell"><img src="${page.logo}" width="32" height="32" alt=""><strong>${esc(EN.service)}</strong></div></header>
<main>
<div class="hero"><div class="hero-in">
<div class="hero-photo"><img src="${page.hero.src}" width="${page.hero.w}" height="${page.hero.h}" alt="${esc(page.hero.alt)}" fetchpriority="high"${page.hero.focus ? ` style="object-position:${page.hero.focus}"` : ""}></div>
<div class="hero-copy"><p class="where">${esc(page.where)}</p><h1>${esc(page.h1)}</h1><p class="lead">${esc(page.lead)}</p><div class="actions">${askSlot()}<a class="btn btn-line" href="#details">See the details</a></div></div>
</div></div>
<div class="shell"><dl class="facts">${page.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>${page.factsNote ? `<p class="note facts-note">${esc(page.factsNote)}</p>` : ""}</div>
${page.rows.map((row, i) => `<section${i === 0 ? ' id="details"' : ""}${i % 2 ? ' class="tint"' : ""}><div class="shell${row.length > 1 ? " two" : ""}">${row.map((b) => (b.photos ? `<h2>${esc(b.title)}</h2><div class="photos">${b.photos.map((p) => `<img src="${p.src}" alt="${esc(p.alt)}" loading="lazy" decoding="async">`).join("")}</div>` : `<div>${block(b)}</div>`)).join("")}</div></section>`).join("\n")}
<section class="ask"><div class="shell"><h2>${esc(page.ask.title)}</h2><p>${esc(page.ask.text)}</p><div class="actions">${askSlot()}</div></div></section>
<section class="tint"><div class="shell"><h2>${esc(page.others.title)}</h2><div class="cards">${page.others.items.map((o) => `<a href="${o.href}"><img src="${o.img}" alt="" loading="lazy" decoding="async"><span><strong>${esc(o.name)}</strong>${esc(o.line)}</span></a>`).join("")}</div></div></section>
</main>
<footer><div class="shell"><p><strong>${esc(EN.service)}</strong></p><p>Operated in Vietnam by NURIGO CO., LTD · Tax code (MST) 0319810922 · Registered in Ho Chi Minh City on 26 November 2026</p><p>This website does not sell or take payment online.</p></div></footer>
${page.tracker || ""}
</body>
</html>
`;
}
