// 2026-12-21 총괄: rss.xml 항목에 요약이 아니라 쪽 본문 전체를 싣는다(네이버 서치어드바이저가 권하는 방식).
// 쪽 HTML의 <main>에서 글·표·사진만 남긴다. 화면 부품(스크립트·입력 칸·단추·길잡이)은 빼고, 주소는 모두 https로 시작하게 바꾼다.
const DROP = new Set(["script", "style", "svg", "noscript", "template", "iframe", "button", "form", "fieldset", "select", "textarea", "nav"]);
const KEEP = new Set(["h1", "h2", "h3", "h4", "p", "ul", "ol", "li", "dl", "dt", "dd", "table", "caption", "thead", "tbody", "tr", "th", "td", "strong", "b", "em", "a", "br", "figure", "figcaption", "blockquote", "img"]);
const attr = (attrs, name) => (attrs.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`)) || [, ""])[1];

export function rssBody(html, pageUrl) {
  const start = html.search(/<main\b/);
  const end = html.lastIndexOf("</main>");
  if (start < 0 || end < start) throw new Error(`rss 본문: <main> 없음 ${pageUrl}`);
  const absolute = (url) => { try { return new URL(url.replace(/&amp;/g, "&"), pageUrl).href.replace(/&/g, "&amp;"); } catch { return ""; } };
  let out = "";
  let skip = null; // 빼는 중인 요소
  const links = []; // 열린 <a>를 남겼는지
  for (const m of html.slice(start, end).matchAll(/<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|([^<]+)/g)) {
    if (m[4] !== undefined) { if (!skip) out += m[4]; continue; }
    if (!m[2]) continue;
    const tag = m[2].toLowerCase();
    const closing = m[1] === "/";
    if (skip) {
      if (tag === skip.tag) skip.depth += closing ? -1 : 1;
      if (skip.depth === 0) skip = null;
      continue;
    }
    if (DROP.has(tag)) { if (!closing && !m[3].endsWith("/")) skip = { tag, depth: 1 }; continue; }
    if (tag === "a") {
      const href = closing ? "" : attr(m[3], "href");
      const url = href && !href.startsWith("#") ? absolute(href) : "";
      if (!closing) { links.push(Boolean(url)); if (url) out += `<a href="${url}">`; }
      else if (links.pop()) out += "</a>";
    } else if (tag === "img") {
      const src = attr(m[3], "src");
      if (src && !src.startsWith("data:")) out += `<img src="${absolute(src)}" alt="${attr(m[3], "alt")}">`;
    } else if (KEEP.has(tag)) out += closing ? `</${tag}>` : `<${tag}>`;
    else if (!["span", "small", "time", "code", "wbr", "label"].includes(tag)) out += "\n";
  }
  return out.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/\]\]>/g, "]]&gt;").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
}
