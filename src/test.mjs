import { access, readFile as readRaw, readdir } from "node:fs/promises";
// 11-26 총괄 결정: 골프장 1인 하한(견적기 값, card-price·hero-price·region-floor·floor-cell)만 금액 표시를 허용한다.
// 아래 금액 금지 검사는 이 표시를 뺀 HTML로 하고, 하한 값 자체는 맨 아래 검사에서 견적기 자료와 맞춰 본다.
const FLOOR_MARKUP = /<p class="(?:card-price|hero-price|region-floor)">[\s\S]*?<\/p>|<td class="floor-cell"[^>]*>[\s\S]*?<\/td>|<th scope="col">1인 1라운드<\/th>/g;
const readFile = async (file, enc) => { const s = await readRaw(file, enc); return enc && String(file).endsWith(".html") ? s.replace(FLOOR_MARKUP, " ") : s; };
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadMarkdownPosts } from "./blog-content.mjs";
import { apartments, courses, golfAreas, site, villas } from "./site-data.mjs";
import { topicHubs } from "./topic-hubs.mjs";
import { legacyGolfDestination, legacyGolfPaths } from "./legacy-golf-paths.mjs";
import { EN } from "./en/template.mjs";
import { enGolfSlugs } from "./en/golf.mjs";
import { retiredGuides } from "./retired-guides.mjs";
import { pricing } from "./pricing-guide.mjs";
import { golfRentPath, hcmCourses, rentGoCodes, rentPages } from "./rent-data.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const failures = [];
const markdownPosts = await loadMarkdownPosts(path.join(root, "src/content/blog"));
const guideCount = JSON.parse(await readFile(path.join(root, "src/content/guides.json"), "utf8")).length;
// 차량 렌트(/rent 허브 1 + 상황별 + 호치민권 골프장별)가 페이지·사이트맵에 더해진다(2026-11-20).
const rentPageCount = 1 + rentPages.length + hcmCourses.length;
// +1 지도 쪽(/map, 2026-11-22)
// 2026-11-23: /airport(공항 픽업·패스트트랙) 1쪽 추가 → 29·28.
const expectedContentPages = 31 + courses.length + markdownPosts.length + 1 + guideCount + rentPageCount; // +1 자주 묻는 질문(/faq.html, 2026-11-24)
const expectedSitemapUrls = 30 + courses.length + markdownPosts.length + 1 + guideCount + rentPageCount + (EN.live ? enGolfSlugs.length : 0);
// 붕따우 지역 게시판(/regions/vungtau.html)이 생겨 페이지·사이트맵이 1개씩 늘었다(2026-11-20).
// 숙소 상세 19쪽(아파트 4·빌라 15)은 호치민풀빌라로 넘겨 페이지·사이트맵에서 빠지고, 상세 주소 19개 이동 규칙이 늘었다(2026-11-20).
const expectedRedirects = 72 + markdownPosts.length + legacyGolfPaths.length * 2 + Object.keys(retiredGuides).length; // 12-22: /go/villa-golf-combo(.html) 2. 12-10: 끝 / 떼기 1 + 옛 골프 주소 끝 / 판 74 더함. 그 전: 69 = /regions/<키>→.html 1(12-04) + 68 = 기존 45 + 옛 주소→새 주소 2 + 숙소 상세 19 + /zh→/zh/price 1(2026-11-28) + 확장자 없는 영상 /go/ 코드→.html 1(2026-12-04), 닫힌 골프 사이트 옛 상세 주소 74, 거둔 같은 틀 안내글 42(2026-11-27)

async function collect(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const output = [];
  for (const entry of entries) {
    if (entry.name === "client" && path.resolve(dir) === dist) continue;
    const target = path.join(dir, entry.name);
    if (entry.isDirectory()) output.push(...await collect(target));
    else output.push(target);
  }
  return output;
}

const files = await collect(dist);
const htmlFiles = files.filter((file) => file.endsWith(".html"));
const contentPages = [];
const titles = new Map();

const count = (text, regex) => [...text.matchAll(regex)].length;
const exists = async (target) => { try { await access(target); return true; } catch { return false; } };

