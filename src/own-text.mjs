// 12-10 검색 노출 5칸 건1: 사이트맵 lastmod를 "그 쪽 제목·본문이 실제로 바뀐 날"로.
// 쪽 <main> 전체 해시는 여러 쪽에 같이 붙는 칸(상담 띠·빵부스러기·카드 가격 기준 줄·다른 쪽 카드·다른 글 목록·링크 글자·결제 안내 같은 공통 문구)이
// 바뀔 때마다 날짜가 한꺼번에 올라갔다(12-04·12-06·12-08 몰림). 그래서 그 쪽만의 글자만 모아 해시한다.
import { createHash } from "node:crypto";

const DROP_TAGS = new Set(["script", "style", "svg", "noscript", "template", "a", "button", "form", "nav", "aside", "footer", "picture", "iframe"]);
const VOID_TAGS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
// 여러 쪽에 같이 붙는 칸(공통 틀·다른 쪽 카드 묶음)
const DROP_CLASS = /(^|\s)(cta-section|cta-inner|breadcrumb|price-basis|board-scope|post-grid|rent-cta|stay-combo-box|hero-x-actions|home-define|[\w-]*-grid|grid|[\w-]*cards?|related[\w-]*|more-[\w-]+|share[\w-]*)(\s|$)/;

// 쪽 글을 글자 덩어리(글 마디)로 나눈다. 첫 덩어리는 <title>.
export function ownBlocks(html) {
  const title = (html.match(/<title>([\s\S]*?)<\/title>/) || [, ""])[1].replace(/\s+/g, " ").trim();
  const start = html.indexOf('<main id="main">');
  const end = html.lastIndexOf("</main>");
  const main = start < 0 || end < 0 ? html : html.slice(start + 16, end);
  const out = [];
  const stack = []; // 빼는 중인 요소 이름과 깊이
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*?)(\/?)>|([^<]+)/g;
  let m;
  while ((m = re.exec(main))) {
    if (m[0].startsWith("<!--")) continue;
    if (m[5] !== undefined) {
      if (!stack.length) {
        const text = m[5].replace(/&nbsp;|&#160;/g, " ").replace(/\?v=[0-9a-f]{10}/g, "").replace(/\s+/g, " ").trim();
        if (text) out.push(text);
      }
      continue;
    }
    const closing = m[1] === "/";
    const tag = m[2].toLowerCase();
    const selfClosing = m[4] === "/" || VOID_TAGS.has(tag);
    if (stack.length) {
      const top = stack[stack.length - 1];
      if (tag === top.tag) {
        if (closing) { top.depth -= 1; if (top.depth === 0) stack.pop(); }
        else if (!selfClosing) top.depth += 1;
      }
      continue;
    }
    if (closing || selfClosing) continue;
    const cls = (m[3].match(/\bclass="([^"]*)"/) || [, ""])[1];
    if (DROP_TAGS.has(tag) || DROP_CLASS.test(cls)) stack.push({ tag, depth: 1 });
  }
  return [title, ...out];
}

// 여러 쪽(SHARED_MIN쪽 이상)에 똑같이 나오는 덩어리는 공통 문구(결제 안내·안내 상자 등)라 뺀다. freq = 덩어리 → 나오는 쪽 수.
export const SHARED_MIN = 5;
export function blockFrequency(blockLists) {
  const freq = new Map();
  for (const blocks of blockLists) for (const b of new Set(blocks)) freq.set(b, (freq.get(b) || 0) + 1);
  return freq;
}
export function ownHash(blocks, freq) {
  const own = blocks.filter((b, i) => i === 0 || (freq.get(b) || 0) < SHARED_MIN);
  return createHash("sha1").update(own.join("\n").replace(/\r/g, "")).digest("hex").slice(0, 12);
}