for (const file of htmlFiles) {
  const relative = path.relative(dist, file).split(path.sep).join("/");
  if (/^(google|naver)[^/]+\.html$/i.test(relative)) continue;
  // /zh/price: 위챗으로 보내는 중국어 가격 안내(noindex). 한국어 쪽 공통 검사 대신 아래 전용 검사.
  if (relative.startsWith("zh/")) continue;
  // /en/: 영어 골프장 쪽(12-24). 아래 전용 검사.
  if (relative.startsWith("en/")) continue;
  const html = await readFile(file, "utf8");
  const redirect = /http-equiv="refresh"/i.test(html);
  if (!redirect) {
    contentPages.push(relative);
    if (/http:\/\//i.test(html)) failures.push(`${relative}: 비보안 http 링크 존재`);
    if (/신짜오호치민/.test(html)) failures.push(`${relative}: 이전 브랜드명 잔존`);
    const ids = [...html.matchAll(/\bid="([^"]+)"/gi)].map((match) => match[1]);
    const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
    if (duplicateIds.length) failures.push(`${relative}: 중복 id ${[...new Set(duplicateIds)].join(", ")}`);
    for (const [label, regex, expected] of [
      ["title", /<title\b[^>]*>/gi, 1],
      ["description", /<meta\s+name="description"/gi, 1],
      ["canonical", /<link\s+rel="canonical"/gi, 1],
      ["H1", /<h1\b/gi, 1],
      ["OG 제목", /<meta\s+property="og:title"/gi, 1],
      ["OG 이미지 설명", /<meta\s+property="og:image:alt"/gi, 1],
      ["Twitter 제목", /<meta\s+name="twitter:title"/gi, 1],
      ["Twitter 설명", /<meta\s+name="twitter:description"/gi, 1],
      ["Twitter 이미지", /<meta\s+name="twitter:image"/gi, 1],
    ]) {
      const actual = count(html, regex);
      if (actual !== expected) failures.push(`${relative}: ${label} ${actual}개`);
    }
    const title = html.match(/<title>([^<]+)<\/title>/i)?.[1];
    if (title) {
      if (titles.has(title)) failures.push(`${relative}: 중복 title (${title})`);
      titles.set(title, relative);
    }
    for (const image of html.matchAll(/<img\b([^>]+)>/gi)) {
      const attrs = image[1];
      for (const attr of ["src", "alt", "width", "height"]) {
        if (!new RegExp(`\\b${attr}=`).test(attrs)) failures.push(`${relative}: 이미지 ${attr} 누락`);
      }
    }
    for (const button of html.matchAll(/<button\b([^>]*)>/gi)) {
      if (!/\btype="(?:button|submit)"/i.test(button[1])) failures.push(`${relative}: type 없는 button`);
    }
    for (const link of html.matchAll(/<a\b([^>]*)\btarget="_blank"([^>]*)>/gi)) {
      const attrs = `${link[1]} ${link[2]}`;
      if (!/\brel="[^"]*noopener[^"]*"/i.test(attrs)) failures.push(`${relative}: 새 창 링크 noopener 누락`);
    }
    if (/\bjs-consult\b|id="consult-dialog"|id="consult-form"/.test(html)) failures.push(`${relative}: 중간 상담창 경로 잔존`);
    if (html.includes("_FXwxkG/chat")) failures.push(`${relative}: 종합 상담 채널 혼용`);
    if (!html.includes(`href="${site.kakaoUrl}" target="_blank" rel="noopener noreferrer"`)) failures.push(`${relative}: 골프 상담 직접 연결 누락`);

    const schemas = [];
    for (const block of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
      try { schemas.push(JSON.parse(block[1])); }
      catch (error) { failures.push(`${relative}: JSON-LD 문법 오류 (${error.message})`); }
    }
    const schemaTypes = schemas.map((schema) => schema["@type"]);
    const collectionPages = ["golf/index.html", "regions/index.html", "services/index.html", "services/apartments.html", "services/villas.html", "blog/index.html", "golf-price/index.html", "golf-booking/index.html", "golf-itinerary/index.html"];
    if (collectionPages.includes(relative) || relative === "services/vehicle.html") {
      const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
      const expectedType = relative === "services/vehicle.html" ? "WebPage" : "CollectionPage";
      const pages = schemas.filter((schema) => schema["@type"] === expectedType);
      if (pages.length !== 1) failures.push(`${relative}: ${expectedType} 구조화 데이터 정확히 1개 필요`);
      const page = pages[0];
      if (page?.url !== canonical || page?.["@id"] !== `${canonical}#webpage`) failures.push(`${relative}: 구조화 페이지 URL 불일치`);
      if (page?.publisher?.["@id"] !== `${site.siteUrl}/#organization` || page?.isPartOf?.["@id"] !== `${site.siteUrl}/#website`) failures.push(`${relative}: 브랜드 연결 누락`);
      const plainTitle = title?.split(" | ")[0];
      if (page?.name !== plainTitle || page?.inLanguage !== "ko-KR") failures.push(`${relative}: 구조화 제목·언어 불일치`);
      if (relative === "services/vehicle.html") {
        const service = page?.mainEntity;
        if (service?.["@type"] !== "Service" || service?.name !== plainTitle || service?.url !== canonical || service?.provider?.["@id"] !== `${site.siteUrl}/#organization` || service?.areaServed?.name !== "호치민") failures.push(`${relative}: 차량 상담 서비스 계약 불일치`);
      }
      if (/(?:"offers"|"aggregateRating"|"review"|"price"|"availability")\s*:/.test(JSON.stringify(page))) failures.push(`${relative}: 미확인 판매·평점 구조화 데이터`);
    }
    if (relative === "404.html" && schemaTypes.some((type) => ["WebPage", "CollectionPage", "Service"].includes(type))) failures.push(`${relative}: 오류 페이지를 공개 서비스로 표기`);
    if (relative === "index.html" && !schemaTypes.includes("Organization")) failures.push(`${relative}: Organization 구조화 데이터 누락`);
    // 12-03 전체점검 1번: FAQPage 질문·답은 화면 본문(main)에 그대로 보여야 한다.
    const mainText = (html.match(/<main id="main"[^>]*>([\s\S]*?)<\/main>/)?.[1] || "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ");
    const squash = (value) => String(value).replace(/\s+/g, " ").trim();
    for (const faqSchema of schemas.filter((schema) => schema["@type"] === "FAQPage")) {
      for (const item of faqSchema.mainEntity || []) {
        if (!mainText.includes(squash(item.name)) || !mainText.includes(squash(item.acceptedAnswer?.text || ""))) failures.push(`${relative}: FAQ 스키마가 화면 문답과 다름 (${squash(item.name).slice(0, 30)})`);
      }
    }
    if (html.includes('class="ai-badge"')) failures.push(`${relative}: 'AI 연출 이미지' 배지(회사 지침 22번: 붙이지 않음)`);
    if (relative === "index.html" && !schemaTypes.includes("WebSite")) failures.push(`${relative}: WebSite 구조화 데이터 누락`);
    if (/^golf\/.+\.html$/.test(relative) && relative !== "golf/index.html" && !schemaTypes.includes("GolfCourse")) failures.push(`${relative}: GolfCourse 구조화 데이터 누락`);
    if (/class="breadcrumb\b/.test(html) && !schemaTypes.includes("BreadcrumbList")) failures.push(`${relative}: BreadcrumbList 구조화 데이터 누락`);
    if (/^blog\/.+\.html$/.test(relative) && relative !== "blog/index.html" && !schemaTypes.includes("Article")) failures.push(`${relative}: Article 구조화 데이터 누락`);
    if (/^blog\/.+\.html$/.test(relative) && relative !== "blog/index.html" && !/property="og:type" content="article"/.test(html)) failures.push(`${relative}: Article OG 유형 누락`);
  }

  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/gi)) {
    const raw = match[1];
    if (/^(?:https?:|mailto:|tel:|#|data:|javascript:)/.test(raw)) continue;
    const clean = raw.split(/[?#]/)[0];
    if (!clean) continue;
    let target;
    if (clean.startsWith("/")) target = path.join(dist, clean);
    else target = path.resolve(path.dirname(file), clean);
    if (clean.endsWith("/")) target = path.join(target, "index.html");
    // /go/<코드>는 vercel rewrites가 /go/<코드>.html로 보낸다.
    if (/^\/go\/[a-z0-9-]+$/.test(clean)) target = path.join(dist, `${clean}.html`);
    if (!await exists(target)) failures.push(`${relative}: 없는 경로 ${raw}`);
  }
}

const script = await readFile(path.join(dist, "assets/js/site.js"), "utf8");
try { new Function(script); } catch (error) { failures.push(`site.js 문법 오류: ${error.message}`); }
// 옛 상담 대화상자(중간 입력 단계)는 없어야 한다. 클립보드 복사는 홈 상담 준비표 요약에만 쓴다(2026-11-20 손님 점검 #11).
if (/consult-dialog|consult-form|js-consult/.test(script)) failures.push("상담 스크립트에 중간 입력 경로 잔존");
// 11-21 총괄 승인: 상세 쪽 빠른 견적 카드(.quick-quote)도 요약 복사를 쓴다(기존 카톡 단추는 그대로, 중간 입력 단계 아님). 복사는 이 두 곳뿐.
// + 상세 하단 "이 골프장으로 견적" 한 번 복사(data-one-tap, 2026-11-22)
// + 골프장 비교 담기 '이 골프장들로 견적' 요약 복사(.cmp-quote, 2026-11-23 총괄 '우리만 있는 기능')
// + 골프 일정 담기 '한 번에 견적' 요약 복사(window.golfTrip, 2026-11-24 총괄 '1위 장바구니 따라잡기')
// + data-one-tap 클립보드가 막힌 브라우저용 대체 복사(execCommand, 2026-11-27 골프 일정 바로 짜기 독립 확인)
if (count(script, /navigator\.clipboard\.writeText\(/g) !== 5 || !script.includes('querySelectorAll("[data-one-tap]")') || !script.includes("window.golfTrip") || count(script, /document\.execCommand\(/g) !== 3 || count(script, /copyPrepSummary\(/g) !== 1 || !script.includes('document.querySelector(".quick-quote")')) failures.push("클립보드 복사는 상담 준비표 요약과 빠른 견적 카드 두 곳에서만 써야 함");
const home = await readFile(path.join(dist, "index.html"), "utf8");
// 12-27 SITE-FIX-1227-GOLF ㉤(대표님 18:38 '사이트 효과 없음'): 홈 날짜·인원 칸은 맨 위 묶음 견적(#combo) 하나, 일정 짜기 단추는 카톡으로 바로.
if (home.includes('id="home-prep-form"')) failures.push("홈 1분 상담 준비표가 남음(날짜·인원 칸은 #combo 하나)");
if ((home.match(/type="date"/g) || []).length !== 1 || !home.includes('id="combo"')) failures.push("홈 날짜 칸이 하나가 아님");
if (!home.includes('id="plan-go" href="/go/quick-golf?from=plan"')) failures.push("홈 일정 짜기 단추가 카톡으로 바로 가지 않음");
{ const contact = (home.match(/href="(?:https:\/\/pf\.kakao\.com[^"]*|\/go\/[^"]*)"/g) || []).length; if (contact > 4) failures.push(`홈 카톡 연락 링크 ${contact}개(4개 이하여야 함 — 12-27 ㉤ 일정 짜기 단추 1개 더함)`); }
for (const relative of ["css/site.css", "js/site.js"]) {
  const version = createHash("sha256").update(await readFile(path.join(root, "public/assets", relative))).digest("hex").slice(0, 12);
  if (!home.includes(`/assets/${relative}?v=${version}`)) failures.push(`브라우저 캐시 우회용 콘텐츠 버전 누락: ${relative}`);
}

const css = await readFile(path.join(dist, "assets/css/site.css"), "utf8");
for (const breakpoint of ["@media (max-width: 760px)", "@media (max-width: 390px)"]) {
  if (!css.includes(breakpoint)) failures.push(`반응형 기준 누락: ${breakpoint}`);
}

if (contentPages.length !== expectedContentPages) failures.push(`콘텐츠 페이지 수 ${contentPages.length}개 (예상 ${expectedContentPages}개)`);
if (!files.some((file) => file.endsWith("sitemap.xml"))) failures.push("sitemap.xml 누락");
if (!files.some((file) => file.endsWith("robots.txt"))) failures.push("robots.txt 누락");
if (!files.some((file) => file.endsWith("manifest.webmanifest"))) failures.push("manifest.webmanifest 누락");
if (!await exists(path.join(dist, "server", "index.js"))) failures.push("Sites 서버 엔트리 누락");
if (!await exists(path.join(dist, ".openai", "hosting.json"))) failures.push("Sites 호스팅 매니페스트 누락");
if (!await exists(path.join(dist, "client/index.html"))) failures.push("Sites 정적 클라이언트 결과 누락");
for (const icon of ["xinchao-golf-logo-192.webp", "xinchao-golf-logo-512.webp"]) {
  if (!files.some((file) => file.endsWith(icon))) failures.push(`브랜드 아이콘 누락: ${icon}`);
}

const vercel = JSON.parse(await readFile(path.join(root, "vercel.json"), "utf8"));
if (vercel.buildCommand !== "npm run build && (node scripts/indexnow.mjs --build || true)") failures.push("Vercel 빌드 명령 오류(빌드 + IndexNow 운영 제출)");
if (vercel.outputDirectory !== "dist") failures.push("Vercel 결과 폴더 오류");
// 영상별 /go/ 코드(2026-12-04, SNS 업로드 지침 v1 4절): /go/<채널>-<월일><번호>(.html)는 처음 보는 코드도 /go/_video.html로 받는다.
// 숫자로 시작하는 코드만 받으므로 기존 채널 코드 파일(yt-golf 등)과 겹치지 않아야 하고, 이 규칙이 /go/:code보다 앞에 있어야 한다.
{
  const rw = vercel.rewrites ?? [];
  const at = (source) => rw.findIndex((r) => r.source === source);
  const videoGo = "/go/:code((?:yt|tt|ig|th|nc|fb|xhs)-[0-9][a-z0-9-]{0,29})";
  const iHtml = at(videoGo + "\\.html"), iCode = at("/go/:code");
  if (iHtml < 0 || rw[iHtml].destination !== "/go/_video.html") failures.push("영상별 /go/ 코드 rewrites 누락");
  else if (iCode >= 0 && iHtml > iCode) failures.push("영상별 /go/ 코드 rewrites가 /go/:code보다 뒤에 있음");
  // 확장자 없는 영상 코드는 rewrite가 아니라 .html로 넘기는 redirect여야 고정 파일(fb-1205a.html 등)이 먼저 쓰인다.
  if (rw.some((r) => r.source === videoGo)) failures.push("확장자 없는 영상 코드가 rewrite로 공용 쪽에 바로 감(고정 파일 건너뜀)");
  if (!vercel.redirects?.some((r) => r.source === videoGo && r.destination === "/go/:code.html")) failures.push("확장자 없는 영상 코드 → .html redirect 누락");
  if (!await exists(path.join(dist, "go/_video.html"))) failures.push("영상별 /go/ 공용 쪽 없음: go/_video.html");
  const videoRe = /^(?:yt|tt|ig|th|nc|fb|xhs)-[0-9][a-z0-9-]{0,29}$/i;
  // 영상 코드 모양의 고정 파일은 도착지를 일부러 바꾼 사이트행 쪽(s-yt-golf 꼴, 12-05 실험 fb-1205a 등)만 허용한다.
  for (const name of await readdir(path.join(root, "public/go"))) {
    if (!videoRe.test(name.replace(/\.html$/, ""))) continue;
    const fixed = await readFile(path.join(root, "public/go", name), "utf8");
    if (!fixed.includes("location.replace(safe)") || !fixed.includes('data-company-site-tracker="xinchao-golf"')) failures.push(`영상 코드 모양의 고정 /go/ 파일이 사이트행 쪽이 아님: ${name}`);
  }
}
// 가이드 글의 공유 그림은 글의 첫 사진(12-25 총괄). 글에 shareImage를 적으면 그 사진, 사진이 없는 글은 기본 그림. AI 연출 사진은 쓰지 않고, 파일이 실제로 있어야 한다.
for (const guide of JSON.parse(await readFile(path.join(root, "src/content/guides.json"), "utf8"))) {
  const html = await readFile(path.join(dist, "guide", `${guide.slug}.html`), "utf8");
  const share = html.match(/property="og:image" content="([^"]+)"/)?.[1] ?? "";
  const first = guide.shareImage ? `/assets/images/${guide.shareImage}` : guide.body.match(/<img[^>]*?\ssrc="(\/assets\/images\/[^"]+)"/)?.[1];
  const staged = courses.some((course) => course.aiStaged && first === `/assets/images/${course.image}`);
  const expected = site.siteUrl + (first && !staged ? first : "/assets/images/hero-golf-longthanh.webp");
  if (share !== expected || !html.includes(`name="twitter:image" content="${expected}"`)) failures.push(`공유 그림 다름: ${guide.slug} (${share})`);
  if (!(await access(path.join(dist, share.replace(site.siteUrl, ""))).then(() => true, () => false))) failures.push(`공유 그림 파일 없음: ${guide.slug} (${share})`);
}
for (const [slug, item] of Object.entries(retiredGuides)) {
  const rule = vercel.redirects?.find((r) => r.source === `/guide/${slug}.html`);
  if (!rule || rule.destination !== item.to) failures.push(`거둔 안내글 308 없음/다름: ${slug}`);
  if (await access(path.join(dist, "guide", `${slug}.html`)).then(() => true, () => false)) failures.push(`거둔 안내글 쪽이 아직 만들어짐: ${slug}`);
}
if (!Array.isArray(vercel.redirects) || vercel.redirects.length !== expectedRedirects) failures.push(`301 이전 규칙 ${vercel.redirects?.length ?? 0}개 (예상 ${expectedRedirects}개)`);
if (vercel.redirects?.filter((rule) => rule.source === "/zh" && rule.destination === "/zh/price").length !== 1) failures.push("/zh → /zh/price 이동 규칙 누락 또는 중복");
for (const source of ["/go/villa-golf-combo", "/go/villa-golf-combo.html"]) if (!vercel.redirects?.some((rule) => rule.source === source && rule.destination === "https://hochiminhpoolvilla.com/go/villa-golf-combo.html")) failures.push(`${source}: 풀빌라 묶음 견적 이동 규칙 누락`);
if (vercel.redirects?.filter((rule) => rule.source === "/golf/compare-regions" && rule.destination === "/regions" && rule.permanent === true).length !== 1) failures.push("이전 지역 비교 URL의 영구 이전 규칙 누락 또는 중복");
for (const source of ["/blog/vietnam-golf-caddie-tip-checklist.html", "/vietnam-golf-caddie-tip-checklist.html"]) {
  if (vercel.redirects?.filter((rule) => rule.source === source && rule.destination === "/blog/hochiminh-golf-stay-selection-checklist.html" && rule.permanent === true).length !== 1) failures.push(`${source}: 중복 없는 숙소 가이드 영구 이전 규칙 필요`);
}
{
  // 옛 주소 → 새 .com 영구 이동: 맨 앞 2개 규칙, 인증 파일 4개는 제외
  const hostRules = vercel.redirects?.filter((rule) => rule.has?.some((h) => h.type === "host" && h.value === "xinchao-golf.vercel.app")) ?? [];
  if (hostRules.length !== 2 || vercel.redirects.indexOf(hostRules[0]) !== 0 || vercel.redirects.indexOf(hostRules[1]) !== 1) failures.push("옛 주소 이동 규칙 2개가 맨 앞에 있어야 함");
  if (!hostRules.every((rule) => rule.permanent === true && rule.destination.startsWith(`${site.siteUrl}/`))) failures.push("옛 주소 이동 규칙의 도착지·영구 여부 오류");
  for (const file of ["google42ff51d2f339800e.html", "google9dfe2426ca118753.html", "naveracfd10be671c96cdfb93a6b8dadd8e45.html", "d5b83e4cf4084a38b2b71a6f9a62c7de.txt"]) {
    if (!hostRules[1]?.source.includes(file.replace(".", "\\."))) failures.push(`옛 주소 이동에서 인증 파일 제외 누락: ${file}`);
    if (!files.some((item) => item.endsWith(file))) failures.push(`인증 파일 누락: ${file}`);
  }
}
{
  // 닫힌 골프 사이트 3곳의 옛 상세 주소: 실제 있는 페이지로 308(끝 / 붙은 것도 한 번에, 12-10)
  if (vercel.trailingSlash !== undefined) failures.push("trailingSlash 설정이 다시 생김(옛 주소 / 규칙보다 먼저 돌아 두 번 이동)");
  if (vercel.redirects.findIndex((rule) => rule.source === "/:path(.*)/" && rule.destination === "/:path") !== legacyGolfPaths.length + 2) failures.push("끝 / 떼기 규칙이 옛 골프 / 규칙 바로 뒤에 없음");
  if (vercel.redirects.length > 1024) failures.push(`Vercel redirects 한도 초과: ${vercel.redirects.length}개`);
  for (const entry of legacyGolfPaths) {
    const destination = legacyGolfDestination(entry);
    const target = destination.split("#")[0];
    const built = target === "/golf" ? "golf/index.html" : target.slice(1);
    if (!files.some((item) => path.relative(dist, item).split(path.sep).join("/") === built)) failures.push(`옛 골프장 주소 도착 페이지 없음: ${entry.from} → ${destination}`);
    for (const source of [`/golf/${entry.from}`, `/golf/${entry.from}/`]) {
      if (vercel.redirects.filter((rule) => rule.source === source && rule.destination === destination && rule.permanent === true).length !== 1) failures.push(`옛 골프장 주소 이동 규칙 누락 또는 중복: ${source}`);
    }
  }
  if (new Set(legacyGolfPaths.map((entry) => entry.from)).size !== legacyGolfPaths.length) failures.push("옛 골프장 주소 대응표 중복");
}
if (!files.some((item) => item.endsWith(`${path.sep}favicon.ico`) && path.dirname(item) === dist)) failures.push("favicon.ico 누락");
if (!Array.isArray(vercel.headers) || vercel.headers.length < 2) failures.push("배포 보안·캐시 헤더 누락");
if (await exists(path.join(dist, "vercel.json"))) failures.push("배포 설정이 공개 결과물 안에 포함됨");
const notFound = await readFile(path.join(dist, "404.html"), "utf8");
if (!/name="robots" content="noindex,nofollow"/.test(notFound)) failures.push("404 noindex 누락");

const sitemap = await readFile(path.join(dist, "sitemap.xml"), "utf8");
if (count(sitemap, /<loc>/g) !== expectedSitemapUrls) failures.push(`사이트맵 URL ${count(sitemap, /<loc>/g)}개 (예상 ${expectedSitemapUrls}개)`);
if (count(sitemap, /<lastmod>/g) !== expectedSitemapUrls) failures.push(`사이트맵 lastmod ${count(sitemap, /<lastmod>/g)}개 (예상 ${expectedSitemapUrls}개)`);
if (!sitemap.includes(`<loc>${site.siteUrl}/</loc>`)) failures.push("사이트맵 대표 주소 누락");
if (/golf-detail_|villa-detail_|apartment-detail_/.test(sitemap)) failures.push("사이트맵에 이전 주소 포함");

const robots = await readFile(path.join(dist, "robots.txt"), "utf8");
{
  // RSS 피드: 최신 글 60개 이하 + 골프장·지역 쪽 전부, 본문 전체, 모두 사이트맵에 있는 새 주소
  const rss = files.some((file) => file.endsWith("rss.xml")) ? await readFile(path.join(dist, "rss.xml"), "utf8") : "";
  const rssLinks = [...rss.matchAll(/<item>\s*<title>[^<]+<\/title>\s*<link>([^<]+)<\/link>/g)].map((m) => m[1]);
  if (!rss.startsWith('<?xml version="1.0" encoding="UTF-8"?>') || !rss.includes(`<atom:link href="${site.siteUrl}/rss.xml"`)) failures.push("rss.xml 누락 또는 형식 오류");
  const rssPosts = rssLinks.filter((link) => /\/(guide|blog)\//.test(link));
  const rssPages = [...sitemap.matchAll(/<loc>([^<]+\/(?:golf|regions)\/[^<]+\.html)<\/loc>/g)].map((m) => m[1]);
  if (rssPosts.length === 0 || rssPosts.length > 60 || new Set(rssLinks).size !== rssLinks.length) failures.push(`rss.xml 글 수 오류: ${rssPosts.length}`);
  for (const link of rssPages) if (!link.includes("/en/") && !rssLinks.includes(link)) failures.push(`rss.xml에 빠진 쪽: ${link}`);
  const rssBodies = [...rss.matchAll(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/g)].map((m) => m[1]);
  if (rssBodies.length !== rssLinks.length) failures.push(`rss.xml 본문 수 오류: ${rssBodies.length}/${rssLinks.length}`);
  rssBodies.forEach((body, i) => {
    if (body.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").length < 500) failures.push(`rss.xml 본문이 짧음: ${rssLinks[i]}`);
    if (/<(script|button|form)\b|(?:href|src)="(?!https?:|tel:|mailto:)/.test(body)) failures.push(`rss.xml 본문에 화면 부품·반쪽 주소: ${rssLinks[i]}`);
  });
  for (const link of rssLinks) if (!sitemap.includes(`<loc>${link}</loc>`)) failures.push(`rss.xml에 사이트맵 밖 주소: ${link}`);
  if (rss.includes("vercel.app")) failures.push("rss.xml에 옛 주소");
}
if (!robots.includes(`Sitemap: ${site.siteUrl}/sitemap.xml`)) failures.push("robots.txt 사이트맵 주소 오류");

// 주제별 모음(골프장별 가격·예약 방법·일정 짜기): 사이트맵·llms.txt·가이드 위치 표시에 연결되고, 금액을 적지 않는다.
const llms = await readFile(path.join(dist, "llms.txt"), "utf8");
const PRICE = /\d{1,3}(?:,\d{3})+(?!\d|야드)|\d+\s*(?:VND|동|원|달러|USD)(?![가-힣])|\d+만\s*원/;
// 모음 페이지에 새로 쓴 문구(제목·설명·안내·질문)에는 금액을 넣지 않는다. 기존 글 제목은 각 글의 출처를 따른다.
for (const hub of topicHubs) {
  const hit = JSON.stringify([hub.title, hub.description, hub.lead, hub.notice, hub.stepsTitle, hub.courseTitle, hub.faq]).match(PRICE);
  if (hit) failures.push(`${hub.path}: 주제 모음 문구에 금액 표기(${hit[0]})`);
}
for (const [hubPath, label] of [["/golf-price", "골프장별 가격"], ["/golf-booking", "예약 방법"], ["/golf-itinerary", "일정 짜기"]]) {
  const hubFile = path.join(dist, hubPath.slice(1), "index.html");
  if (!await exists(hubFile)) { failures.push(`${hubPath}: 주제 모음 페이지 없음`); continue; }
  const hubHtml = await readFile(hubFile, "utf8");
  if (!sitemap.includes(`<loc>${site.siteUrl}${hubPath}</loc>`)) failures.push(`${hubPath}: 사이트맵 누락`);
  if (!llms.includes(`(${site.siteUrl}${hubPath})`)) failures.push(`${hubPath}: llms.txt 누락`);
  if (!/"@type":"FAQPage"/.test(hubHtml) || !/"@type":"ItemList"/.test(hubHtml) || !/"@type":"BreadcrumbList"/.test(hubHtml)) failures.push(`${hubPath}: 구조화 데이터 누락`);
  const guideLinks = count(hubHtml, /href="\/guide\/[^"]+\.html"/g);
  if (guideLinks < 10) failures.push(`${hubPath}: 가이드 글 링크 ${guideLinks}개`);
  const sample = hubHtml.match(/<h2>[^<]* 글 전체[\s\S]*?href="(\/guide\/[^"]+\.html)"/)?.[1];
  const sampleHtml = sample ? await readFile(path.join(dist, sample.slice(1)), "utf8") : "";
  if (!sampleHtml.includes(`<a href="${hubPath}">${label}</a>`)) failures.push(`${hubPath}: 가이드 글 위치 표시에 주제 모음 링크 없음 (${sample})`);
}

// 요금 구성·결제·변경/취소 안내(2026-11-20 손님 점검 #2·#3): 넣을 곳에 견적기 문장이 한 번씩, 금액 숫자는 없음(예약대행 수수료도 견적서 표시로만 안내, 총괄 11-20).
{
  const visibleText = (html) => html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<head>[\s\S]*?<\/head>/i, "");
  const pages = {
    "index.html": ["greenFee", "prepaid", "onsite", "split", "change", "howTo", "reply"],
    "about.html": ["greenFee", "prepaid", "onsite", "split", "change", "howTo", "reply"],
    "golf-price/index.html": ["greenFee", "prepaid", "onsite", "split", "change"],
    ...Object.fromEntries(courses.map((course) => [`golf/${course.slug}.html`, ["greenFee", "prepaid", "onsite", "split", "change"]])),
  };
  for (const [relative, keys] of Object.entries(pages)) {
    const text = visibleText(await readFile(path.join(dist, relative), "utf8"));
    for (const key of keys) {
      const sentence = key === "greenFee" ? pricing.greenFee.replace("그린피는 ", "") : pricing[key];
      const found = text.split(sentence).length - 1;
      if (found !== 1) failures.push(`${relative}: 요금 안내 문장(${key}) ${found}번 (1번이어야 함)`);
    }
    if (!text.includes(pricing.fee)) failures.push(`${relative}: 예약대행 수수료 안내 누락`);
  }
  for (const file of htmlFiles) {
    const relative = path.relative(dist, file).split(path.sep).join("/");
    const usd = (await readFile(file, "utf8")).match(/USD\s*\d[\d.,]*|\d[\d.,]*\s*(?:USD|달러)/g) || [];
    if (usd.length) failures.push(`${relative}: 달러 금액(${usd.join(", ")}) — 사이트에는 금액 숫자를 넣지 않음`);
  }
}

// 홈 자주 묻는 질문: 보이는 문답 = FAQPage JSON-LD(구글 규칙), 5~12문항(12-27 SITE-FINAL 최종 글 12문답), 금액·답변 시간 숫자 없음, 다른 페이지 FAQ와 같은 질문 없음.
{
  const decode = (value) => value.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  const section = home.match(/<section\b[^>]*\bid="faq"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? "";
  const visible = [...section.matchAll(/<dt>([\s\S]*?)<\/dt><dd>([\s\S]*?)<\/dd>/g)].map((match) => [decode(match[1]), decode(match[2])]);
  const faqBlocks = [];
  for (const block of home.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    let data;
    try { data = JSON.parse(block[1]); } catch (error) { failures.push(`홈 JSON-LD 파싱 실패: ${error.message}`); continue; }
    if (data["@type"] === "FAQPage") faqBlocks.push(data);
  }
  if (faqBlocks.length !== 1) failures.push(`홈 FAQPage 구조화 데이터 ${faqBlocks.length}개 (1개여야 함)`);
  const structured = (faqBlocks[0]?.mainEntity ?? []).map((item) => [item?.["@type"] === "Question" ? item.name : null, item?.acceptedAnswer?.["@type"] === "Answer" ? item.acceptedAnswer.text : null]);
  if (visible.length < 5 || visible.length > 12) failures.push(`홈 FAQ ${visible.length}문항 (5~12문항이어야 함)`);
  if (JSON.stringify(visible) !== JSON.stringify(structured)) failures.push("홈 FAQ 보이는 문답과 FAQPage JSON-LD 불일치");
  for (const [question, answer] of visible) {
    const hit = `${question} ${answer}`.match(PRICE);
    if (hit) failures.push(`홈 FAQ 금액 표기(${hit[0]}): ${question}`);
    if (/\d+\s*(?:분|시간|일)\s*(?:안|내|이내)/.test(answer) && /답변|회신|연락/.test(answer)) failures.push(`홈 FAQ 답변 시간 숫자 약속: ${question}`);
    if (/<[a-z]/i.test(answer)) failures.push(`홈 FAQ 답변에 HTML 태그: ${question}`);
  }
  // Organization sameAs: 공식 채널 6개만(페이스북·틱톡 제외), 카카오 채널은 contactPoint 유지.
  const organizations = [...home.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].map((block) => { try { return JSON.parse(block[1]); } catch { return null; } }).filter((data) => data?.["@type"] === "Organization");
  const sameAs = organizations[0]?.sameAs ?? [];
  const expectedSameAs = ["https://www.youtube.com/channel/UCATu1VDcTf8FqNkbvlkRgyA", "https://www.instagram.com/xin.chaohcm/", "https://www.threads.com/@xin.chaohcm", "https://cafe.naver.com/prpr12", "https://blog.naver.com/jjacmn", "https://blog.naver.com/akkacmn"];
  if (JSON.stringify(sameAs) !== JSON.stringify(expectedSameAs)) failures.push(`홈 Organization sameAs 오류: ${JSON.stringify(sameAs)}`);
  if (sameAs.some((url) => /facebook|tiktok/i.test(url))) failures.push("홈 Organization sameAs에 페이스북·틱톡 포함");
  if (organizations[0]?.contactPoint?.url !== site.kakaoUrl) failures.push("홈 Organization 카카오 채널 contactPoint 누락");
  const homeQuestions = new Set(visible.map(([question]) => question));
  for (const file of htmlFiles) {
    const relative = path.relative(dist, file).split(path.sep).join("/");
    if (relative === "index.html") continue;
    const html = await readFile(file, "utf8");
    if (!html.includes('"FAQPage"')) continue;
    for (const block of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
      let data; try { data = JSON.parse(block[1]); } catch { continue; }
      if (data["@type"] !== "FAQPage") continue;
      for (const item of data.mainEntity ?? []) if (homeQuestions.has(item.name)) failures.push(`${relative}: 홈 FAQ와 같은 질문 (${item.name})`);
    }
  }
}

// 숙소 상세 19쪽(빌라 15·아파트 4)과 옛 주소: 호치민풀빌라 최종 주소(.html)로 바로 308, 골프 결과물에는 상세·옛 이동 파일·내부 링크가 없다(2026-11-20).
// 목적지가 운영에서 리다이렉트 없이 200인지는 네트워크가 필요해 따로 확인한다: npm run check:lodging (src/check-lodging-targets.mjs)
{
  const lodging = [...apartments.map((item) => ["apartment", item]), ...villas.map((item) => ["villa", item])];
  if (lodging.length !== 19) failures.push(`숙소 상세 수 ${lodging.length}개 (19개여야 함)`);
  for (const [type, item] of lodging) {
    if (!/^https:\/\/hochiminhpoolvilla\.com\/(?:villa|apartment)\/[a-z0-9-]+\.html$/.test(item.moved || "")) failures.push(`${item.slug}: 풀빌라 이동 주소가 .html 최종 주소가 아님 (${item.moved})`);
    for (const source of [`/services/${type}/${item.slug}.html`, `/${item.legacy}`]) {
      const rules = vercel.redirects.filter((rule) => rule.source === source);
      if (rules.length !== 1 || rules[0].destination !== item.moved || rules[0].permanent !== true) failures.push(`숙소 이동 규칙 누락·중복·오류: ${source}`);
    }
    for (const built of [`services/${type}/${item.slug}.html`, item.legacy]) {
      if (await exists(path.join(dist, built)) || await exists(path.join(dist, "client", built))) failures.push(`숙소 상세가 결과물에 남음: ${built}`);
    }
  }
  if (await exists(path.join(dist, "services/villa")) || await exists(path.join(dist, "services/apartment"))) failures.push("숙소 상세 폴더가 결과물에 남음");
  for (const rule of vercel.redirects) {
    if (/^\/services\/(?:villa|apartment)\//.test(rule.source) && !rule.destination.startsWith("https://hochiminhpoolvilla.com/")) failures.push(`숙소 상세 목적지가 풀빌라 사이트가 아님: ${rule.source}`);
    if (/\/services\/(?:villa|apartment)\//.test(rule.destination)) failures.push(`없앤 숙소 상세로 보내는 규칙: ${rule.source} → ${rule.destination}`);
    if (rule.destination.startsWith("https://hochiminhpoolvilla.com/") && !/\.html$/.test(rule.destination)) failures.push(`풀빌라 목적지가 .html 최종 주소가 아님: ${rule.destination}`);
  }
  if (vercel.redirects.length >= 1024) failures.push(`Vercel redirects 1024개 이상: ${vercel.redirects.length}개`);
  for (const file of files.filter((item) => /\.(?:html|xml|txt|webmanifest|js)$/.test(item))) {
    const text = await readFile(file, "utf8");
    if (/\/services\/(?:villa|apartment)\//.test(text)) failures.push(`${path.relative(dist, file)}: 없앤 숙소 상세 주소(/services/villa/·/services/apartment/) 잔존`);
  }
  // 숙소 목록 2쪽·서비스 허브: 자매 사이트 목록(.html 최종 주소)으로 새 탭 연결 + 카카오톡 상담 유지, 금액 숫자 없음
  const villaList = "https://hochiminhpoolvilla.com/villa/villa.html";
  const apartmentList = "https://hochiminhpoolvilla.com/apartment/apartment.html";
  for (const [relative, lists] of [["services/villas.html", [villaList]], ["services/apartments.html", [apartmentList]], ["services/index.html", [villaList, apartmentList]], ["index.html", [villaList, apartmentList]]]) {
    const html = await readFile(path.join(dist, relative), "utf8");
    for (const url of lists) if (!html.includes(`href="${url}" target="_blank" rel="noopener"`)) failures.push(`${relative}: 풀빌라 목록 새 탭 연결 누락 (${url})`);
    if (/href="https:\/\/hochiminhpoolvilla\.com\/(?:villa|apartment)\/?"/.test(html)) failures.push(`${relative}: 풀빌라 폴더 주소 링크(최종 주소가 아니라 리다이렉트를 거침)`);
    if (!html.includes("자매 사이트 호치민풀빌라")) failures.push(`${relative}: 자매 사이트 안내 문구 누락`);
    if (/class="property-card"/.test(html)) failures.push(`${relative}: 숙소 카드 잔존`);
    const main = html.match(/<main\b[\s\S]*?<\/main>/)?.[0] ?? "";
    if (!main.includes(`href="${site.kakaoUrl}"`)) failures.push(`${relative}: 본문 카카오톡 상담 버튼 누락`);
    const hit = main.replace(/<span class="card-rating"[^>]*>[\s\S]*?<\/small><\/span>/g, " ").replace(/<[^>]+>/g, " ").match(PRICE);
    if (hit) failures.push(`${relative}: 금액 표기(${hit[0]})`);
  }
}

// 키워드 지도(07) "글 안 섹션" 보강(2026-11-20): 지역 게시판 5곳(붕따우 신설)과 골프장 10곳.
// 섹션이 있고, 그 지역 골프장 카드가 다 있고, 새 문구에 금액 숫자·후기 섹션이 없고, 요금 문장은 한 번씩만.
{
  const visibleText = (html) => html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<head>[\s\S]*?<\/head>/i, "");
  // 해발·거리(1,200m·약 105km)는 금액이 아니므로 금액 검사 전에 뺀다.
  const plain = (html) => html.replace(/<span class="card-rating"[^>]*>[\s\S]*?<\/small><\/span>/g, " ").replace(/<[^>]+>/g, " ").replace(/\d[\d,.]*\s*k?m(?![a-z])/gi, " ");
  const once = (text, sentence, label) => { const found = text.split(sentence).length - 1; if (found !== 1) failures.push(`${label}: 요금 문장 ${found}번 (1번이어야 함) — ${sentence.slice(0, 20)}`); };
  const boardOf = (course) => course.board || golfAreas.find((area) => area.key === course.area).board;
  if (!await exists(path.join(dist, "regions/vungtau.html"))) failures.push("붕따우 지역 쪽 없음: regions/vungtau.html");
  if (!sitemap.includes(`<loc>${site.siteUrl}/regions/vungtau.html</loc>`)) failures.push("붕따우 지역 쪽 사이트맵 누락");
  if (!llms.includes(`(${site.siteUrl}/regions/vungtau.html)`)) failures.push("붕따우 지역 쪽 llms.txt 누락");
  for (const slug of ["vung-tau-paradise-golf", "the-bluffs-grand-ho-tram", "sonadezi-chau-duc-golf"]) {
    if (boardOf(courses.find((course) => course.slug === slug)) !== "vungtau") failures.push(`${slug}: 붕따우 게시판으로 분류되지 않음`);
  }
  const regionsIndex = await readFile(path.join(dist, "regions/index.html"), "utf8");
  if (!regionsIndex.includes('href="/regions/vungtau.html"')) failures.push("지역 목록에 붕따우 링크 누락");
  // 하노이·푸꾸옥은 2026-11-20 보류 해제로 섹션을 켰다(7곳 모두).
  for (const key of ["hochiminh", "vungtau", "nhatrang", "danang", "dalat", "hanoi", "phuquoc"]) {
    const relative = `regions/${key}.html`;
    const html = await readFile(path.join(dist, relative), "utf8");
    const text = visibleText(html);
    for (const other of ["hochiminh", "vungtau", "nhatrang", "danang", "dalat", "hanoi", "phuquoc"]) if (other !== key && !html.includes(`href="/regions/${other}.html"`)) failures.push(`${relative}: 지역 메뉴에 ${other} 링크 누락`);
    for (const id of ["region-courses", "region-airport", "region-price", "region-booking"]) if (!html.includes(`id="${id}"`)) failures.push(`${relative}: 섹션 누락 (${id})`);
    const sections = plain(html.match(/<section class="guide-group" id="region-courses">[\s\S]*?<section class="guide-group"><h2>/)?.[0] ?? "");
    if (!sections) failures.push(`${relative}: 지역 섹션 묶음을 찾지 못함`);
    const hit = sections.match(PRICE);
    if (hit) failures.push(`${relative}: 지역 섹션에 금액 표기(${hit[0]})`);
    if (/<h[23][^>]*>[^<]*후기/.test(html)) failures.push(`${relative}: 후기 섹션(실제 후기 없음)`);
    for (const course of courses.filter((item) => boardOf(item) === key)) if (!/<article class="course-card"[ >]/.test(html) || !html.includes(`href="/golf/${course.slug}.html" aria-label=`)) failures.push(`${relative}: 골프장 카드 누락 (${course.slug})`);
    for (const sentence of [pricing.greenFee, pricing.fee, pricing.split, pricing.howTo, pricing.reply]) once(text, sentence, relative);
  }
  for (const key of ["hanoi"]) {
    const html = await readFile(path.join(dist, `regions/${key}.html`), "utf8");
    if (!/<title>[^<]* 골프 — 골프장 \d+곳 (가격·예약·이동시간|예약·이동시간·요금 구성) \|/.test(html)) failures.push(`regions/${key}.html: 보류 해제 뒤 제목이 섹션 제목이 아님`);
  }
  // 붕따우 글을 붕따우 게시판에 모아도 호치민 게시판에서는 빠지지 않는다.
  const hcmBoard = await readFile(path.join(dist, "regions/hochiminh.html"), "utf8");
  const hcmStay = hcmBoard.match(/id="region-stay"[\s\S]*?<\/section>/)?.[0] || "";
  if (!/탄손넛 골프코스<\/a><\/th><td[^>]*><strong>1군 시내 약 8km/.test(hcmStay) || /레만[^<]*<\/a>|웨스트레이크[^<]*<\/a>/.test(hcmStay)) failures.push("regions/hochiminh.html: 골프장별 가까운 숙소 동네 표가 없거나 위치가 확실하지 않은 골프장 거리를 적음");
  const vtBoard = await readFile(path.join(dist, "regions/vungtau.html"), "utf8");
  for (const href of ["/blog/the-bluffs-grand-ho-tram-golf-booking-guide.html"]) {
    if (!hcmBoard.includes(`href="${href}"`)) failures.push(`호치민 게시판에서 글이 빠짐: ${href}`);
    if (!vtBoard.includes(`href="${href}"`)) failures.push(`붕따우 게시판에 글 누락: ${href}`);
  }
  for (const slug of ["vinpearl-golf-nha-trang", "montgomerie-links-vietnam", "long-thanh-golf-club", "ba-na-hills-golf-club", "sam-tuyen-lam-golf", "song-be-golf-resort", "tan-son-nhat-golf-course", "thu-duc-country-club", "twin-doves-golf-club", "leman-golf-club", "dalat-at-1200", "dalat-palace-golf-club", "sonadezi-chau-duc-golf", "vung-tau-paradise-golf", "vinpearl-golf-phu-quoc", "the-bluffs-grand-ho-tram"]) {
    const relative = `golf/${slug}.html`;
    const html = await readFile(path.join(dist, relative), "utf8");
    const section = html.match(/<section class="course-guide course-keyword"[\s\S]*?<\/section>/)?.[0] ?? "";
    if (!section) { failures.push(`${relative}: 가격·예약·코스 섹션 누락`); continue; }
    for (const heading of ["가격 안내", "예약 방법", "코스·위치"]) if (!new RegExp(`<h3>[^<]*${heading}</h3>`).test(section)) failures.push(`${relative}: 섹션 제목 누락 (${heading})`);
    const hit = plain(section).match(PRICE);
    if (hit) failures.push(`${relative}: 가격·예약 섹션에 금액 표기(${hit[0]})`);
    if (/<h[23][^>]*>[^<]*후기/.test(html)) failures.push(`${relative}: 후기 섹션(실제 후기 없음)`);
    once(visibleText(html), pricing.howTo, relative);
    // 홀 수는 원문 그대로(예: 레만 "36홀 전체 규모 · 단계별 운영 확인")를 써서 운영 규모를 단정하지 않는다.
    const course = courses.find((item) => item.slug === slug);
    const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
    if (!description.includes(course.holes)) failures.push(`${relative}: description에 홀 수 원문(${course.holes}) 없음`);
    if (!section.includes(`<li>규모: ${course.holes}</li>`)) failures.push(`${relative}: 코스·위치에 홀 수 원문 없음`);
  }
}

// 골프 + 숙소 + 차량 묶음 견적(2026-11-20 차별화 ③): 호치민권 골프장 상세마다 블록 1개, 다른 지역에는 없음.
// 숙소는 호치민풀빌라 목록(새 탭), 이동은 그 골프장 공항 이동시간, 버튼은 /go/golf-combo. 금액 숫자 없음.
{
  const comboPath = "/go/golf-combo";
  const villaList = "https://hochiminhpoolvilla.com/villa/villa.html";
  const apartmentList = "https://hochiminhpoolvilla.com/apartment/apartment.html";
  const plain = (html) => html.replace(/<span class="card-rating"[^>]*>[\s\S]*?<\/small><\/span>/g, " ").replace(/<[^>]+>/g, " ").replace(/\d[\d,.]*\s*k?m(?![a-z])/gi, " ");
  const targets = courses.filter((course) => course.area === "hcm");
  if (targets.length < 13 || targets.length > 16) failures.push(`묶음 견적 대상 골프장 ${targets.length}곳 (13~16곳 예상)`);
  for (const course of courses) {
    const relative = `golf/${course.slug}.html`;
    const html = await readFile(path.join(dist, relative), "utf8");
    const blocks = html.match(/<section class="section shell stay-combo"[\s\S]*?<\/section>/g) || [];
    if (course.area !== "hcm") {
      if (blocks.length || html.includes(`href="${comboPath}"`)) failures.push(`${relative}: 호치민권이 아닌데 묶음 견적 블록 있음`);
      continue;
    }
    if (blocks.length !== 1) { failures.push(`${relative}: 묶음 견적 블록 ${blocks.length}개 (1개여야 함)`); continue; }
    const block = blocks[0];
    for (const url of [villaList, apartmentList]) if (!block.includes(`href="${url}" target="_blank" rel="noopener"`)) failures.push(`${relative}: 묶음 견적 숙소 목록 새 탭 연결 누락 (${url})`);
    if (!block.includes("4룸~27룸")) failures.push(`${relative}: 묶음 견적 룸 수 범위 누락`);
    if (!block.includes(`차량 약 ${course.drive}`)) failures.push(`${relative}: 묶음 견적 공항 이동시간(${course.drive}) 누락`);
    if (count(block, new RegExp(`href="${comboPath}"`, "g")) !== 0) failures.push(`${relative}: 묶음 블록 카톡 단추는 12-06부터 없음(예약 순서 끝 1개만)`);
    const hit = plain(block).match(PRICE);
    if (hit) failures.push(`${relative}: 묶음 견적 블록에 금액 표기(${hit[0]})`);
    if (/\d+\s*(?:분|시간|일)\s*(?:안|내|이내)/.test(plain(block).replace(/차량 약[^.]*\./, ""))) failures.push(`${relative}: 묶음 견적 블록에 답변 시간 숫자 약속`);
    if (/후기/.test(block)) failures.push(`${relative}: 묶음 견적 블록에 후기 문구`);
    if (html.split(pricing.reply).length - 1 !== 1) failures.push(`${relative}: 답변 안내 문장 1번이어야 함`);
  }
  const goFile = path.join(dist, "go/golf-combo.html");
  if (!await exists(goFile)) failures.push("/go/golf-combo 페이지 없음");
  else {
    const go = await readFile(goFile, "utf8");
    if (!go.includes('<meta name="robots" content="noindex,nofollow">')) failures.push("/go/golf-combo noindex 누락");
    if (!go.includes('href="https://pf.kakao.com/_xdBALn/chat"') || go.includes("_FXwxkG")) failures.push("/go/golf-combo 골프 카카오 채널(_xdBALn) 아님");
    if (!go.includes('data-company-site-tracker="xinchao-golf"')) failures.push("/go/golf-combo 관제판 tracker 누락");
    const hit = go.replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").match(PRICE);
    if (hit) failures.push(`/go/golf-combo 금액 표기(${hit[0]})`);
  }
  if (/\/go\//.test(sitemap)) failures.push("사이트맵에 /go/ 주소 포함");
  // 영어 골프장 5쪽(12-24 ADS24-1224 7번): 공개(EN.live) 전에는 noindex·문의 길 미정 표시·사이트맵과 한국어 쪽에서 링크 0. 금액·금지어·한글 없음.
  for (const slug of enGolfSlugs) {
    const en = await readFile(path.join(dist, "en/golf", `${slug}.html`), "utf8");
    const enBody = en.replace(/<(script|style)[\s\S]*?<\/\1>/g, " ").replace('<span class="ask-pending" lang="ko">영어 문의 길 미정</span>', " ").replaceAll('<span class="ask-pending" lang="ko">영어 문의 길 미정</span>', " ");
    if (count(en, /<h1>/g) !== 1) failures.push(`/en/golf/${slug} H1 개수`);
    if (/[가-힣]/.test(enBody)) failures.push(`/en/golf/${slug} 한글 남음: ${enBody.match(/[가-힣][^<]{0,20}/)[0]}`);
    if (/[$₫₩]|\b(?:USD|VND|KRW)\b/.test(enBody)) failures.push(`/en/golf/${slug} 금액 표시`);
    if (/packages?\b|travel agen|\btours?\b/i.test(enBody)) failures.push(`/en/golf/${slug} 금지어`);
    for (const m of en.matchAll(/(?:src|href)="(\/[^"?#]+)/g)) { try { await access(path.join(dist, m[1])); } catch { failures.push(`/en/golf/${slug} 없는 파일 ${m[1]}`); } }
    if (en.includes('content="noindex,nofollow"') === EN.live) failures.push(`/en/golf/${slug} noindex 상태가 EN.live와 다름`);
    if (!EN.live && (count(en, /영어 문의 길 미정/g) !== 2 || en.includes("hreflang"))) failures.push(`/en/golf/${slug} 공개 전 표시`);
  }
  if (sitemap.includes("/en/") !== EN.live) failures.push("사이트맵 /en/ 주소가 EN.live와 다름");
  if (!EN.live) for (const file of contentPages) if (/href="(?:https:\/\/xinchaogolf\.com)?\/en\//.test(await readFile(path.join(dist, file), "utf8"))) failures.push(`공개 전인데 /en/ 링크 있음: ${file}`);
  // /zh/price(11-21 【중국】 부킹 요청·총괄 승인): noindex, 관제판 tracker, 위챗 ID 복사, 10곳, 사이트맵·llms 제외, 카톡·전화 없음, 금지어(最·第一) 없음.
  {
    const zh = await readFile(path.join(dist, "zh/price.html"), "utf8");
    if (!zh.includes('<meta name="robots" content="noindex,nofollow">')) failures.push("/zh/price noindex 누락");
    if (!zh.includes('tracker.js?site=xinchao-golf')) failures.push("/zh/price 관제판 tracker 누락");
    if (!zh.includes('data-copy="kkacmnvn"')) failures.push("/zh/price 위챗 ID 복사 단추 누락");
    // 11-24: 달마다 표 하나(11월·12월 두 표, 베트남 12-01 00:00에 자동 전환) → 표마다 10곳.
    const zhLists = [...zh.matchAll(/<ul class="list" data-month="(\d+)"[\s\S]*?<\/ul>/g)];
    if (!zhLists.length) failures.push("/zh/price 가격표 없음");
    for (const [block, month] of zhLists) if (count(block, /<li class="row">/g) !== 10) failures.push(`/zh/price ${month}월 표 골프장 ${count(block, /<li class="row">/g)}곳 (예상 10곳)`);
    if (/kakao|tel:/i.test(zh) || /最|第一/.test(zh)) failures.push("/zh/price 카톡·전화·금지어 포함");
    if (sitemap.includes("/zh/")) failures.push("사이트맵에 /zh/ 주소 포함");
  }
  // 빠른 견적 카드(11-21): 골프장 상세 전부, 골프장 이름·slug·공항 최대 이동시간, 기존 카톡 단추 유지, /go/quick-golf noindex·tracker
  {
    for (const course of courses) {
      const html = await readFile(path.join(dist, `golf/${course.slug}.html`), "utf8");
      const card = html.match(/<section class="quick-quote[\s\S]*?<\/section>/)?.[0] || "";
      if (!card.includes(`data-slug="${course.slug}"`) || !/data-drive-max="[1-9]\d*"/.test(card)) failures.push(`golf/${course.slug}.html: 빠른 견적 카드 누락·자료 없음`);
      // 12-06 대표님 '카톡 3개': 상세 연락 링크는 머리말·예약 순서 끝·하단 바 3개까지
      const contact = (html.match(/href="(?:https:\/\/pf\.kakao\.com[^"]*|\/go\/[^"]*)"/g) || []).length;
      if (contact < 1 || contact > 3) failures.push(`golf/${course.slug}.html: 카톡 연락 링크 ${contact}개(1~3개여야 함)`);
    }
    const qg = await readFile(path.join(dist, "go/quick-golf.html"), "utf8");
    if (!qg.includes('<meta name="robots" content="noindex,nofollow">') || !qg.includes('data-company-site-tracker="xinchao-golf"') || !qg.includes("pf.kakao.com/_xdBALn/chat")) failures.push("/go/quick-golf noindex·tracker·골프 카톡 누락");
  }
  if (/\/go\//.test(llms)) failures.push("llms.txt에 /go/ 주소 포함");
}

// 새 골프장 상세(2026-11-20 1일차 5곳): 상세 쪽·목록·지역 쪽·sitemap·llms.txt 반영, 금액 0, 출처 상자, 카톡 버튼, 사진 대신 안내 카드.
{
  const { courseGuides } = await import("./course-guides.mjs");
  const added = ["legend-valley-country-club", "stone-valley-golf-resort", "trang-an-golf-resort", "amber-hills-golf-resort", "golden-sands-golf-resort", "silk-path-dong-trieu-golf", "stone-highland-golf-resort", "van-lang-empire-golf-club", "corn-hill-golf-resort", "royal-golf-club-ninh-binh", "flc-samson-golf-links", "royal-island-golf-villas", "flc-quy-nhon-golf-links", "flc-quang-tri-golf-links", "muong-thanh-dien-lam-golf", "muong-thanh-xuan-thanh-golf"];
  const plain = (html) => html.replace(/<span class="card-rating"[^>]*>[\s\S]*?<\/small><\/span>/g, " ").replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\d[\d,.]*\s*k?m(?![a-z])/gi, " ");
  const golfIndex = await readFile(path.join(dist, "golf/index.html"), "utf8");
  const boardOf = (course) => course.board || golfAreas.find((area) => area.key === course.area).board;
  for (const slug of added) {
    const course = courses.find((item) => item.slug === slug);
    const relative = `golf/${slug}.html`;
    if (!course) { failures.push(`새 골프장 데이터 없음: ${slug}`); continue; }
    if (!await exists(path.join(dist, relative))) { failures.push(`새 골프장 상세 없음: ${relative}`); continue; }
    const html = await readFile(path.join(dist, relative), "utf8");
    const guide = courseGuides[slug];
    if (!guide?.sources?.length) failures.push(`${relative}: 출처(sources) 없음`);
    else for (const [, url] of guide.sources) if (url && !html.includes(`href="${url}"`)) failures.push(`${relative}: 출처 링크 누락 (${url})`);
    if (!html.includes('<aside class="course-sources"') || !html.includes(guide?.sourceNote || "출처 문구 없음")) failures.push(`${relative}: 출처 상자·안내 문구 누락`);
    if (!html.includes('<details class="pay-guide-compact">')) failures.push(`${relative}: 요금 구성 접이식 안내 누락`);
    if (!html.includes('<ul class="detail-steps">')) failures.push(`${relative}: 예약 단계 누락`);
    if (!html.includes(`href="${site.kakaoUrl}"`)) failures.push(`${relative}: 카카오톡 버튼 누락`);
    // 실제 사진이 없는 곳: 안내 카드, 또는 AI 연출 대표 사진(aiStaged, 11-21 총괄 지시) — 그때는 "AI 연출 이미지" 표시·alt "골프 연출 이미지", 갤러리·구조화 데이터 사진 없음.
    // 회사 영상 캡처처럼 사용 권리를 확인한 실제 사진은 photoSource에 출처를 적고 쓴다(11-21).
    if (course.gallery?.length && !course.photoSource) failures.push(`${relative}: 저작권 확인 전 사진 사용`);
    if (course.image && !course.aiStaged && !course.photoSource) failures.push(`${relative}: 저작권 확인 전 사진 사용`);
    if (course.photoSource) {
      if (/^courses\/ai-/.test(course.image) || html.includes('<span class="ai-badge">AI 연출 이미지</span>')) failures.push(`${relative}: 실제 사진인데 AI 연출 표시`);
      if (!html.includes(`alt="${course.name.replaceAll("&", "&amp;")}${/골프장$/.test(course.name) ? "" : " 골프장"} 전경"`)) failures.push(`${relative}: 실제 사진 alt 누락`);
      if (html.includes("골프장 골프장")) failures.push(`${relative}: alt에 골프장 중복`);
    } else if (course.aiStaged) {
      if (!/^courses\/ai-[a-z0-9-]+\.webp$/.test(course.image)) failures.push(`${relative}: AI 연출 사진 파일명 규칙(courses/ai-*.webp) 아님`);
      if (html.includes('class="ai-badge"') || !html.includes('alt="골프 연출 이미지"') || html.includes(`alt="${course.name} 골프장 전경"`)) failures.push(`${relative}: AI 연출 표시·alt 누락`);
      if (html.includes(`"image":"${site.siteUrl}/assets/images/${course.image}"`) || html.includes(`og:image" content="${site.siteUrl}/assets/images/${course.image}`)) failures.push(`${relative}: AI 연출 사진이 구조화 데이터·공유 이미지에 들어감`);
    } else if (!html.includes('class="course-plate course-plate-detail"')) failures.push(`${relative}: 사진 대신 안내 카드 누락`);
    const hit = plain(html.replace(/<p class="g-rating">[\s\S]*?<\/p>/, "")).match(PRICE);
    if (hit) failures.push(`${relative}: 금액 표기(${hit[0]})`);
    if (course.area !== "hcm" && !course.points.includes("숙소·차량 함께 상담")) failures.push(`${relative}: 호치민권 밖 숙소 상담 문구 누락`);
    if (!sitemap.includes(`<loc>${site.siteUrl}/golf/${slug}.html</loc>`)) failures.push(`${relative}: 사이트맵 누락`);
    if (!llms.includes(`(${site.siteUrl}/golf/${slug}.html)`)) failures.push(`${relative}: llms.txt 누락`);
    if (!golfIndex.includes(`href="/golf/${slug}.html"`)) failures.push(`${relative}: 골프장 목록(/golf) 누락`);
    // 지역 게시판이 없는 구역(판티엣·중부)은 골프장 목록의 구역 칸만 확인한다.
    if (boardOf(course)) {
      const board = await readFile(path.join(dist, `regions/${boardOf(course)}.html`), "utf8");
      if (!board.includes(`href="/golf/${slug}.html"`)) failures.push(`${relative}: 지역 쪽(${boardOf(course)}) 카드 누락`);
    } else if (!golfIndex.includes(`id="area-${course.area}"`)) failures.push(`${relative}: 골프장 목록 구역(${course.area}) 없음`);
  }
  const home = await readFile(path.join(dist, "index.html"), "utf8");
  if (!home.includes(`${courses.length}곳`)) failures.push(`홈에 골프장 수(${courses.length}곳) 없음`);
  // 옛 사이트에서 지역 목록으로 보내던 5곳은 새 상세로 다시 연결한다.
  for (const [from, to] of [["bacgiang/bacgiang-amber-hill-golf-and-resort", "amber-hills-golf-resort"], ["hanam/hanam-legend-valley-country-club", "legend-valley-country-club"], ["hanam/hanam-stone-valley-golf-and-resort", "stone-valley-golf-resort"], ["ninhbinh/ninhbinh-trang-an-golf-and-resort", "trang-an-golf-resort"], ["hue/hue-golden-sands-golf-resort", "golden-sands-golf-resort"], ["phutho/phutho-stone-highland-golf-and-resort", "stone-highland-golf-resort"], ["phutho/phutho-van-lang-empire-golf-club", "van-lang-empire-golf-club"], ["quangninh/quangninh-silk-path-dong-trieu-golf-and-country-club", "silk-path-dong-trieu-golf"], ["bacgiang/bacgiang-corn-hill-luc-nam-bac-giang", "corn-hill-golf-resort"], ["binhduong/binhduong-royal-island-golf-and-villas", "royal-island-golf-villas"], ["ninhbinh/ninhbinh-royal-golf-course", "royal-golf-club-ninh-binh"], ["thanhhoa/thanhhoa-flc-golf-links-sam-son", "flc-samson-golf-links"], ["quynhon/quynhon-flc-golf-links-quy-nhon", "flc-quy-nhon-golf-links"], ["quangtri/quangtri-flc-golf-links-quang-tri", "flc-quang-tri-golf-links"], ["nghean/nghean-muong-thanh-golf-club-dien-lam", "muong-thanh-dien-lam-golf"], ["hatinh/hatinh-muong-thanh-golf-club-xuan-thanh", "muong-thanh-xuan-thanh-golf"]]) {
    const entry = legacyGolfPaths.find((item) => item.from === from);
    if (legacyGolfDestination(entry ?? {}) !== `/golf/${to}.html`) failures.push(`옛 경로 재연결 누락: ${from} → ${to}`);
  }
}

// IndexNow(2026-11-20): 사이트맵 주소마다 dist 파일이 있어야 내용 비교가 된다. 바뀐 주소만 고르고, 키 파일은 public에 있다.
{
  const { distFile, pageHash, pickChanged, sitemapEntries } = await import("../scripts/indexnow.mjs");
  const entries = sitemapEntries(sitemap);
  if (entries.length !== (sitemap.match(/<loc>/g) || []).length) failures.push("IndexNow: 사이트맵 주소를 다 읽지 못함");
  for (const { loc } of entries) if (!await exists(path.join(dist, distFile(loc)))) failures.push(`IndexNow: 주소에 맞는 dist 파일 없음 (${loc})`);
  if (pageHash('<link href="/a.css?v=0123456789ab">') !== pageHash('<link href="/a.css?v=ba9876543210">')) failures.push("IndexNow: 자산 버전만 바뀐 쪽을 바뀐 쪽으로 봄");
  const picked = pickChanged({ pages: { a: "1", b: "2", c: "3" } }, { pages: { a: "1", b: "9" } });
  if (picked.join() !== "b,c") failures.push(`IndexNow: 새·바뀐 주소 고르기 오류 (${picked.join()})`);
  if ((await readFile(path.join(root, "public/d5b83e4cf4084a38b2b71a6f9a62c7de.txt"), "utf8")).trim() !== "d5b83e4cf4084a38b2b71a6f9a62c7de") failures.push("IndexNow 키 파일 내용 오류");
}

// 차량 렌트 상황별 페이지(/rent)와 골프·숙소·차량·베트남밤 교차 연결(2026-11-20).
// 렌트 쪽 존재·사이트맵·llms.txt, /go/rent-* noindex·사이트맵 제외, 금액 0, FAQ 화면=FAQPage, 베트남밤은 호치민·다낭 골프장에만.
{
  const decode = (value) => value.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#039;/g, "'").replace(/&amp;/g, "&");
  const plain = (html) => html.replace(/<span class="card-rating"[^>]*>[\s\S]*?<\/small><\/span>/g, " ").replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\d[\d,.]*\s*k?m(?![a-z])/gi, " ");
  const rentPaths = ["/rent", ...rentPages.map((page) => `/rent/${page.slug}.html`), ...hcmCourses.map(golfRentPath)];
  const goOf = (pathname) => pathname === "/rent" ? null : (rentPages.find((page) => `/rent/${page.slug}.html` === pathname)?.go ?? "golf");
  if (hcmCourses.length !== 15) failures.push(`골프장별 차량 쪽 ${hcmCourses.length}곳 (호치민권 15곳 예상, 11-21 로얄 아일랜드 추가)`);
  for (const pathname of rentPaths) {
    const relative = pathname === "/rent" ? "rent/index.html" : pathname.slice(1);
    if (!await exists(path.join(dist, relative))) { failures.push(`렌트 쪽 없음: ${relative}`); continue; }
    if (!sitemap.includes(`<loc>${site.siteUrl}${pathname}</loc>`)) failures.push(`${relative}: 사이트맵 누락`);
    if (!llms.includes(`(${site.siteUrl}${pathname})`)) failures.push(`${relative}: llms.txt 누락`);
    const html = await readFile(path.join(dist, relative), "utf8");
    const main = html.match(/<main\b[\s\S]*?<\/main>/)?.[0] ?? "";
    const hit = plain(main).match(PRICE);
    if (hit) failures.push(`${relative}: 금액 표기(${hit[0]})`);
    if (/(?:29|45)\s*인승/.test(plain(main))) failures.push(`${relative}: 사이트에 없는 인승(29·45인승) 표기`);
    if (/영어\s*가능|영어 기사|한국어 기사/.test(main)) failures.push(`${relative}: 사이트에 없는 서비스 문구`);
    if (!html.includes('href="/rent"')) failures.push(`${relative}: 렌트 허브 링크 누락`);
    if (pathname === "/rent") continue;
    const go = goOf(pathname);
    const goLinks = [...main.matchAll(/href="(\/go\/rent-[a-z0-9-]+)"/g)].map((match) => match[1]);
    if (goLinks.length < 1 || goLinks.some((href) => href !== `/go/rent-${go}`)) failures.push(`${relative}: 카톡 버튼은 /go/rent-${go}만 (${[...new Set(goLinks)].join(", ")})`);
    const visible = [...(main.match(/<section class="rent-faq"[\s\S]*?<\/section>/)?.[0] ?? "").matchAll(/<dt>([\s\S]*?)<\/dt><dd>([\s\S]*?)<\/dd>/g)].map((match) => [decode(match[1]), decode(match[2])]);
    const faqBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].map((block) => { try { return JSON.parse(block[1]); } catch { return null; } }).filter((data) => data?.["@type"] === "FAQPage");
    const structured = (faqBlocks[0]?.mainEntity ?? []).map((item) => [item.name, item.acceptedAnswer?.text]);
    if (faqBlocks.length !== 1 || visible.length !== 3) failures.push(`${relative}: FAQ ${visible.length}문항·FAQPage ${faqBlocks.length}개 (3문항·1개여야 함)`);
    if (JSON.stringify(visible) !== JSON.stringify(structured)) failures.push(`${relative}: FAQ 보이는 문답과 FAQPage 불일치`);
    for (const heading of ["차량 고르는 기준|몇 인승을 고를까", "일정 예시", "함께 묶으면 좋은 것", "자주 묻는 질문"]) if (!new RegExp(`<h2[^>]*>(?:[^<]*)(?:${heading})`).test(main)) failures.push(`${relative}: 공통 틀 섹션 누락 (${heading})`);
    if (!main.includes('href="https://hochiminhpoolvilla.com/villa/villa.html" target="_blank" rel="noopener"')) failures.push(`${relative}: 풀빌라 목록 새 탭 연결 누락`);
  }
  if (await exists(path.join(dist, "rent/airport-pickup.html")) || rentPaths.some((item) => /airport/.test(item))) failures.push("공항 픽업 전용 렌트 쪽은 만들지 않음");
  for (const page of rentPages.filter((item) => item.trip)) {
    const html = await readFile(path.join(dist, `rent/${page.slug}.html`), "utf8");
    if (!/약 \d+km, 약 \d+시간(?: \d+분)?입니다\(교통 상황에 따라 다름\)/.test(html)) failures.push(`rent/${page.slug}.html: 당일 이동시간 "약 ○시간, 교통 상황에 따라 다름" 표시 누락`);
  }
  // 골프장 상세 ↔ 골프장별 차량 쪽 연결
  for (const course of hcmCourses) {
    const golf = await readFile(path.join(dist, `golf/${course.slug}.html`), "utf8");
    const block = golf.match(/<section class="section shell stay-combo"[\s\S]*?<\/section>/)?.[0] ?? "";
    if (!block.includes(`href="${golfRentPath(course)}"`)) failures.push(`golf/${course.slug}.html: 묶음 블록에 "이 골프장까지 차량" 링크 누락`);
    if (!block.includes("차량은 기본으로 넣어 드리고 필요 없으면 빼 드립니다")) failures.push(`golf/${course.slug}.html: 묶음 블록에 차량 기본 포함 문구 누락`);
    if (/vietnambam\.com/.test(block)) failures.push(`golf/${course.slug}.html: 풀빌라 묶음 블록 안에 베트남밤 링크`);
    const rent = await readFile(path.join(dist, golfRentPath(course).slice(1)), "utf8");
    if (!rent.includes(`href="/golf/${course.slug}.html"`)) failures.push(`${golfRentPath(course)}: 골프장 상세 링크 누락`);
    if (!rent.includes(`약 ${course.drive}`) || !rent.includes("공항 기준")) failures.push(`${golfRentPath(course)}: 공항 기준 이동시간(${course.drive}) 누락`);
  }
  // 12-10 대표님 "빼라"(총괄 10:2x): 골프 사이트 안 베트남밤(밤문화) 링크 0. 링크 문구도 남기지 않는다.
  for (const file of htmlFiles) {
    const html = await readFile(file, "utf8");
    if (/vietnambam\.com/.test(html)) failures.push(`${path.relative(dist, file).split(path.sep).join("/")}: 베트남밤 링크·주소가 남음`);
  }
  // /go/rent-*: 골프 카카오 채널, noindex, tracker, 금액 없음, 사이트맵·llms.txt 제외
  for (const code of rentGoCodes) {
    const goFile = path.join(dist, `go/rent-${code}.html`);
    if (!await exists(goFile)) { failures.push(`/go/rent-${code} 페이지 없음`); continue; }
    const go = await readFile(goFile, "utf8");
    if (!go.includes('<meta name="robots" content="noindex,nofollow">')) failures.push(`/go/rent-${code} noindex 누락`);
    if (!go.includes('href="https://pf.kakao.com/_xdBALn/chat"') || go.includes("_FXwxkG")) failures.push(`/go/rent-${code} 골프 카카오 채널(_xdBALn) 아님`);
    if (!go.includes('data-company-site-tracker="xinchao-golf"')) failures.push(`/go/rent-${code} 관제판 tracker 누락`);
    const hit = plain(go).match(PRICE);
    if (hit) failures.push(`/go/rent-${code} 금액 표기(${hit[0]})`);
  }
  const combo = await readFile(path.join(dist, "go/golf-combo.html"), "utf8");
  if (!combo.includes("차량은 기본으로 넣어 드리고 필요 없으면 빼 드립니다")) failures.push("/go/golf-combo 차량 기본 포함 문구 누락");
  if (/\/go\//.test(sitemap) || /\/go\//.test(llms)) failures.push("사이트맵·llms.txt에 /go/ 주소 포함");
  // 메뉴·서비스 허브·차량 쪽에서 렌트 허브로
  for (const relative of ["index.html", "services/index.html", "services/vehicle.html"]) {
    const html = await readFile(path.join(dist, relative), "utf8");
    if (!html.includes('<a href="/rent"')) failures.push(`${relative}: 렌트 허브(/rent) 연결 누락`);
  }
}

// 지도 쪽(/map): 골프장 전부 좌표·상세·빠른 견적 링크, 숙소는 풀빌라 동네만, 지도 부품은 사이트 안 파일
{
  const mapHtml = await readFile(path.join(dist, "map/index.html"), "utf8");
  const mapJson = JSON.parse(mapHtml.match(/id="mapData">([\s\S]*?)<\/script>/)[1]);
  if (mapJson.golf.length !== courses.length) failures.push(`지도 골프장 ${mapJson.golf.length}곳 (예상 ${courses.length})`);
  for (const course of courses) {
    if (!mapHtml.includes(`href="/golf/${course.slug}.html#quick-quote"`)) failures.push(`지도: ${course.slug} 빠른 견적 링크 없음`);
    const g = mapJson.golf.find((x) => x.slug === course.slug);
    if (!g || !(g.lat > 8 && g.lat < 23.5 && g.lon > 102 && g.lon < 110)) failures.push(`지도: ${course.slug} 좌표 이상`);
  }
  if (!mapJson.stays.every((st) => st.pop.includes("실제 집 위치 아님"))) failures.push("지도: 숙소 표시에 동네 중심 안내 누락");
  for (const f of ["assets/vendor/leaflet/leaflet.js", "assets/vendor/leaflet/leaflet.css", "assets/vendor/leaflet/LICENSE.txt", "assets/js/site-map.js"]) if (!await exists(path.join(dist, f))) failures.push(`지도 부품 없음: ${f}`);
  if (!(await readFile(path.join(dist, "regions/index.html"), "utf8")).includes('href="/map"')) failures.push("지역별 골프 쪽에서 지도(/map) 연결 누락");
}

// 자주 묻는 질문 쪽(2026-11-24): 55문항, 보이는 문답 = FAQPage JSON-LD, 금액 없음, 근거 링크 대상이 있음, 질문마다 카톡 단추.
{
  const faqHtml = await readFile(path.join(dist, "faq.html"), "utf8");
  const decodeF = (v) => v.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  const shown = [...faqHtml.matchAll(/<summary>([\s\S]*?)<\/summary><div class="faq-a"><p>([\s\S]*?)<\/p>/g)].map((m) => [decodeF(m[1]), decodeF(m[2])]);
  const ld = [...faqHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((d) => d["@type"] === "FAQPage");
  if (shown.length !== 56) failures.push(`FAQ 쪽 ${shown.length}문항 (56여야 함)`);
  if (JSON.stringify(shown) !== JSON.stringify((ld?.mainEntity ?? []).map((q) => [q.name, q.acceptedAnswer.text]))) failures.push("FAQ 쪽 보이는 문답과 FAQPage 불일치");
  for (const [q, a] of shown) { const hit = `${q} ${a}`.match(PRICE); if (hit) failures.push(`FAQ 쪽 금액 표기(${hit[0]}): ${q}`); }
  if (count(faqHtml, /class="faq-ask"/g) !== 56) failures.push("FAQ 쪽 질문별 카톡 단추 수");
  for (const m of faqHtml.matchAll(/<a href="(\/[^"#?]+)">자세한 글 보기/g)) { const p = m[1]; const f = path.join(dist, p.endsWith(".html") ? p : `${p}/index.html`); try { await readFile(f.endsWith(".html") ? f : `${f}`); } catch { try { await readFile(path.join(dist, `${p}.html`)); } catch { failures.push(`FAQ 근거 링크 없음: ${p}`); } } }
}


if (failures.length) {
  console.error(`검수 실패 ${failures.length}건`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log(`검수 통과: 콘텐츠 ${contentPages.length}페이지, 전체 HTML ${htmlFiles.length}개, 내부 경로·SEO 기본값 정상`);

// 11-26 골프장 1인 하한: 표시 값 = src/golf-price-floor.json(견적기 값) 그대로
{
  const floor = JSON.parse(await readRaw(new URL("./golf-price-floor.json", import.meta.url), "utf8"));
  const bad = [];
  for (const f of floor.items) {
    const html = await readRaw(path.join(path.dirname(fileURLToPath(import.meta.url)), "../dist/golf", `${f.slug}.html`), "utf8");
    const live = Date.now() >= Date.parse(floor.next.from); const n = floor.next.items.find((x) => x.slug === f.slug); const now = live ? n : f; const hero = (html.match(/<p class="hero-price">[\s\S]*?<\/p>/) || [""])[0]; const want = !live && n.man !== f.man ? `<span data-dec="${n.man}" data-dec-from="${floor.next.from}">${f.man}</span>만 원~` : `${now.man}만 원~`; if (!hero.includes(want) || !hero.includes(floor.next.label)) bad.push(`${f.slug}: 상세 하한 표시 없음/다름`);
  }
  if (bad.length) { console.error(bad.join(" / ")); process.exit(1); }
  console.log(`골프장 1인 하한 ${floor.items.length}곳 확인(12월 값 ${floor.next.from}부터)`);
}
