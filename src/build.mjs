import { regionAnswers, rentAnswer, servicesAnswer } from "./hub-answers.mjs";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadMarkdownPosts } from "./blog-content.mjs";
import { apartments, courses, golfAreas, legacyHost, poolvilla, regions, services, site, villas } from "./site-data.mjs";
import { courseFaqs, courseGuides } from "./course-guides.mjs";
import { courseFacts } from "./course-facts.mjs";
import { EN } from "./en/template.mjs";
import { enGolfPage, enGolfPath, enGolfSlugs } from "./en/golf.mjs";
import { coursesForGuide, hubForCategory, topicHubs } from "./topic-hubs.mjs";
import { legacyGolfDestination, legacyGolfPaths } from "./legacy-golf-paths.mjs";
import { retiredGuides } from "./retired-guides.mjs";
import { pricing, pricingGuideHtml, pricingSummary } from "./pricing-guide.mjs";
import { readFileSync } from "node:fs";
import { blockFrequency, ownBlocks, ownHash } from "./own-text.mjs";
import { rssBody } from "./rss-body.mjs";
import { chooseRows, courseLabel, dayTripRoutes, directionOf, golfRentFacts, golfRentFaqs, golfRentPath, hcmCourses, longDistance, luggageNote, rentGo, rentPages, vehicleTypes } from "./rent-data.mjs";

const flatName = (name) => name.replace(/\s*\(([^)]+)\)/g, "·$1");
const areaOf = (course) => golfAreas.find((area) => area.key === course.area);
// 지역 게시판: 골프장에 board가 있으면(붕따우·호짬·쩌우득 → vungtau) 그쪽, 없으면 권역의 게시판.
const boardOf = (course) => course.board || areaOf(course).board;
// 권역 카드·길잡이는 그 권역의 지역 쪽으로 보낸다(12-26 총괄, 네이버 노출). 지역 쪽이 없거나 다른 권역과 함께 쓰는 곳(하이퐁·하롱)은 골프장 목록의 그 구역으로.
const areaHref = (area) => (area.board && golfAreas.find((item) => item.board === area.board) === area ? `/regions/${area.board}.html` : `/golf#area-${area.key}`);
const airportShort = (course) => (course.airport || areaOf(course).airport).replace(/\s*\(.*\)$/, "");
// 사진 없는 골프장의 "코스 정보 카드"용 베트남 윤곽(직접 그린 단순 선, 외부 지도 아님)과 지역 점 위치(2026-11-21)
const vnOutline = "M5.5 12.0 L9.0 8.0 L14.0 10.0 L19.0 8.0 L24.0 8.0 L29.0 6.0 L37.0 3.0 L42.0 7.0 L50.0 7.0 L51.0 13.0 L58.0 20.0 L64.0 21.0 L56.0 26.0 L51.0 29.0 L50.0 33.0 L44.0 38.0 L42.0 44.0 L40.0 48.0 L47.0 54.0 L49.0 58.0 L55.0 66.0 L62.0 72.0 L66.0 75.0 L71.0 82.0 L74.0 90.0 L76.0 98.0 L77.0 106.0 L76.0 112.0 L76.0 118.0 L73.0 123.0 L68.0 126.0 L60.0 131.0 L54.0 132.0 L51.0 134.0 L48.0 140.0 L43.0 143.0 L38.0 148.0 L34.0 150.0 L32.0 148.0 L33.0 141.0 L32.0 134.0 L29.0 132.0 L34.0 127.0 L42.0 126.0 L45.0 119.0 L49.0 117.0 L59.0 113.0 L59.0 106.0 L60.0 98.0 L59.0 89.0 L60.0 84.0 L56.0 78.0 L51.0 73.0 L49.0 69.0 L43.0 62.0 L40.0 56.0 L35.0 50.0 L29.0 47.0 L23.0 43.0 L27.0 39.0 L30.0 33.0 L24.0 27.0 L16.0 28.0 L11.0 23.0 Z";
const vnAreaDot = { hcm: [51.0, 128.0], phanthiet: [65.0, 126.5], hanoi: [42.5, 26.0], haiphong: [51.0, 27.5], danang: [66.0, 75.5], central: [52.0, 63.0], nhatrang: [76.0, 113.5], dalat: [68.5, 116.5], phuquoc: [23.7, 133.5] };
// 지역 점에서 많이 떨어진 골프장(예: 하노이권의 탄호아 FLC 삼선)은 course.mapDot으로 점 위치를 따로 준다.
const vnMap = (area, dot) => { const [cx, cy] = dot || vnAreaDot[area] || vnAreaDot.hcm; return `<svg class="plate-map" viewBox="0 0 80 155" aria-hidden="true" focusable="false"><path d="${vnOutline}"/><ellipse cx="23.7" cy="133.5" rx="1.6" ry="3.2"/><circle class="plate-map-ring" cx="${cx}" cy="${cy}" r="6"/><circle class="plate-map-dot" cx="${cx}" cy="${cy}" r="3"/></svg>`; };
const courseVisual = (course, className, loading = "lazy") => course.image
  ? `<img src="/assets/images/${course.image}" width="1200" height="800"${focusStyle(course.image)} ${loading === "eager" ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'} alt="${photoAlt(course)}">${aiBadge(course)}`
  : `<span class="course-plate ${className}" data-area="${course.area}" role="img" aria-label="${escapeHtml(course.name)} 코스 정보 카드">${vnMap(course.area, course.mapDot)}<small>${escapeHtml(areaOf(course).name)} · ${escapeHtml(course.holes.split(" ")[0])}</small><strong>${escapeHtml(course.name)}</strong><em>✈ ${escapeHtml(airportShort(course))}에서 차량 약 <b>${escapeHtml(course.drive)}</b></em></span>`;
// 상세 첫 화면 대표 사진: 기본은 course.image, 해상도가 낮으면 같은 골프장의 더 큰 사진을 쓴다(2026-11-21).
const heroImageOverride = {
  "harmony-golf-park": "course-harmony.webp",
  "sky-lake-golf": "courses/golf-sky-lake-golf-2.webp",
  "thanh-lanh-valley-golf": "courses/golf-thanh-lanh-valley-golf-1.webp",
  "ruby-tree-golf": "courses/golf-ruby-tree-golf-2.webp", // 12-28 1번은 다른 골프장으로 보여 뺌(의심 사진 표), 가진 실사 중 가장 큰 장
  // 11-22 대표님 "흐린 첫 사진 보완": 가진 실사 중 가장 선명한 장 + 가벼운 선명 보정(UnsharpMask)
  "sea-links-golf": "courses/golf-sea-links-golf-3.webp",
};
// 사진마다 잘리면 안 되는 곳(클럽하우스·그린·사람)에 맞춘 초점. 없으면 가운데.
const photoFocus = { "course-tan-son-nhat.webp": "30% center", "courses/ai-amber-hills-golf-resort.webp": "25% center", "courses/ai-legend-valley-country-club.webp": "70% center", "courses/ai-silk-path-dong-trieu-golf.webp": "80% center", "courses/golf-stone-valley-golf-resort-video.webp": "center top", "courses/ai-corn-hill-golf-resort.webp": "35% center", "courses/ai-royal-golf-club-ninh-binh.webp": "60% center", "courses/ai-flc-samson-golf-links.webp": "40% center", "courses/ai-royal-island-golf-villas.webp": "60% center", "courses/ai-flc-quang-tri-golf-links.webp": "25% center", "courses/ai-muong-thanh-xuan-thanh-golf.webp": "60% center" };
// AI 연출 대표 사진(course.aiStaged): 실제 골프장 사진으로 오해하지 않게 "AI 연출 이미지" 표시를 붙이고 alt를 바꾼다.
// 구조화 데이터(GolfCourse image)와 공유 이미지(og:image)에는 쓰지 않는다.
// 이름이 이미 "골프장"으로 끝나면(롱비엔 골프장·몬타냐 골프장) 한 번만 쓴다(11-22).
const photoAlt = (course) => course.aiStaged ? "골프 연출 이미지" : `${escapeHtml(course.name)}${/골프장$/.test(course.name) ? "" : " 골프장"} 전경`;
// 12-03 총괄(회사 지침 22번 "'연출 이미지' 표시는 붙이지 않는다"): 화면 배지는 뗀다. alt·구조화 데이터 제외는 그대로.
const aiBadge = () => "";
const focusStyle = (file) => photoFocus[file] ? ` style="object-position:${photoFocus[file]}"` : "";
const courseHeroImage = (course) => heroImageOverride[course.slug] || course.image;
// 첫 사진이 1200px보다 작으면(11-27 총괄: 흐린 첫 사진은 두지 않는다) 넓은 화면에서 원본보다 크게 늘리지 않고 가운데 두고, 양옆은 같은 사진을 흐리게 깐다.
const imageWidth = (file) => { try { const b = readFileSync(new URL(`../public/assets/images/${file}`, import.meta.url)); const t = b.toString("ascii", 12, 16); if (t === "VP8X") return 1 + b.readUIntLE(24, 3); if (t === "VP8 ") return b.readUInt16LE(26) & 0x3fff; if (t === "VP8L") return 1 + (b.readUInt32LE(21) & 0x3fff); } catch {} return 0; };
const imageHeight = (file) => { try { const b = readFileSync(new URL(`../public/assets/images/${file}`, import.meta.url)); const t = b.toString("ascii", 12, 16); if (t === "VP8X") return 1 + b.readUIntLE(27, 3); if (t === "VP8 ") return b.readUInt16LE(28) & 0x3fff; if (t === "VP8L") return 1 + ((b.readUInt32LE(21) >>> 14) & 0x3fff); } catch {} return 0; };
const heroLowWidth = (course) => { if (!course.image) return 0; const w = imageWidth(courseHeroImage(course)); return w && w < 1200 ? w : 0; };
const courseGalleryImages = (course) => course.image ? [course.image, ...(course.gallery || [])].filter((file) => file !== courseHeroImage(course)) : [];
// "1시간 20분~1시간 50분", "40~60분" → 가장 짧은 분(정렬용)
const driveMinMinutes = (drive = "") => { const first = drive.split("~")[0]; const h = first.match(/(\d+)\s*시간/); const m = first.match(/(\d+)\s*분?$/) || first.match(/(\d+)\s*분/); return (h ? +h[1] * 60 : 0) + (m && !/시간$/.test(first.trim()) ? +m[1] : 0); };
const relatedHref = (file) => file.startsWith("guide/") ? `/${file}` : `/blog/${file}`;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const assetVersion = async (relative) => createHash("sha256")
  .update(await readFile(path.join(root, "public/assets", relative)))
  .digest("hex").slice(0, 12);
const styleVersion = await assetVersion("css/site.css");
const scriptVersion = await assetVersion("js/site.js");
const reqCardVersion = await assetVersion("js/req-card.js");

const legacyBlogPosts = [
  {
    file: "ho-chi-minh-4-room-pool-villa-guide.html",
    title: "호치민 4룸 풀빌라 예약 전 확인사항",
    description: "호치민 4룸 풀빌라를 알아볼 때 확인해야 할 임시 거주자 등록, 침실과 공용 공간 구조, 골프 일정에 맞춘 숙소 상담 방법을 정리했습니다.",
    category: "풀빌라",
    date: "2025-12-18",
    cover: "18_12_1/1 (1).webp",
    sourceType: "legacy",
  },
  {
    file: "ho-chi-minh-8-room-pool-villa-guide.html",
    title: "호치민 8룸 꿈 풀빌라 안내",
    description: "호치민 단체여행을 위한 8룸 꿈 풀빌라의 공간 구성과 방 나누기, 골프 일행이 예약 전에 확인해야 할 사항을 정리했습니다.",
    category: "풀빌라",
    date: "2025-12-18",
    cover: "18_12_2/1 (7).webp",
    sourceType: "legacy",
  },
  {
    file: "ho-chi-minh-lexington-apartment-guide.html",
    // 12-04 서치콘솔 28일: 노출 8·클릭 0·15위, 검색어 '렉싱턴 아파트' 16.5위 → 손님 검색어를 제목·설명 앞에.
    title: "호치민 렉싱턴 아파트(렉싱턴 레지던스·Lexington Residence) 2군 1룸·2룸",
    description: "호치민 렉싱턴 아파트(2군 렉싱턴 레지던스, Lexington Residence)의 1룸·2룸 객실 구성과 편의시설, 예약 전 꼭 확인할 임시 거주자 등록, 골프장 이동을 함께 생각한 숙소 선택 기준을 정리했습니다. 골프·차량과 함께 카카오톡으로 상담하세요.",
    category: "아파트",
    date: "2025-12-18",
    cover: "19_12_2/p1 (1).webp",
    sourceType: "legacy",
  },
  {
    file: "ho-chi-minh-the-sun-avenue-q2-apartment-guide.html",
    title: "호치민 더 썬 에비뉴(The Sun Avenue) 2군 1룸·2룸·3룸 실내 비교",
    description: "마이찌토 길가 더 썬 에비뉴 단지의 1룸·2룸·3룸을 우리 사진으로 견줘 봅니다. 커튼으로 침대 자리를 나눈 1룸, 발코니와 생수 디스펜서가 있는 2룸, 원형 식탁과 L자 주방의 3룸, 단지 수영장까지 골프 일행 기준으로 정리했습니다.",
    category: "아파트",
    date: "2025-12-18",
    cover: "19_12_1/tn (1).webp",
    sourceType: "legacy",
  },
  {
    file: "ho-chi-minh-y4-6-room-pool-villa.html",
    title: "호치민 Y4 6룸 풀빌라 안내",
    description: "타오디엔 Y4 6룸 풀빌라의 객실과 수영장, 예약 전 꼭 확인할 임시 거주자 등록, 단체 골프여행 일행의 방 배정 기준을 안내합니다. 골프·차량과 함께 카카오톡으로 상담하세요.",
    category: "풀빌라",
    date: "2025-12-18",
    cover: "18_12_3/z7300994846764_e68cccb1267513b8c1f894d22df62f5d.webp",
    sourceType: "legacy",
  },
];

const markdownBlogPosts = await loadMarkdownPosts(path.join(root, "src/content/blog"));
const guides = JSON.parse(await readFile(path.join(root, "src/content/guides.json"), "utf8")).sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, "ko"));
const guideCategories = ["예약 준비", "일정 짜기", "비용 확인"];
const blogPosts = [...legacyBlogPosts, ...markdownBlogPosts].sort((a, b) => b.date.localeCompare(a.date));
const duplicatePostFiles = blogPosts.filter((post, index) => blogPosts.findIndex((item) => item.file === post.file) !== index);
if (duplicatePostFiles.length) throw new Error(`중복 블로그 주소: ${[...new Set(duplicatePostFiles.map((post) => post.file))].join(", ")}`);

const escapeHtml = (value = "") => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#039;");

function directInquiryLinks(markup) {
  return markup
    .replaceAll("https://pf.kakao.com/_FXwxkG/chat", site.kakaoUrl)
    .replaceAll("http://pf.kakao.com/_FXwxkG/chat", site.kakaoUrl)
    .replace(/<button\b([^>]*\bclass="[^"]*\bjs-consult\b[^"]*"[^>]*)>([\s\S]*?)<\/button>/g, (_, attributes, label) => {
      const classes = attributes.match(/\bclass="([^"]*)"/)?.[1];
      if (!classes) throw new Error("상담 버튼의 class 속성이 없습니다.");
      const otherAttributes = attributes
        .replace(/\s*class="[^"]*"/, "")
        .replace(/\s*type="button"/, "")
        .replace(/\s*data-interest="[^"]*"/, "");
      const linkClasses = classes.split(/\s+/).filter((name) => name !== "js-consult").join(" ");
      return `<a class="${linkClasses}" href="${site.kakaoUrl}" target="_blank" rel="noopener noreferrer"${otherAttributes}>${label}</a>`;
    });
}

const jsonLd = (data) => `<script type="application/ld+json">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>`;

// 12-03 전체점검 1주차 9번: 허브 8쪽 화면 빵부스러기(스키마와 같은 목록). 마지막 칸은 링크 없이 aria-current.
const hubCrumbNav = (items) => `<nav class="breadcrumb shell" aria-label="현재 위치"><a href="/">홈</a>${items.map(([name, href], index) => `<span>›</span>${index === items.length - 1 ? `<span aria-current="page">${escapeHtml(name)}</span>` : `<a href="${href}">${escapeHtml(name)}</a>`}`).join("")}</nav>`;
const breadcrumbSchema = (items) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, pathname], index) => ({
    "@type": "ListItem",
    position: index + 1,
    name,
    item: `${site.siteUrl}${pathname}`,
  })),
});

function head({ title, description, pathname, image = "hero-golf-longthanh.webp", schema = [], robots = "index,follow,max-image-preview:large", pageType = "website", publishedTime, modifiedTime, keywords = [], preloadImage }) {
  const canonical = `${site.siteUrl}${pathname}`;
  const fullTitle = title.includes(site.name) ? title : `${title} | ${site.name}`;
  const socialImage = image.startsWith("blog/") ? `${site.siteUrl}/assets/${image}` : `${site.siteUrl}/assets/images/${image}`;
  return `
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(fullTitle)}</title>
    <meta name="description" content="${escapeHtml(description)}">
    ${keywords.length ? `<meta name="keywords" content="${escapeHtml(keywords.join(", "))}">` : ""}
    <meta name="robots" content="${robots}">
    <meta name="naver-site-verification" content="b96abf7bc05e345b7845c532c910b39d94492f16">
    ${pathname === "/" ? '<meta name="google-site-verification" content="-k-E0u84LV0aNcr4V98z4TuLgwzxHWbOmGMCDDxsLzg" />' : ""}
    <meta name="theme-color" content="#0f5138">
    <link rel="canonical" href="${canonical}">${EN.live && enGolfSlugs.some((slug) => pathname === `/golf/${slug}.html`) ? `<link rel="alternate" hreflang="ko" href="${canonical}"><link rel="alternate" hreflang="en" href="${site.siteUrl}/en${pathname}">` : ""}
    <meta property="og:type" content="${pageType}">
    <meta property="og:locale" content="ko_KR">
    <meta property="og:site_name" content="${site.name}">
    <meta property="og:title" content="${escapeHtml(fullTitle)}">
    <meta property="og:description" content="${escapeHtml(description)}">
    <meta property="og:url" content="${canonical}">
    <meta property="og:image" content="${socialImage}">
    <meta property="og:image:alt" content="${escapeHtml(fullTitle)}">
    ${publishedTime ? `<meta property="article:published_time" content="${publishedTime}">` : ""}
    ${modifiedTime ? `<meta property="article:modified_time" content="${modifiedTime}">` : ""}
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escapeHtml(fullTitle)}">
    <meta name="twitter:description" content="${escapeHtml(description)}">
    <meta name="twitter:image" content="${socialImage}">
    <link rel="icon" href="/favicon.ico" sizes="any">
    <link rel="icon" href="/assets/images/xinchao-golf-logo-192.webp" type="image/webp">
    <link rel="apple-touch-icon" href="/assets/images/xinchao-golf-logo-192.webp">
    <link rel="manifest" href="/manifest.webmanifest">
    ${preloadImage ? `<link rel="preload" as="image" href="${preloadImage}" fetchpriority="high">` : ""}
    <link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
    <link rel="preload" as="style" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" onload="this.onload=null;this.rel='stylesheet'">
    <noscript><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"></noscript>
    <link rel="stylesheet" href="/assets/css/site.css?v=${styleVersion}">
    ${schema.map(jsonLd).join("\n")}`;
}

function header(active = "", pathname = "") {
  const items = [
    ["golf", "/golf", "베트남 골프장"],
    ["regions", "/regions", "지역별 골프"],
    ["guide", "/guide", "예약 가이드"],
    ["services", "/services", "숙소·차량"],
    ["rent", "/rent", "차량 렌트"],
    ["airport", "/airport", "공항 픽업"],
    ["blog", "/blog", "골프정보"],
  ];
  return `
    <a class="skip-link" href="#main">본문 바로가기</a>
    <header class="site-header">
      <div class="shell header-inner">
        <a class="brand" href="/" aria-label="신짜오골프 홈">
          <span class="brand-mark" aria-hidden="true"></span>
          <span><strong>${site.name}</strong><small>${site.englishName}</small></span>
        </a>
        <button class="menu-button" type="button" aria-expanded="false" aria-controls="site-menu">메뉴</button>
        <nav id="site-menu" class="site-nav" aria-label="주요 메뉴">
          ${items.map(([key, href, label]) => `<a href="${href}"${active === key ? ' aria-current="page"' : ""}>${label}</a>`).join("")}
          ${pathname === "/" ? "" : `<button class="button button-small js-consult" type="button" data-interest="빠른 상담">상담하기</button>`}
        </nav>
      </div>
    </header>`;
}

// 예약 확인(2026-11-25 총괄 '1위 예약확인 간이 대응'): 예약 DB 없이 카톡으로 예약자 이름·날짜를 보내면 상담원이 확인.
// 누르면 확인용 양식을 복사(data-one-tap)하고 카톡 채널로 간다. data-cta=booking-check로 관제판 '단추별 클릭'에서 잰다.
const BOOKING_CHECK = "[신짜오골프 예약 확인]\n예약자 이름: \n라운드 날짜: \n(예약번호가 있으면 함께 적어 주세요)";
function bookingCheckLink(className = "nav-booking-check") {
  return `<a class="${className}" href="${site.kakaoUrl}" data-cta="booking-check" data-one-tap="${escapeHtml(BOOKING_CHECK)}">예약 확인</a>`;
}

function footer(pathname = "") {
  return `
    <footer class="site-footer">
      <div class="shell footer-grid">
        <div><strong>${site.name}</strong><p>베트남 골프장·차량·숙소 한국어 상담</p><p>상담 채널: 카카오톡 「신짜오베트남 골프예약」</p><p class="footer-company">운영: 베트남 현지 법인 NURIGO CO., LTD · 사업자번호(MST) 0319810922</p><p class="footer-sister">골프 숙소(자매 사이트): <a href="https://hochiminhpoolvilla.com/" target="_blank" rel="noopener">호치민 풀빌라</a> · <a href="https://hochiminhpoolvilla.com/collection/hochiminh-golf-group-pool-villa.html" target="_blank" rel="noopener">골프 단체 풀빌라</a> · <a href="https://hochiminhpoolvilla.com/collection/hochiminh-golf-near-pool-villa.html" target="_blank" rel="noopener">골프장 가까운 풀빌라</a> · <a href="https://hochiminhpoolvilla.com/collection/hochiminh-group-10-pool-villa.html" target="_blank" rel="noopener">10명 단체 풀빌라</a></p></div>
        <div><p>홈페이지에서는 상품을 판매하거나 결제받지 않습니다.</p><p><a href="/faq.html">자주 묻는 질문</a> · <a href="/about.html">브랜드 소개</a> · <a href="/editorial-policy.html">편집 원칙</a> · <a href="/source-policy.html">출처 원칙</a></p></div>
      </div>
      <div class="shell copyright">© ${new Date().getFullYear()} ${site.englishName}. All rights reserved.</div>
    </footer>
    <div class="mobile-cta-bar"><a class="mobile-cta-golf" href="/golf">골프장 ${courses.length}곳</a>${topicKakao(pathname) || (courseOfPath(pathname) ? `<a class="mobile-cta-kakao" href="/go/quick-golf?from=${courseOfPath(pathname).slug}" data-one-tap="${escapeHtml(`[신짜오골프] ${courseOfPath(pathname).name} 견적 문의\n날짜·인원·티오프 희망 시간은 이어서 알려 드릴게요.`)}">1월 티타임·견적 카톡</a>` : `<button class="mobile-cta-kakao js-consult" type="button" data-interest="모바일 하단 상담">카카오톡 예약 문의</button>`)}</div>
    <script src="/assets/js/site.js?v=${scriptVersion}" defer></script>
    <script src="/assets/js/req-card.js?v=${reqCardVersion}" defer></script>
    <script src="https://company-site-monitor.vercel.app/tracker.js?site=xinchao-golf" defer></script>`;
}

// 믿음 칸(한 줄, 2026-11-22 대표님 "보완"): 첫 화면 아래와 골프장 상세 맨 아래. 가격·묶음상품 표현 없음.
const trustLine = (href = "/#ops") => `<div class="trust-line" aria-label="운영 안내"><span>🏢 운영 ${site.name}</span><span>📍 호치민 현지 사무실</span><span>💬 카카오톡 한국어 상담</span><a href="/#ops">📱 실제 운영 화면</a></div>`.replace('href="/#ops"', `href="${href}"`);
const courseOfPath = (pathname) => courses.find((course) => pathname === `/golf/${course.slug}.html`);
function layout({ title, description, pathname, active, content, image, schema = [], robots, pageType, publishedTime, modifiedTime, keywords = [], preloadImage }) {
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${site.siteUrl}/#organization`,
    name: site.name,
    alternateName: site.englishName,
    url: site.siteUrl,
    description: site.description,
    // 12-03 21:3x 총괄: legalName(NURIGO)·identifier는 11-29 대표님 "손님 화면엔 '현지 법인'만" 확인 전까지 보류 → 뺌. 주소(호치민시)만 둠.
    address: { "@type": "PostalAddress", addressLocality: "Ho Chi Minh City", addressCountry: "VN" },
    logo: {
      "@type": "ImageObject",
      url: `${site.siteUrl}/assets/images/xinchao-golf-logo-512.webp`,
      width: 512,
      height: 512,
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      url: site.kakaoUrl,
      availableLanguage: "ko",
    },
    // 공식 채널(총괄 11-20 확인, 모두 200). 카카오 채널은 contactPoint에 있다. 페이스북·틱톡은 넣지 않는다.
    sameAs: [
      "https://www.youtube.com/channel/UCATu1VDcTf8FqNkbvlkRgyA",
      "https://www.instagram.com/xin.chaohcm/",
      "https://www.threads.com/@xin.chaohcm",
      "https://cafe.naver.com/prpr12",
      "https://blog.naver.com/jjacmn",
      "https://blog.naver.com/akkacmn",
    ],
  };
  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${site.siteUrl}/#website`,
    url: `${site.siteUrl}/`,
    name: site.name,
    alternateName: site.englishName,
    inLanguage: "ko-KR",
    publisher: { "@id": `${site.siteUrl}/#organization` },
  };
  const collectionPaths = ["/golf", "/regions", "/guide", "/services", "/rent", "/services/apartments.html", "/services/villas.html", "/blog", ...topicHubs.map((hub) => hub.path)];
  const isVehicle = pathname === "/services/vehicle.html";
  const pageSchema = pathname === "/" ? [organization, website, ...schema] : [...schema];
  // 12-03 총괄 SEO 진단 5번: 허브 8쪽만 BreadcrumbList가 없었음(267/276) → 메뉴 이름 그대로 경로를 붙인다(화면은 그대로).
  const hubCrumbs = {
    "/golf": [["베트남 골프장", "/golf"]],
    "/regions": [["지역별 골프", "/regions"]],
    "/services": [["숙소·차량", "/services"]],
    "/services/apartments.html": [["숙소·차량", "/services"], ["호치민 아파트 안내", "/services/apartments.html"]],
    "/services/villas.html": [["숙소·차량", "/services"], ["호치민 풀빌라 안내", "/services/villas.html"]],
    "/services/vehicle.html": [["숙소·차량", "/services"], ["호치민 골프 차량 상담", "/services/vehicle.html"]],
    "/blog": [["골프정보", "/blog"]],
    "/guide": [["예약 가이드", "/guide"]],
  };
  if (hubCrumbs[pathname] && !pageSchema.some((item) => item["@type"] === "BreadcrumbList")) pageSchema.push(breadcrumbSchema([["홈", "/"], ...hubCrumbs[pathname]]));
  if (collectionPaths.includes(pathname) || isVehicle) {
    const url = `${site.siteUrl}${pathname}`;
    pageSchema.push({
      "@context": "https://schema.org",
      "@type": isVehicle ? "WebPage" : "CollectionPage",
      "@id": `${url}#webpage`,
      url,
      name: title,
      description,
      inLanguage: "ko-KR",
      isPartOf: { "@id": website["@id"] },
      publisher: { "@id": organization["@id"] },
      ...(isVehicle ? { mainEntity: {
        "@type": "Service",
        "@id": `${url}#service`,
        url,
        name: title,
        description,
        serviceType: title,
        areaServed: { "@type": "City", name: "호치민" },
        provider: { "@id": organization["@id"] },
      } } : {}),
    });
  }
  return directInquiryLinks(`<!doctype html>
<html lang="ko">
  <head>${head({ title, description, pathname, image, schema: pageSchema, robots, pageType, publishedTime, modifiedTime, keywords, preloadImage })}</head>
  <body class="${pathname === "/" ? "home-page hero-on" : Object.keys(regionHubs).some((key) => pathname === `/regions/${key}.html`) ? "hero-on" : ""}${pathname === "/golf" ? " golf-index-page" : ""}">${header(active, pathname)}<main id="main">${hubCrumbs[pathname] && !content.includes('class="breadcrumb') ? hubCrumbNav(hubCrumbs[pathname]) : ""}${content}${courseOfPath(pathname) ? trustLine() : ""}</main>${footer(pathname)}</body>
</html>`);
}

// 골프장 비교 담기(2026-11-23, 우리만 있는 기능): 카드 2~3곳을 담아 공항 시간·홀·평점·지역을 한 표로 보고, 그 골프장들로 한 번에 카톡 견적.
function compareData(course) {
  const r = googleRatings.items.find((x) => x.slug === course.slug);
  const airport = airportShort(course).replace(" 국제공항", "").replace(" 공항", "");
  return [["slug", course.slug], ["name", course.name], ["region", course.region], ["airport", `${airport} 공항에서 ${course.drive}`], ["holes", course.holes], ["rating", r ? `★ ${r.rating.toFixed(1)} ${r.reviews ? ` (후기 ${r.reviews.toLocaleString("ko-KR")}개)` : ""}` : "확인 중"]]
    .map(([k, v]) => `data-cmp-${k}="${escapeHtml(v)}"`).join(" ");
}

// 12-06 총괄 지시: 첫 화면(/)은 가격 비공개(대표님 결정 목록에 첫 화면 금액 허락 없음) → 카드 금액을 빼고 /golf·지역 쪽만 남긴다.
// compare: false → 비교 담기 단추·막대 없음(12-06 다낭 쪽: 막대의 /go/ 링크까지 세면 카톡 링크 4개가 되어 뺌)
function courseCard(course, { price = true, compare = true } = {}) {
  return `
    <article class="course-card" ${compare ? compareData(course) : ""}>
      ${compare ? `<button class="cmp-add" type="button" aria-pressed="false" aria-label="${escapeHtml(course.name)} 비교에 담기">＋ 비교</button>` : ""}
      <a class="card-image" href="/golf/${course.slug}.html" aria-label="${escapeHtml(course.name)} 상세보기">
        ${courseVisual(course, "course-plate-card")}
        ${course.image ? `<span class="card-badges"><span>${escapeHtml(course.holes.split(" ")[0])}</span><span>공항에서 ${escapeHtml(course.drive)}</span></span>` : ""}
      </a>
      <div class="card-body">
        <div class="card-meta"><span>${escapeHtml(course.region)}</span>${cardRating(course)}<span>✈ ${escapeHtml(airportShort(course).replace(" 국제공항", "").replace(" 공항", ""))} 공항</span></div>
        <h3><a href="/golf/${course.slug}.html">${escapeHtml(course.name)}</a></h3>
        <p class="english-name">${escapeHtml(course.englishName)}</p>
        ${price ? cardPrice(course) : ""}
        <p>${escapeHtml(course.summary)}</p>
        <div class="card-actions">
          <a class="text-link" href="/golf/${course.slug}.html">자세히 보기</a>
        </div>
      </div>
    </article>`;
}

// 첫 화면 밖 배경 사진은 site.js가 화면 가까이 왔을 때 붙인다(모바일 LCP 대역폭 확보).
// 첫 번째 히어로 슬라이드만 바로 불러오고, 나머지 슬라이드는 load 뒤에 붙인다.
function deferHomeBackgrounds(html) {
  let slide = 0;
  return html
    .replace(/<span class="hero-slide" style="([^"]*)"/g, (match, style) => (slide++ === 0 ? match : `<span class="hero-slide" data-deferred-style="${style}"`))
    .replace(/(<(?:a|article|section|div)\b[^>]*?) style="(--(?:tile|card|hero)-img:url\([^)]*\))"/g, (match, start, style) => `${start} data-lazy-style="${style}"`);
}

// 홈 자주 묻는 질문(손님용). 보이는 문답과 FAQPage JSON-LD는 이 배열 하나에서 만든다(구글 규칙: 내용 일치).
// 12-27 SITE-FINAL(듀엣 최종 글 12문답). 금액·답변 시간 숫자는 넣지 않는다(첫 화면 값은 대표님께 여쭌 뒤. 금액 든 판은 커밋 23689fc).
const hcmCourseCount = () => courses.filter((course) => course.area === "hcm").length;
const tsnDrive = () => courses.find((course) => course.slug === "tan-son-nhat-golf-course").drive;
function homeFaqs() {
  return [
    ["골프·숙소·차량을 한 번에 예약할 수 있나요?", "네. 골프장·숙소·공항 차량 세 가지를 카톡 한 번으로 묶어 견적 드립니다. 차량은 공항 픽업과 골프장 왕복, 숙소는 호치민 아파트·풀빌라이며, 이용 가능 여부는 날짜와 인원에 따라 달라 상담 때 확인합니다."],
    ["공항에서 가장 가까운 골프장은 어디인가요?", `호치민에서는 탄손넛 골프코스로, 떤선녓 국제공항에서 차로 ${tsnDrive()}입니다.`],
    ["호치민 골프 예약은 어떤 순서로 진행되나요?", "카톡 상담 → 골프장·차량·숙소 가능 여부 확인 → 조건 확인 후 예약 진행 → 부킹 완료 후 바우처 안내, 네 단계입니다. 문의만으로는 예약이 확정되지 않습니다."],
    ["예약하면 현지에서는 어떻게 챙겨 주나요?", "차량이나 숙소를 함께 맡기신 팀은 기사·숙소 담당과 전용 단톡방을 만들어, 공항 픽업부터 골프장 이동, 귀국 샌딩까지 한 방에서 안내합니다."],
    ["호치민 골프 예약 요금은 얼마이고 어떻게 내나요?", "골프장 그린피에 예약대행 수수료를 더한 금액이며, 골프장과 요일, 달마다 다릅니다. 견적서에 미리 입금할 금액과 현장에서 결제할 금액을 나눠 적어 드립니다."],
    ["어떤 골프장을 예약할 수 있나요?", `베트남 ${golfAreas.length}개 지역(${golfAreas.map((area) => area.name).join(", ")})의 골프장 ${courses.length}곳을 안내합니다. 원하는 날짜의 예약 가능 여부는 상담 때 확인합니다.`],
    ["티타임은 어떻게 정하나요?", "희망 시간대를 알려 주시면 골프장에 가능한 티타임을 확인해 안내합니다. 도착일 라운드라면 항공편을 알려 주세요. 입국 심사·짐 찾기와 공항에서 골프장까지 시간을 더해 저희가 티오프를 맞춰 드려요."],
    ["예약 확정은 언제 되나요?", "문의 접수만으로는 예약이 확정되지 않습니다. 날짜·인원·티오프를 확인한 뒤 골프장별 결제 방식에 따라 입금하시면 부킹을 진행하고, 부킹이 완료되면 바우처를 안내해 드립니다."],
    ["공항에서 골프장까지 이동시간은 어디서 보나요?", "골프장마다 가장 가까운 공항에서 차로 걸리는 시간을 표시해 두었고, 골프장 안내의 공항→골프장 시간표에서 한 번에 비교할 수 있습니다. 평소 교통 기준이라 출퇴근 시간·주말·비 오는 날에는 더 걸릴 수 있습니다."],
    ["2명이나 3명도 예약할 수 있나요?", "됩니다. 4명이 한 팀이라 빈자리에 다른 분이 함께 치는 조인 라운드가 될 수 있고, 골프장과 요일마다 최소 인원이 달라 날짜를 받은 뒤 확인해 드립니다. 둘이서만 치고 싶으면 첫 문의에 \"2인 단독 희망\"이라고 적어 주세요."],
    ["한국어로 상담할 수 있나요?", "네. 골프장·차량·숙소 상담을 모두 한국어로 진행합니다. 카카오톡 「신짜오베트남 골프예약」 채널에 희망 지역·날짜·인원을 보내 주시면 상담을 시작합니다."],
  ];
}

function homePage() {
  const faqs = homeFaqs();
  const featured = golfAreas.flatMap((area) => courses.filter((course) => course.area === area.key).slice(0, area.key === "hcm" ? 2 : 1)).slice(0, 6);
  const content = `
    <section class="hero-x">
      <picture class="hero-photo"><source media="(max-width: 760px)" srcset="/assets/images/hero/golf-longthanh-m.webp" width="1092" height="1365"><source media="(min-width: 761px)" srcset="/assets/images/hero/golf-longthanh-pc-1280.webp 1280w, /assets/images/hero/golf-longthanh-pc-1600.webp 1600w, /assets/images/hero/golf-longthanh-pc.webp 1920w" sizes="100vw" width="1920" height="1080"><img src="/assets/images/hero/golf-longthanh-pc.webp" width="1920" height="1080" fetchpriority="high" alt="호치민 롱탄 골프클럽 코스 전경"></picture>
      <div class="shell hero-x-inner">
        <p class="hero-x-kicker">호치민 골프 예약 · 한국어 상담</p>
        <h1>호치민 골프 예약,<br>카톡 한 번으로</h1>
        <p class="hero-x-lead"><span class="lead-long">호치민권 골프장 ${hcmCourseCount()}곳을 포함해 베트남 ${golfAreas.length}개 지역 ${courses.length}곳의 티타임을 신짜오골프가 대신 잡아 드립니다. 공항에서 가장 가까운 탄손넛은 차로 ${tsnDrive()}이고, 공항·골프장 차량과 숙소까지 한국어로 묶어 한 장의 견적으로 드립니다.</span><span class="lead-short">호치민권 ${hcmCourseCount()}곳을 포함해 베트남 골프장 ${courses.length}곳의 티타임을 대신 잡아 드립니다. <span class="nowrap">차량·숙소까지</span> 한국어로 한 번에.</span></p>
        <div class="hero-x-actions">
          <button class="button button-kakao button-lg js-consult" type="button" data-interest="첫 화면 상담">카카오톡 예약 문의</button>
          <a class="button button-glass button-lg" href="/golf">골프장 ${courses.length}곳 공항시간 보기</a>
        </div>
        <p class="hero-x-note">한국어로 상담합니다 · 문의는 확인 후 순서대로 답변드립니다${site.replyTime ? ` · 보통 ${escapeHtml(site.replyTime)} 안에 답장드립니다` : ""}</p>
      </div>
    </section>
    ${comboReqCard()}
    ${trustLine("#ops")}<section class="near-airport" aria-labelledby="near-airport-title"><div class="shell">
      <div class="section-heading"><div><p class="eyebrow">골프장 ${courses.length}곳 공항 이동시간</p><h2 id="near-airport-title">공항에서 가까운 골프장</h2></div><a class="text-link" href="/golf#airport-times">공항→골프장 시간표 전체 →</a></div>
      <ul class="near-row">${courses.filter((course) => course.image).sort((a, b) => driveMinMinutes(a.drive) - driveMinMinutes(b.drive)).slice(0, 10).map((course) => `<li><a href="/golf/${course.slug}.html"><img src="/assets/images/${course.image}" width="1200" height="800"${focusStyle(course.image)} loading="lazy" decoding="async" alt="${photoAlt(course)}">${aiBadge(course)}<span class="near-area">${escapeHtml(areaOf(course).name)}</span><strong>${escapeHtml(course.name)}</strong><em>✈ ${escapeHtml(airportShort(course))}에서 <b>${escapeHtml(course.drive)}</b></em></a></li>`).join("")}</ul>
      <p class="near-note">골프장마다 가장 가까운 공항에서 차로 걸리는 평소 교통 기준 시간입니다.</p>
    </div></section>
    ${homePlan()}
    <section class="hero-facts" aria-label="신짜오골프 안내 범위"><div class="shell">
        <!-- 12-03 21:3x 총괄(전체점검 1주차 2번): 홈 앞쪽에 무엇·요금 구성·운영 주체 한 문단. 금액 숫자 없이 "견적 때 안내", 법인 이름 대신 "현지 법인". -->
        <p class="home-define">신짜오골프는 베트남 현지 법인이 운영하는 여행 부킹 서비스입니다. 호치민을 중심으로 베트남 골프장 ${courses.length}곳의 티타임 예약과 공항·골프장 차량, 숙소를 한국어로 상담합니다. 요금은 골프장 그린피에 예약대행 수수료를 더한 구성이며, 정확한 금액은 날짜·인원을 받은 뒤 견적 때 안내합니다.</p>
        <ul class="fact-strip">
          <li><strong>${courses.length}곳</strong><span>베트남 골프장</span></li>
          <li><strong>${golfAreas.length}개 지역</strong><span>북부·중부·남부</span></li>
          <li><strong>공항 시간</strong><span>골프장마다 표시</span></li>
          <li><strong>한국어</strong><span>예약·차량·숙소 상담</span></li>
        </ul>
    </div></section>
    <section class="area-strip" aria-label="지역별 골프장">
      <div class="shell">
        <div class="section-heading"><div><p class="eyebrow">어디로 가시나요?</p><h2>지역을 고르면 골프장과 공항 시간이 바로 나옵니다</h2></div><a class="text-link" href="/golf">전체 보기 →</a></div>
        <div class="area-tiles">${golfAreas.map((area) => `<a class="area-tile" href="${areaHref(area)}" style="--tile-img:url('/assets/images/${area.image}')"><span class="area-tile-count">${courses.filter((course) => course.area === area.key).length}곳</span><strong>${escapeHtml(area.name)}</strong><em>✈ ${escapeHtml(area.airport.replace(/\s*\(.*\)$/, ""))} 기준</em></a>`).join("")}</div>
      </div>
    </section>
    <section class="signature" aria-labelledby="signature-title">
      <div class="shell">
        <div class="section-heading"><div><p class="eyebrow">대표 코스</p><h2 id="signature-title">한 번은 꼭 쳐봐야 할 베트남 대표 코스</h2></div><a class="text-link" href="/golf">${courses.length}곳 모두 보기 →</a></div>
        <div class="signature-grid">${["the-bluffs-grand-ho-tram", "hoiana-shores-golf-club", "montgomerie-links-vietnam", "kn-golf-links-cam-ranh", "ba-na-hills-golf-club", "dalat-at-1200"].map((slug, index) => { const course = courses.find((item) => item.slug === slug); const img = course.image?.startsWith("courses/") ? course.image : (course.gallery?.[0] || course.image); return `<a class="signature-card${index === 0 ? " is-feature" : ""}" href="/golf/${course.slug}.html" style="--card-img:url('/assets/images/${img}')"><span class="signature-region">${escapeHtml(areaOf(course).name)}</span><strong>${escapeHtml(course.name)}</strong><em>${escapeHtml(course.holes.split(" ")[0])} · 공항에서 ${escapeHtml(course.drive)}</em></a>`; }).join("")}</div>
        <p class="ranking-line">어느 골프장부터 볼지 고민이면 구글 후기 수와 평점으로 줄 세운 <a href="${rankingPath}">베트남 골프장 순위 TOP 10</a>을 먼저 보세요.</p>
      </div>
    </section>
    <!-- 12-27 SITE-FIX-1227-GOLF ㉤: 날짜·인원 고르는 칸은 맨 위 묶음 견적(#combo) 하나로 합침. 1분 상담 준비표는 뺌. -->
    <section class="section shell">
      <div class="section-heading"><div><p class="eyebrow">지역별 대표 골프장</p><h2>호치민부터 푸꾸옥까지, 공항 이동시간과 함께</h2></div><a class="text-link" href="/golf">전체 ${courses.length}곳 보기 →</a></div>
      <div class="course-grid">${featured.map((course) => courseCard(course, { price: false })).join("")}</div>
    </section>
    ${homeGolftel()}
    <section class="section shell">
      <div class="section-heading"><div><p class="eyebrow">예약 전에 읽어보세요</p><h2>베트남 골프 예약 가이드</h2></div><a class="text-link" href="/guide">가이드 전체 보기 →</a></div>
      <ul class="guide-list guide-list-home">${guideCategories.flatMap((category) => guides.filter((guide) => guide.category === category).slice(0, 2)).map((guide) => `<li><a href="/guide/${guide.slug}.html"><em>${guide.category}</em><strong>${escapeHtml(guide.title)}</strong><span>${escapeHtml(guide.sub)}</span></a></li>`).join("")}</ul>
      <div class="guide-jump"><a class="button button-quiet" href="/regions/hochiminh.html">호치민 골프장 예약·부킹</a>${topicHubs.map((hub) => `<a class="button button-quiet" href="${hub.path}">${escapeHtml(hub.title)}</a>`).join("")}</div>
    </section>
    <section class="section shell">
      <div class="section-heading"><div><p class="eyebrow">함께 준비하기</p><h2>숙소와 차량도 따로 찾지 마세요</h2></div><a class="text-link" href="/services">서비스 전체 보기 →</a></div>
      <div class="service-grid">${services.map((service) => `<article class="service-card"><img src="/assets/images/${service.image}" width="1200" height="700" loading="lazy" decoding="async" alt="${service.name} 상담"><div><h3>${service.name}</h3><p>${service.text}</p>${service.slug === "villa" || service.slug === "apartment" ? `<a class="text-link" href="${service.slug === "villa" ? poolvilla.villaList : poolvilla.apartmentList}" target="_blank" rel="noopener">${poolvilla.name}에서 ${service.name} 목록 보기 →</a><br>` : service.slug === "vehicle" ? `<a class="text-link" href="/rent">상황별 차량 보기 →</a>` : ""}</div></article>`).join("")}</div>
    </section>
    <section class="section process-section"><div class="shell"><div class="section-heading"><div><p class="eyebrow">진행 과정</p><h2>상담부터 바우처까지</h2></div></div><ol class="process-list"><li><span>01</span><strong>일정 상담</strong><p>날짜·인원·희망 지역을 확인합니다.</p></li><li><span>02</span><strong>가능 여부 확인</strong><p>골프장과 차량·숙소 일정을 확인합니다.</p></li><li><span>03</span><strong>예약 진행</strong><p>안내된 조건을 확인한 뒤 예약을 진행합니다.</p></li><li><span>04</span><strong>바우처 안내</strong><p>부킹 완료 후 필요한 내용을 전달합니다.</p></li></ol></div></section>
    <section class="ops-section" id="ops" aria-labelledby="ops-title"><div class="shell ops-inner">
      <figure class="ops-shot"><img src="/assets/images/ops/zalo-pickup.webp" alt="손님 전용 단톡방 실제 운영 화면(이름·사진·지도는 가림)" width="440" height="905" loading="lazy"><figcaption>실제 운영 화면(개인정보 가림)</figcaption></figure>
      <div class="ops-copy"><p class="eyebrow">실제 운영 화면</p><h2 id="ops-title">우리가 일하는 방식</h2>
        <ol class="ops-list"><li><strong>손님 한 팀마다 기사·숙소와 전용 단톡방</strong><span>담당 기사와 숙소 담당이 같은 방에서 손님 일정을 함께 챙깁니다.</span></li><li><strong>"왔어요?" 한마디에 기사가 실시간 위치 공유</strong><span>공항·숙소·골프장 어디서든 기사가 지금 어디쯤인지 바로 알려 드립니다.</span></li><li><strong>출발부터 귀국까지 한 방에서</strong><span>공항 픽업부터 숙소·골프장 이동, 귀국 샌딩까지 한 단톡방에서 안내합니다.</span></li></ol>
        <a class="button button-outline ops-btn-g" href="#plan">골프 일정 짜 보기 ↓</a></div></div></section><section class="section shell pay-guide-section" id="pricing" aria-labelledby="pricing-title"><div class="section-heading"><div><p class="eyebrow">요금과 결제</p><h2 id="pricing-title">요금 구성·결제·변경/취소, 견적 받는 법</h2></div><a class="text-link" href="/golf-price">가격 확인 가이드 →</a></div>${pricingGuideHtml({})}</section>
    <section class="section shell home-faq" id="faq" aria-labelledby="faq-title"><div class="section-heading"><div><p class="eyebrow">자주 묻는 질문</p><h2 id="faq-title">예약 전에 많이 묻는 질문</h2></div><a class="text-link" href="/faq.html">자주 묻는 질문 전체 보기 →</a></div><dl class="home-faq-list">${faqs.map(([question, answer]) => `<div><dt>${escapeHtml(question)}</dt><dd>${escapeHtml(answer)}</dd></div>`).join("")}</dl></section>
    <section class="cta-section cta-photo" id="home-cta" style="--hero-img:url('/assets/images/courses/golf-hoiana-shores-golf-club.webp')"><div class="shell cta-inner"><div><p class="eyebrow">날짜와 인원만 알려주세요</p><h2>베트남 어디든,<br>골프 일정부터 카톡으로 상담하세요</h2><p>골프장·티타임·공항 차량·숙소까지 한국어로 한 번에 맞춰 드립니다. 홈페이지에서는 결제하지 않습니다.</p></div><button class="button button-kakao button-lg js-consult" type="button" data-interest="베트남 골프 빠른 상담">카카오톡 예약 문의</button></div></section>`;
  return layout({
    title: "호치민 골프 예약 — 베트남 골프장 66곳 티타임·공항 픽업·숙소 | 신짜오골프",
    description: `탄손넛·롱탄·트윈도브 등 베트남 골프장 ${courses.length}곳의 티타임을 대신 잡고, 공항·골프장 차량과 숙소까지 한국어로 묶어 호치민 골프 예약 견적을 드립니다.`,
    pathname: "/",
    content: deferHomeBackgrounds(content),
    schema: [{ "@context": "https://schema.org", "@type": "FAQPage", "@id": `${site.siteUrl}/#faq`, mainEntity: faqs.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) }],
  });
}

function golfIndexPage() {
  const areaSections = golfAreas.map((area) => {
    const list = courses.filter((course) => course.area === area.key);
    if (!list.length) return "";
    return `<section class="area-section" id="area-${area.key}" data-area="${area.key}" aria-labelledby="area-${area.key}-title">
      <div class="area-head"><div><p class="eyebrow">${escapeHtml(area.airport)} 기준</p><h2 id="area-${area.key}-title">${escapeHtml(area.name)} 골프장 <span>${list.length}곳</span></h2><p>${escapeHtml(area.lead)}${area.board === "hochiminh" ? ` <a href="/regions/hochiminh.html">호치민 골프장 예약·부킹·그린피 비교 →</a>` : ""}</p></div><button class="button button-quiet js-consult" type="button" data-interest="${escapeHtml(area.name)} 골프장 추천 상담">${escapeHtml(area.name)} 상담</button></div>
      <div class="course-grid course-grid-wide">${list.map(courseCard).join("")}</div>${priceBasis(list)}
    </section>`;
  }).join("");
  const airportRows = golfAreas.flatMap((area) => courses.filter((course) => course.area === area.key).map((course) => `<tr><th scope="row"><a href="/golf/${course.slug}.html">${escapeHtml(course.name)}</a></th><td>${escapeHtml(area.name)}</td><td>${escapeHtml(airportShort(course))}</td><td><strong>${escapeHtml(course.drive)}</strong>${course.driveKm ? ` <small>(${escapeHtml(course.driveKm)})</small>` : ""}</td></tr>`)).join("");
  const content = `
    <section class="page-hero page-hero-photo" style="--hero-img:url('/assets/images/courses/golf-dragon-golf-links.webp')"><div class="shell"><p class="eyebrow">베트남 전역 골프</p><h1>베트남 골프 예약: 골프장 ${courses.length}곳 지역별 비교</h1><p>호치민·판티엣·하노이·하이퐁·하롱·다낭·나트랑·달랏·푸꾸옥 골프장 ${courses.length}곳을 지역별로 모았습니다. 골프장마다 가장 가까운 공항에서 차로 얼마나 걸리는지 함께 적었습니다.</p><div class="hero-x-actions"><button class="button button-kakao js-consult" type="button" data-interest="베트남 골프장 추천 상담">카톡으로 골프장 추천받기</button><a class="button button-glass" href="#airport-times">공항 이동시간표</a></div></div></section>
    <section class="section shell">
      <div class="filter-bar" role="group" aria-label="골프장 지역 필터">
        <button class="filter-button is-active" type="button" data-filter="all">전체 ${courses.length}</button>
        ${golfAreas.filter((area) => courses.some((course) => course.area === area.key)).map((area) => `<button class="filter-button" type="button" data-filter="${area.key}">${escapeHtml(area.name)} ${courses.filter((course) => course.area === area.key).length}</button>`).join("")}
      </div>
      <p class="ranking-line">어디부터 볼지 고민이면 구글 후기 수와 평점으로 줄 세운 <a href="${rankingPath}">베트남 골프장 순위 TOP 10</a>을 먼저 보세요.</p>
      <div id="course-list">${areaSections}</div>
    </section>
    <section class="section section-tint" id="airport-times"><div class="shell">
      <div class="section-heading"><div><p class="eyebrow">공항 → 골프장</p><h2>공항에서 골프장까지 걸리는 시간</h2></div></div>
      <div class="table-scroll"><table class="airport-table"><caption>평소 교통 기준 차량 이동 시간입니다. 출퇴근 시간·주말·비 오는 날에는 더 걸릴 수 있습니다.</caption><thead><tr><th scope="col">골프장</th><th scope="col">지역</th><th scope="col">가까운 공항</th><th scope="col">차량 시간</th></tr></thead><tbody>${airportRows}</tbody></table></div>
      <p class="muted">도착일 라운드는 입국 심사·짐 찾기 시간을 더해 티오프를 잡으세요. <a href="/blog/hochiminh-airport-fasttrack-golfbag-guide.html">공항 패스트트랙·골프백 안내</a></p>
    </div></section>
    <section class="notice-section"><div class="shell notice-grid"><strong>표시된 정보는 선택을 돕기 위한 안내입니다.</strong><p>티오프 가능 여부와 실제 조건은 날짜·인원에 따라 달라질 수 있으므로 상담 시 다시 확인합니다.</p><button class="button button-small js-consult" type="button" data-interest="골프장 가능 여부 확인">가능 여부 상담</button></div></section>`;
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "베트남 골프장 안내",
    itemListElement: courses.map((course, index) => ({ "@type": "ListItem", position: index + 1, url: `${site.siteUrl}/golf/${course.slug}.html`, name: course.name })),
  };
  return layout({
    title: `베트남 골프 예약: 골프장 ${courses.length}곳 지역별 비교 (호치민·하노이·다낭·나트랑·푸꾸옥)`,
    description: `베트남 골프장 ${courses.length}곳을 지역별로 비교하세요. 호치민·판티엣·하노이·하이퐁·하롱·다낭·나트랑·달랏·푸꾸옥 골프장과 공항에서 걸리는 차량 시간을 한국어로 안내하고 바로 상담합니다.`,
    pathname: "/golf",
    active: "golf",
    content,
    schema: [itemList],
  });
}

function courseTopicGuides(course) {
  const list = guides.filter((guide) => hubForCategory(guide.category) && coursesForGuide(guide, courses).includes(course));
  if (!list.length) return "";
  return `<h3>${escapeHtml(course.shortName)} 가격·예약·일정 글</h3><ul>${list.map((guide) => `<li><a href="/guide/${guide.slug}.html">${escapeHtml(hubForCategory(guide.category).label)} · ${escapeHtml(guide.title)}</a></li>`).join("")}</ul>`;
}

// 상세 쪽 "지역 글 모음" 링크: 붕따우 3곳은 붕따우 게시판, 나머지는 권역 이름 그대로. 섹션이 있는 게시판은 "골프장·글 모음".
function boardLink(course) {
  const board = regionBoards.find((item) => item.key === boardOf(course));
  if (!board) return `<a href="/regions">지역별 골프 글</a>`;
  const name = course.board ? board.name : areaOf(course).name;
  return `<a href="/regions/${board.key}.html">${escapeHtml(name)} ${board.sections ? "골프장·글 모음" : "골프 글 모음"}</a>`;
}

function courseGuideContent(course, guide) {
  if (!guide) throw new Error(`공식 출처 안내 누락: ${course.slug}`);
  const related = guide.related.map(file => {
    const post = file.startsWith("guide/")
      ? guides.find(item => `guide/${item.slug}.html` === file)
      : blogPosts.find(item => item.file === file);
    if (!post) throw new Error(`골프장 관련 글 누락: ${file}`);
    return `<li><a href="${relatedHref(file)}">${escapeHtml(post.title)}</a></li>`;
  }).join("");
  return `<section class="course-guide" aria-labelledby="course-guide-title">
    <h2 id="course-guide-title">${escapeHtml(course.shortName)} 예약 전에 알아둘 질문</h2>
    ${pageFaqs(course).map(([q, a]) => `<section><h3>${escapeHtml(q)}</h3><p>${escapeHtml(a)}</p></section>`).join("")}
    ${deepFacts(course) ? "<p>문의 접수는 예약 확정이나 최종 요금 안내가 아닙니다.</p>" : `<h3>같은 조건으로 견적을 받으려면</h3><p>이용일·인원·홀 수·희망 티타임을 먼저 맞추고, 그린피·캐디·카트·팁·식사·차량·대여 장비·세금과 취소 조건을 나눠 확인하세요. 문의 접수는 예약 확정이나 최종 요금 안내가 아닙니다.</p>`}
    ${courseTopicGuides(course)}
    <h3>예약 준비에 이어서 읽기</h3><ul>${related}</ul><p>${topicHubs.map((hub) => `<a href="${hub.path}">${escapeHtml(hub.title)}</a>`).join(" · ")} · ${courseVehicleLink(course)} · ${boardLink(course)} · <a href="/golf#airport-times">공항→골프장 시간표</a></p>
    <aside class="course-sources" aria-label="공식 출처"><h3>공식 출처</h3><p>자료 확인: <time datetime="${guide.checkedAt}">${guide.checkedAt}</time></p><ul>${guide.sources.map(([title, url]) => `<li>${url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(title)}</a>` : escapeHtml(title)}</li>`).join("")}</ul><p>${escapeHtml(guide.sourceNote || "공식 안내를 기준으로 골프장 이름과 코스 구성을 정리했습니다. 요금·티타임과 당일 운영·교통은 상담 때 그날 기준으로 확인해 드립니다.")}</p><a href="/source-policy.html">정보 출처 원칙</a></aside>
  </section>`;
}

// 키워드 지도(07, 2026-11-20) 골프장 칸 10곳 + 지역 칸 키워드 5곳: 검색어로 쓰는 골프장 이름과 "글 안 섹션"(가격·예약·코스·위치)을 더한다.
// 후기 섹션은 실제 후기가 없어 만들지 않는다. 금액 숫자와 요금 안내 문장(pricing-guide)은 위 요금 요약과 겹치지 않게 쓴다.
// 키워드 쪽 제목을 따로 정하는 곳(11-21 골프 키워드 맞춤표): 손님 검색어("탄손녓 골프장 가는 법")를 제목 앞에 둔다.
// 12-19 총괄 TITLE-A-18: 제목엔 가격인데 쪽에 금액이 없는 골프장 → 제목만 "요금 구성"(본문·가격 그대로)
const priceTitleA = new Set(["montgomerie-links-vietnam", "ba-na-hills-golf-club", "vinpearl-golf-nha-trang", "dalat-palace-golf-club", "vinpearl-golf-phu-quoc"]);
const keywordTitles = {
  // 12-26 검색 노출 창(네이버순위_1226.md 5번): 네이버 상위 글이 쓰는 "투득CC·베트남CC 투득"을 함께.
  "thu-duc-country-club": "투득 골프장 가격·예약 — 투득CC(베트남CC 투득) 위치·공항 이동 안내",
  "tan-son-nhat-golf-course": "탄손넛 골프장 가격·예약·코스 안내 (탄손녓 골프코스, 공항에서 10~20분)", // 12-03 총괄 SEO 4번: '가는 법'은 /guide/tan-son-nhat-golf-course-how-to-get-there.html 몫으로 나눔
  // 11-28 서치콘솔: 'at-1200'·'at 1200' 검색에 6위로 노출되는데 클릭 0 → 손님이 치는 영문 표기를 제목 앞에 둔다.
  "dalat-at-1200": "달랏 AT 1200 골프장 예약 — 리엔크엉 공항에서 가장 가까운 18홀", // 11-30 SEO 9번: 검색결과 잘림(68자) → 영문 괄호 뺌
  // 11-29 서치콘솔: '레전드힐 골프장'(10위)·'하노이 레전드힐 골프장'(5위) 노출인데 클릭 0 → 손님 검색어를 제목 앞에 둔다.
  "legend-hill-country-club": "하노이 레전드힐 골프장 예약 — 노이바이 공항 25~40분, 니클라우스 18홀", // 11-30 SEO 9번: 75자 → 줄임
  // 12-04 1위 대비: 서치콘솔 12-01·12-02 'sam tuyen lam golf' 16위 노출·클릭 0, 네이버 '삼투엔람 골프장' 상위 제목은 한글+영문 이름(SAM Tuyen Lam)·18홀 → 영문 이름을 제목에 넣고 공항 시간·18홀을 다른 상세와 같은 꼴로.
  "sam-tuyen-lam-golf": "삼투엔람 골프장(SAM Tuyen Lam) 예약·요금 구성 — 리엔크엉 공항 30~40분 18홀",
  // 12-04 서치콘솔 28일: 롱탄 쪽 노출 7·클릭 0·48위, 검색어 '롱 탄 골프 클럽' 68위 / 네이버 '롱탄 골프장' 1쪽에 우리 0 → 손님 표기 둘 다 제목 앞에.
  "long-thanh-golf-club": "롱탄 골프장 예약·그린피 — 롱 탄 골프 클럽(Long Thanh Golf Club) 36홀, 공항 45~70분",
  // 12-04 총괄 16:04 유입 몰기: 쇼츠 상위 5편(치린CC 989회·호짬 더블러프 약 1,000회)에서 손님이 쓰는 이름을 제목 앞에.
  "chi-linh-golf": "치린CC(찌린 스타 골프) 예약 — 하노이에서 하롱 가는 길 27홀, 깟비 공항 60~80분",
  "the-bluffs-grand-ho-tram": "호짬 더 블러프스 골프장 예약·가격 — 바다 옆 링크스 18홀, 공항 2시간~2시간 30분",
  // 12-21 총괄 검색 고침(글계획 12-19): 서치콘솔 '땀따오' 표기·'kn golf links cam ranh' 영문 검색에 9~26위로 걸린 쪽 → 손님이 치는 표기를 제목에 함께.
  "tam-dao-golf": "땀다오(땀따오) 골프장 예약·위치·공항 이동시간 안내",
  "kn-golf-links-cam-ranh": "KN 골프 링크스 깜란(KN Golf Links Cam Ranh) 예약·위치·공항 이동시간 안내",
};
// 같은 이유로 설명도 따로 정하는 곳(검색 결과에 굵게 뜨는 표기·손님이 얻는 것 먼저).
const keywordDescriptions = {
  "tam-dao-golf": "땀다오(땀따오) 골프장, 땀다오 골프 리조트(Tam Dao Golf & Resort) 위치·규모와 노이바이 국제공항에서 차량 약 50~70분 이동 정보, 한국어 골프 일정 상담 안내.",
  "long-thanh-golf-club": "롱탄 골프장(롱 탄 골프 클럽, Long Thanh Golf Club) 36홀의 그린피 구성(그린피+예약대행 수수료)과 예약 방법, 떤선녓 국제공항에서 차량 약 45~70분 이동을 한국어로 안내합니다.",
  // 12-03 총괄 SEO 4번: 표기를 서치콘솔 노출이 있는 '호짬'(호짬 골프장 노출, 호트람 0)과 사이트 다수 '블러프스'로 통일 → 옛 표기는 설명에 한 번만 병기
  "the-bluffs-grand-ho-tram": "붕따우 더 블러프스 골프장(더 블러프스 그랜드 호짬·호트람, The Bluffs Grand Ho Tram) 위치·규모(18홀)와 떤선녓 국제공항에서 약 2시간~2시간 30분 이동, 요금 구성(그린피+예약대행 수수료)과 예약 방법을 한국어로 안내합니다.",
  "tan-son-nhat-golf-course": "탄손넛 골프장(탄손녓 골프코스, Tan Son Nhat Golf Course) 위치·규모(36홀)와 떤선녓 국제공항에서 약 10~20분 이동, 요금 구성(그린피+예약대행 수수료)과 예약 방법을 한국어로 안내합니다.",
  "dalat-at-1200": "더 달랏 앳 1200(The Dalat at 1200, AT1200) 골프장을 한국어로 예약합니다. 리엔크엉 공항에서 가장 가까운 해발 1,200m 18홀이라 도착일·출국일 라운드에 맞추기 좋습니다. 카톡으로 날짜·인원만 보내면 가능한 티타임과 견적서를 드립니다.",
  "legend-hill-country-club": "하노이 레전드힐 골프장(Legend Hill Country Club)을 한국어로 예약합니다. 노이바이 공항에서 차량 25~40분, 2015년 문을 연 베트남 첫 니클라우스 디자인 18홀이라 도착일·출국일 라운드에 맞추기 좋습니다. 카톡으로 날짜·인원을 보내면 티타임과 견적서를 드립니다.",
};
const keywordCourses = {
  "vinpearl-golf-nha-trang": "빈펄 나트랑 골프장",
  "montgomerie-links-vietnam": "다낭 몽고메리 골프장",
  "long-thanh-golf-club": "롱탄 골프클럽", // 11-21 검색 맞춤(블로그·검색 창): 손님 검색어 "롱탄 골프클럽"
  "ba-na-hills-golf-club": "바나힐 골프장",
  "sam-tuyen-lam-golf": "삼투엔람 골프장",
  "song-be-golf-resort": "송베 골프장",
  "tan-son-nhat-golf-course": "탄손넛 골프장", // 11-30 총괄 SEO 4번: 서치콘솔 28일 검색어는 "탄손넛 골프장"(탄손녓 0)·사이트 표기도 탄손넛 → 탄손넛으로 통일, 탄손녓은 제목 괄호에 한 번만
  "thu-duc-country-club": "투득 골프장",
  "twin-doves-golf-club": "트윈도브 골프장", // 11-21: 손님 검색어는 "트윈도브"(스 없음)
  "leman-golf-club": "빈펄 레만 골프장",
  // 2026-11-20 보류 해제: 지역 칸(달랏·붕따우·푸꾸옥 골프) 키워드지만 기존 골프장 쪽에 넣는 9개 키워드(삼투엔람 "달랏 삼 골프장"은 위 대상).
  "dalat-at-1200": "달랏 1200 골프장",
  "dalat-palace-golf-club": "달랏 팰리스 골프장",
  "sonadezi-chau-duc-golf": "붕따우 쩌우득 골프장",
  "vung-tau-paradise-golf": "붕따우 파라다이스 골프장",
  "vinpearl-golf-phu-quoc": "빈펄 푸꾸옥 골프장",
  // 2026-11-20 보류 없는 골프장 칸 중 빠져 있던 곳(키워드지도 "붕따우 더 블러프스 골프장").
  "the-bluffs-grand-ho-tram": "붕따우 더 블러프스 골프장",
};

// 12-26 총괄: 대표 골프장 쪽은 공통 문장을 줄이고 그 골프장 사실로 채운다(course-facts.mjs의 deep). 요금·묶음 견적의 정해진 문장은 그대로 둔다.
const deepFacts = (course) => (courseFacts[course.slug]?.deep ? courseFacts[course.slug] : null);
const pageFaqs = (course) => {
  const deep = deepFacts(course);
  return deep ? [...deep.asks, ...courseFaqs(course).filter(([question]) => !/까지 얼마나 걸리나요\?$/.test(question))] : courseFaqs(course);
};
function courseKeywordSections(course) {
  const keyword = keywordCourses[course.slug];
  if (!keyword) return "";
  const deep = deepFacts(course);
  if (deep) {
    return `<section class="course-guide course-keyword" aria-labelledby="course-keyword-title">
    <h2 id="course-keyword-title">${escapeHtml(keyword)} 가격·예약·코스 안내</h2>
    <h3>${escapeHtml(keyword)} 가격 안내</h3><p>${escapeHtml(deep.priceNote)}</p>
    <h3>${escapeHtml(keyword)} 예약 방법</h3><p>${escapeHtml(deep.bookNote)} ${escapeHtml(pricing.howTo)}</p>
    <h3>${escapeHtml(keyword)} 코스·위치</h3><ul><li>규모: ${escapeHtml(course.holes)}</li><li>위치: ${escapeHtml(deep.placeNote)}</li></ul>
  </section>`;
  }
  const board = regionBoards.find((item) => item.key === boardOf(course));
  const airport = course.airport || areaOf(course).airport;
  return `<section class="course-guide course-keyword" aria-labelledby="course-keyword-title">
    <h2 id="course-keyword-title">${escapeHtml(keyword)} 가격·예약·코스 안내</h2>
    <h3>${escapeHtml(keyword)} 가격 안내</h3><p>${escapeHtml(course.shortName)} 요금 구성과 결제·변경/취소 조건은 위 요금 안내에 정리했습니다. 금액은 이용일·인원·홀 수·티타임을 받은 뒤 견적서로 안내합니다. 골프장마다 확인할 항목은 <a href="/golf-price">골프장별 가격 글 모음</a>에 있습니다.</p>
    <h3>${escapeHtml(keyword)} 예약 방법</h3><ol><li>날짜·인원·홀 수·희망 티타임을 카카오톡으로 보냅니다.</li><li>가능한 티타임과 포함 조건, 견적을 확인합니다.</li><li>입금 후 예약이 확정되면 바우처를 받습니다.</li></ol><p>${escapeHtml(pricing.howTo)} 티오프 가능 시간과 휴장 여부는 날짜마다 달라 상담 때 그날 기준으로 확인합니다. <a href="/golf-booking">예약 방법 글 모음</a></p>
    <h3>${escapeHtml(keyword)} 코스·위치</h3><ul><li>골프장: ${escapeHtml(course.name)} (${escapeHtml(course.englishName)})</li><li>위치: ${escapeHtml(course.location)}</li><li>규모: ${escapeHtml(course.holes)}</li><li>공항 이동: ${escapeHtml(airport)}에서 약 ${escapeHtml(course.drive)}${course.driveKm ? ` (${escapeHtml(course.driveKm)})` : ""}, 평소 교통 기준</li></ul>${board?.sections ? `<p>같은 지역 골프장과 이동시간은 <a href="/regions/${board.key}.html">${escapeHtml(board.name)} 골프장 안내</a>에서 비교할 수 있습니다.</p>` : ""}
  </section>`;
}

// 골프 + 숙소 + 차량 묶음 견적(2026-11-20 차별화 ③): 호치민권 골프장 상세에만 넣는다.
// 숙소는 자매 사이트 호치민풀빌라(호치민 숙소)라서 다른 지역에는 넣지 않는다. 금액 숫자·답변 시간 숫자는 쓰지 않는다.
const golfComboPath = "/go/golf-combo";
const golfComboAreas = ["hcm"];
// 빠른 견적 카드(2026-11-21 총괄 승인, 예약 흐름 기능표): 날짜·인원 칩 → 골프장 이름이 든 요약을 복사하고 /go/quick-golf로 카톡을 연다.
// 기존 카톡·견적 단추는 그대로 두고 첫 화면 아래에 더한다. 요금 숫자 없음. 도착일 라운드는 공항 최대 이동시간으로 계산한 추정.
const driveMaxMinutes = (drive = "") => { const last = drive.split("~").pop(); const h = last.match(/(\d+)\s*시간/); const m = last.match(/(\d+)\s*분/); return (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0); };
function quickQuoteCard(course) {
  const others = courses.filter((item) => item.area === course.area && item.slug !== course.slug).length;
  const chip = (attrs, label) => `<button type="button" class="qq-chip" aria-pressed="false" ${attrs}>${label}</button>`;
  return `
    <section class="quick-quote shell" id="quick-quote" aria-labelledby="qq-title" data-qq-site="golf" data-name="${escapeHtml(course.name)}" data-slug="${course.slug}" data-drive-max="${driveMaxMinutes(course.drive)}" data-airport="${escapeHtml(airportShort(course))}">
      <div class="qq-head"><p class="eyebrow">빠른 견적</p><h2 id="qq-title">날짜·인원을 골라 카톡으로 견적 요청</h2><p>로그인·결제 없이 ${escapeHtml(course.shortName)} 이름이 들어간 요약이 복사됩니다. 카톡에 붙여넣고 직접 보내 주세요.</p></div>
      <fieldset class="qq-group" data-qq="date"><legend>날짜</legend><div class="qq-chips">${chip('data-date="sat0"', "이번 주 토")}${chip('data-date="sun0"', "이번 주 일")}${chip('data-date="sat1"', "다음 주 토")}${chip("data-date-pick", "직접 고르기")}</div><input class="qq-input qq-date" type="date" hidden aria-label="날짜 직접 고르기"></fieldset>
      <fieldset class="qq-group" data-qq="people"><legend>인원</legend><div class="qq-chips">${[2, 3, 4, 8].map((n) => chip(`data-people="${n}"`, `${n}명`)).join("")}${chip("data-people-pick", "직접")}</div><input class="qq-input qq-people" type="number" min="1" max="60" inputmode="numeric" placeholder="인원 수" hidden aria-label="인원 직접 입력"></fieldset>
      <fieldset class="qq-group" data-qq="holes"><legend>홀 <small>(선택)</small></legend><div class="qq-chips">${["18홀", "27홀", "36홀"].map((h) => chip(`data-holes="${h}"`, h)).join("")}</div></fieldset>
      <fieldset class="qq-group" data-qq="extra"><legend>같이 견적 <small>(선택)</small></legend><div class="qq-chips">${chip('data-extra="숙소(풀빌라·아파트)"', "숙소")}${chip('data-extra="차량(공항·골프장)"', "차량")}${course.area === "hcm" ? chip('data-extra="골프채 대여(세트 번호는 상담)"', "골프채 대여") : ""}${others ? chip('data-extra="같은 지역 2라운드 후보"', "2라운드 후보") : ""}${chip("data-arrival", "도착일에 라운드")}</div>
        <div class="qq-arrival" hidden><label>항공 도착 시각 <input class="qq-input qq-time" type="time"></label><p class="qq-arrival-result" aria-live="polite"></p></div></fieldset>
      <button class="button button-kakao button-lg qq-send" type="button">카톡으로 견적 받기</button>
      <button class="qq-trip-add" type="button">＋ 일정에 담고 다른 골프장도 고르기</button>
      <p class="qq-status" role="status" aria-live="polite"></p>
      <textarea class="qq-fallback" readonly hidden aria-label="견적 요청 요약"></textarea>
      <p class="qq-note">예약 가능 여부·티오프·요금은 상담 때 확인합니다. 누르면 요약이 복사되고 카톡이 열립니다 — 붙여넣고 보내 주세요.</p>${course.area === "hcm" ? '<p class="qq-note qq-club">골프백 없이 오시나요? <a href="/club-rental">골프채 대여 추가 — 남성용 4세트·볼·티 서비스 →</a></p>' : ""}
    </section>`;
}

function courseStayCombo(course) {
  if (!golfComboAreas.includes(course.area)) return "";
  const airport = course.airport || areaOf(course).airport;
  const deep = deepFacts(course);
  if (deep) return `<section class="section shell stay-combo" id="stay-combo" aria-labelledby="stay-combo-title"><div class="stay-combo-box"><p class="eyebrow">골프 + 숙소 + 차량</p><h2 id="stay-combo-title">${escapeHtml(course.shortName)} 일정에 숙소와 차량 맞추기</h2><p>${escapeHtml(deep.stay)}</p><p>공항에서 차량 약 ${escapeHtml(course.drive)}. 차량은 기본으로 넣어 드리고 필요 없으면 빼 드립니다. ${pricing.reply}</p><p class="stay-combo-links"><a href="${poolvilla.villaList}" target="_blank" rel="noopener">${poolvilla.villaRooms} 풀빌라 목록 →</a><a href="${poolvilla.apartmentList}" target="_blank" rel="noopener">아파트 목록 →</a><a href="${golfRentPath(course)}">이 골프장까지 차량 →</a></p></div></section>`;
  return `<section class="section shell stay-combo" id="stay-combo" aria-labelledby="stay-combo-title"><div class="stay-combo-box"><p class="eyebrow">골프 + 숙소 + 차량</p><h2 id="stay-combo-title">${escapeHtml(course.shortName)} 일정, 숙소·차량까지 한 번에 견적</h2><p>골프·숙소·차량(공항·골프장 이동)을 함께 견적 드립니다. 차량은 기본으로 넣어 드리고 필요 없으면 빼 드립니다. 날짜와 인원을 보내 주시면 한 장의 견적으로 묶어 안내합니다.</p><dl class="stay-combo-list"><div><dt>숙소</dt><dd>자매 사이트 ${poolvilla.name}에서 ${poolvilla.villaRooms} 풀빌라를 룸 수로 골라 볼 수 있습니다.<span class="stay-combo-links"><a href="${poolvilla.villaList}" target="_blank" rel="noopener">룸 수별 풀빌라 목록 →</a><a href="https://hochiminhpoolvilla.com/collection/hochiminh-golf-near-pool-villa.html" target="_blank" rel="noopener">골프장 가까운 호치민 풀빌라 →</a><a href="${poolvilla.apartmentList}" target="_blank" rel="noopener">아파트 목록 →</a></span></dd></div><div><dt>이동</dt><dd>${escapeHtml(airport)}에서 ${escapeHtml(course.name)}까지 차량 약 ${escapeHtml(course.drive)}${course.driveKm ? ` (${escapeHtml(course.driveKm)})` : ""}, 평소 교통 기준입니다. 공항 픽업·샌딩과 숙소·골프장 왕복 차량을 인원과 골프백 수에 맞춰 함께 예약할 수 있습니다.<span class="stay-combo-links"><a href="${golfRentPath(course)}">이 골프장까지 차량 →</a><a href="/rent">상황별 차량 보기 →</a></span></dd></div><div><dt>견적</dt><dd>카카오톡에 날짜·인원·희망 룸 수를 보내 주세요. ${pricing.reply}</dd></div></dl></div></section>`;
}

const cancelPolicyFull = "<div class=\"cancel-policy\" id=\"cancel-policy\"><h3>취소·환불 규정</h3><table class=\"cancel-table\"><thead><tr><th scope=\"col\">취소 시점</th><th scope=\"col\">환불</th></tr></thead><tbody><tr><th scope=\"row\">이용일 31일 전까지</th><td>전액 환불</td></tr><tr><th scope=\"row\">21~30일 전</th><td>10% 공제</td></tr><tr><th scope=\"row\">11~20일 전</th><td>30% 공제</td></tr><tr><th scope=\"row\">6~10일 전</th><td>50% 공제</td></tr><tr><th scope=\"row\">5일 이내(당일 포함)</th><td>100% 공제(환불 없음)</td></tr></tbody></table><p class=\"cancel-note\">날짜는 이용일(라운드·체크인·차량 이용일) 기준입니다. 취소는 카톡으로 말씀해 주세요.</p></div>";
const cancelPolicyMini = "<details class=\"cancel-policy cancel-mini\"><summary>취소·환불 규정 보기</summary><table class=\"cancel-table\"><thead><tr><th scope=\"col\">취소 시점</th><th scope=\"col\">환불</th></tr></thead><tbody><tr><th scope=\"row\">이용일 31일 전까지</th><td>전액 환불</td></tr><tr><th scope=\"row\">21~30일 전</th><td>10% 공제</td></tr><tr><th scope=\"row\">11~20일 전</th><td>30% 공제</td></tr><tr><th scope=\"row\">6~10일 전</th><td>50% 공제</td></tr><tr><th scope=\"row\">5일 이내(당일 포함)</th><td>100% 공제(환불 없음)</td></tr></tbody></table><p class=\"cancel-note\">날짜는 이용일(라운드·체크인·차량 이용일) 기준입니다. 취소는 카톡으로 말씀해 주세요.</p></details>";

function courseBookingSteps(course) {
  const steps = [
    ["카톡으로 날짜·인원", "아래 단추를 누르면 골프장 이름이 들어간 글이 준비됩니다. 날짜·인원·희망 티오프 시간만 이어서 보내 주세요."],
    ["견적 한 장", "골프장에 티오프 가능 여부를 확인하고, 골프·숙소·차량을 한 장의 견적으로 보내 드립니다. 견적은 무료입니다."],
    ["영문 성함·입금", "진행하실 분 영문 성함을 받고 입금 안내를 드립니다. 입금이 확인되면 골프장에 예약합니다."],
    ["확정·바우처", "예약이 확정되면 바우처를 카톡으로 보내 드립니다. 도착 뒤에는 손님 단톡방에서 기사와 바로 연락합니다."],
  ];
  const oneTap = escapeHtml(`[신짜오골프] ${course.name} 견적 문의
날짜·인원·티오프 희망 시간은 이어서 알려 드릴게요.`);
  return `<section class="section shell booking-steps" aria-labelledby="booking-steps-title"><p class="eyebrow">예약 순서</p><h2 id="booking-steps-title">${escapeHtml(course.shortName)} 예약은 이렇게 진행됩니다</h2><ol class="booking-steps-list">${steps.map(([t, d], i) => `<li><span class="booking-step-no">${i + 1}</span><strong>${t}</strong>${deepFacts(course) ? "" : `<p>${d}</p>`}</li>`).join("")}</ol>${deepFacts(course) ? "" : `<dl class="booking-notes"><div><dt>캐디팁</dt><dd>손님이 캐디에게 직접 드리는 돈이라 견적 총액에 넣지 않습니다. 대략 금액은 견적서 참고비용 칸에 적어 드립니다.</dd></div><div><dt>현장 결제</dt><dd>현장에서 내실 것은 견적서에 적힌 항목뿐입니다.</dd></div><div><dt>티타임</dt><dd>골프장 사정으로 바뀔 수 있고, 바뀌면 바로 카톡으로 알려 드립니다.</dd></div></dl>`}${cancelPolicyFull}<a class="button button-kakao button-lg" href="/go/quick-golf?from=${course.slug}" data-one-tap="${oneTap}">💬 이 골프장 1월 티타임·견적 카톡</a></section>`;
}

// 라운드 전 체크 4가지(2026-11-27 총괄 42차: 1위 '골프장 체크 사항'·'여권/비자' 따라잡기). 조인·우천은 site-faq.json 답과 같은 사실, 비자는 공식 사이트 재확인 문구.
const DAY_CHECKS = [
  ["👥 조인 라운드", "한 팀이 4명이라 2~3명이면 빈자리에 다른 분이 함께 칠 수 있고, 조인 상대는 골프장이 그날 배정합니다. 둘이서만 치고 싶으면 첫 문의에 \"2인 단독 희망\"이라고 적어 주세요.", "/blog/hochiminh-golf-solo-booking.html", "호치민 골프 조인 규정"],
  ["👕 복장", "카라 있는 셔츠가 무난합니다. 반바지 길이·벨트, 골프화 스파이크 기준은 골프장마다 달라 예약이 정해지면 그 골프장 기준으로 함께 확인해 드립니다.", "/blog/hochiminh-golf-clothing-guide.html", "복장·골프화 확인법"],
  ["🌧 비 오는 날", "비가 와도 자동 취소로 단정할 수 없고 골프장의 운영 판단을 따릅니다. 중단되면 마친 홀 수와 중단 시각을 현장 안내와 함께 기록해 두세요.", "/blog/vietnam-golf-rain-delay-resume-condition-check.html", "우천 중단·재개 기준"],
  ["🛂 입국 서류", "한국 여권은 무비자로 최대 45일 머물 수 있고, 입국 때 여권 남은 기간이 6개월 이상이어야 합니다. 더 머물면 전자비자(최대 90일)를 베트남 정부 공식 사이트에서만 신청하세요. 규정은 바뀔 수 있어 출발 전 공식 안내를 다시 확인하세요.", "https://evisa.gov.vn/", "전자비자 공식 사이트"],
];
function courseDayCheck(course) {
  if (deepFacts(course)) return `<section class="section shell day-check"><p>더 읽기: ${DAY_CHECKS.map(([, , href, label]) => `<a class="text-link" href="${href}"${href.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${label}</a>`).join(" · ")}</p></section>`;
  return `<section class="section shell day-check" aria-labelledby="day-check-title"><p class="eyebrow">라운드 전에 확인</p><h2 id="day-check-title">${escapeHtml(course.shortName)} 가기 전 체크 4가지</h2><ul class="day-check-list">${DAY_CHECKS.map(([t, d, href, label]) => `<li><strong>${t}</strong><p>${escapeHtml(d)}</p><a class="text-link" href="${href}"${href.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${label} →</a></li>`).join("")}</ul></section>`;
}

// 12월 티타임 카톡(2026-11-23 대표님 "골프도 문의 더 늘리게 해"): 상세 첫 화면 바로 아래 큰 단추 + 성수기 한 줄(가격 숫자 없음).
// 12/26·27 주말 오전 티타임 한 줄(11-26 총괄 결정, 8곳 표는 블로그 몫): 호치민 쪽 골프장 상세·/regions/hochiminh.html. 12-28 0시(베트남) 뒤에는 site.js가 숨김.
// 12-03 전체점검 1주차 8번: 실제 마감 여부는 확인 못 한 문장이라 "일찍 마감" 단정 → "빨리 찰 수 있어요"로 약하게.
// 12-15 총괄(형님 「하노이 호치민을 먼저」): 하노이 쪽 첫 화면에 실제 문의 경로 — 보낼 것 4가지 + 카톡(/go/quick-golf?from=hanoi). 다른 지역 쪽은 그대로.
// 총괄 12-15 Codex 1889: 요청서·카톡 단추 바로 앞에 늘 보이는 안내 한 줄.
const kakaoPasteNote = `<p class="kakao-paste-note">카톡이 열리면 요청 내용을 붙여넣고 보내 주세요. 예약 확정은 담당자 답변에서 확인해 주세요.</p>`;
// 12-27 대표님 18:38(SITE-FIX-1227-GOLF ㉡): 하노이·다낭·나트랑·푸꾸옥 첫 화면 단추는 복사되는 내용이 없어 '붙여넣고'가 맞지 않음 → 보낼 한 줄 예시.
const kakaoOneLineNote = (place) => `<p class="kakao-paste-note">카톡이 열리면 이렇게 한 줄만 보내 주세요 → 1월 20일 / 4명 / ${place} 2라운드. 예약 확정은 담당자 답변에서 확인해 주세요.</p>`;
const hanoiSendBox = `<div class="region-send-card"><p class="region-send-title">하노이 문의 때 보낼 것</p><ul><li>날짜</li><li>인원</li><li>골프장 희망(또는 “추천”)</li><li>숙소 희망</li></ul>${kakaoOneLineNote("하노이")}<a class="button button-kakao" href="/go/quick-golf?from=hanoi">카톡으로 하노이 문의하기</a><p class="region-send-more"><a href="#hanoi-quote">노이바이 공항 픽업·패스트트랙·차량도 견적 →</a></p></div>`;
// 12-15 총괄 범위(견적·영업 하노이_견적가능표 6절): 골프장 12곳(반찌 제외)·노이바이 픽업·샌딩·하노이 패스트트랙·차량 1일 대여. 숙소는 문의 시 확인, 금액 숫자 0.
const hanoiQuoteSlugs = ["sky-lake-golf", "long-bien-golf-course", "phoenix-golf-resort", "brg-kings-island", "hilltop-valley-golf", "hanoi-golf-club", "legend-hill-country-club", "heron-lake-golf", "chi-linh-golf", "thanh-lanh-valley-golf", "tam-dao-golf", "dai-lai-golf"];
function hanoiQuoteSection() {
  const list = hanoiQuoteSlugs.map((slug) => courses.find((course) => course.slug === slug));
  if (list.some((course) => !course)) throw new Error("하노이 견적 가능 골프장 slug가 courses에 없습니다.");
  const links = list.map((course) => `<a href="/golf/${course.slug}.html">${escapeHtml(course.name)}</a>`).join(" · ");
  return `<section class="guide-group hanoi-quote-card" id="hanoi-quote" aria-labelledby="hanoi-quote-title"><h2 id="hanoi-quote-title">카톡으로 바로 견적 받는 하노이 일정</h2><div class="hq-list"><article><h3>골프장 ${list.length}곳</h3><p>${links}</p><p class="hq-note">다른 하노이·근교 골프장은 문의 시 가능 여부를 확인합니다.</p></article><article><h3>노이바이 공항 픽업·샌딩</h3><p><b>보낼 것</b> 편명 · 도착일과 현지 시각 · 인원 · 숙소명 · 캐리어와 골프백 개수</p><a class="button button-kakao" href="/go/airport-pickup?from=hanoi">카톡으로 노이바이 픽업 문의</a></article><article><h3>하노이 공항 패스트트랙</h3><p>입국·출국 모두 견적합니다. 차량 없이 패스트트랙만 필요하면 “패스트트랙만”이라고 적어 보내 주세요.</p></article><article><h3>차량 1일 대여</h3><p>골프장·시내 이동 차량을 하루 단위로 견적합니다. 날짜·인원·골프백 수를 보내 주세요.</p></article><article><h3>숙소</h3><p>하노이 숙소는 고정 가격이 없어 문의 시 확인합니다.</p></article></div><p class="hq-note">요금은 날짜·인원·차량에 따라 달라 견적으로 안내합니다. 홈페이지에서는 결제하지 않습니다.</p></section>`;
}
// 12-27 대표님 18:38(SITE-FIX-1227-GOLF ㉣): 지난 12월 문구(12/26·27 주말·연말)를 1월 문구로. 2027-02-01 0시(베트남) 뒤에는 site.js가 숨김.
const xmasWeekendLine = `<p class="dec-hot" data-hide-after="2027-02-01T00:00:00+07:00">1월 주말 오전 티타임은 빨리 찰 수 있어요 — 날짜 정해지면 먼저 카톡</p>`;
// 다낭·나트랑·중부는 우기 끝자락이라 "건기" 말을 뺀다(다낭 12월 평균 비 215mm·18일, climatestotravel.com).
const decemberRainyAreas = ["danang", "nhatrang", "central"];
function decemberCta(course) {
  const oneTap = escapeHtml(`[신짜오골프] ${course.name} 1월 티타임·견적 문의\n날짜·인원·티오프 희망 시간은 이어서 알려 드릴게요.`);
  return `<section class="shell dec-cta" aria-label="1월 티타임 문의"><p class="dec-cta-line">${decemberRainyAreas.includes(course.area) ? "1월 주말 티타임은" : "1월은 건기 성수기라 주말 티타임이"} 먼저 찹니다. 원하는 날짜가 있으면 빨리 알려 주세요.</p><a class="text-link dec-cta-link" href="#booking-steps-title">예약 순서와 견적 문의 보기 ↓</a></section>`;
}

// 12-10 대표님 "빼라"(총괄 10:2x): 골프 사이트 → 베트남밤(밤문화) 링크 전부 뺌. 골프장 저녁 칸·홈 칸·칩·렌트/가이드 목록 링크 삭제.

// 골프텔·리조트 코스(2026-11-27 총괄 42차: 1위 '골프텔 BEST' 따라잡기). course-info.json 시설에 '숙박(골프텔·리조트)'가 있는 골프장만, 지역 순서대로. 가격은 넣지 않는다.
function homeGolftel() {
  const list = golfAreas.flatMap((area) => courses.filter((course) => course.area === area.key && infoOf(course)?.facilities?.includes("숙박(골프텔·리조트)")));
  if (!list.length) return "";
  return `<section class="section shell home-golftel" id="golftel" aria-labelledby="home-golftel-title"><div class="section-heading"><div><p class="eyebrow">골프텔·리조트</p><h2 id="home-golftel-title">골프장 안에서 자고 바로 치는 코스 ${list.length}곳</h2></div><a class="text-link" href="/golf">전체 골프장 보기 →</a></div><p class="home-golftel-lead">코스 안이나 바로 옆에 골프텔·리조트가 있는 골프장입니다. 이동 없이 이틀 연속 라운드하거나 아침 첫 티타임을 잡기 좋습니다. 객실 종류와 가능한 날짜는 날짜·인원으로 확인해 드립니다.</p><ul class="golftel-list">${list.map((course) => `<li><a href="/golf/${course.slug}.html"><span class="golftel-thumb">${courseVisual(course, "course-plate-card")}</span><span class="golftel-text"><strong>${escapeHtml(course.shortName)}</strong><small>${escapeHtml(areaOf(course).name)} · ✈ 공항 ${escapeHtml(course.drive)}</small></span></a></li>`).join("")}</ul></section>`;
}

// 골프 일정 바로 짜기(2026-11-27 총괄 42차: 1위와 동점에서 이기는 '우리만 있는 기능'). 지역·라운드 수·인원·첫 날짜를 누르면
// 그 지역 골프장으로 날짜별 조합을 바로 보여 주고, 한 번 누르면 그 일정이 든 글을 복사해 카톡(/go/quick-golf?from=plan)으로 간다.
// 가격은 넣지 않는다(가격 값 그대로). 예약 가능 여부·티타임은 상담에서 확인한다고 적는다.
function homePlan() {
  const data = courses.map((course) => { const r = googleRatings.items.find((x) => x.slug === course.slug); return { s: course.slug, n: course.shortName, a: course.area, d: course.drive, m: driveMinMinutes(course.drive), ap: airportShort(course).replace(" 국제공항", "").replace(" 공항", ""), r: r ? r.rating : 0, v: r ? r.reviews || 0 : 0, h: course.holes.split(" ")[0], i: course.image }; });
  const areas = golfAreas.filter((area) => data.some((x) => x.a === area.key));
  const chips = (name, list, on) => list.map(([value, label]) => `<button type="button" class="plan-chip" data-plan="${name}" data-value="${value}" aria-pressed="${value === on}">${label}</button>`).join("");
  return `<section class="section shell golf-plan" id="plan" aria-labelledby="plan-title"><div class="section-heading"><div><p class="eyebrow">골프 일정 바로 짜기</p><h2 id="plan-title">누르기만 하면 라운드별 골프장 조합이 나옵니다</h2></div></div>
    <div class="plan-box"><div class="plan-controls">
      <div class="plan-row"><p class="plan-label">지역</p><div class="plan-chips">${chips("area", areas.map((area) => [area.key, area.name]), "hcm")}</div></div>
      <div class="plan-row"><p class="plan-label">라운드</p><div class="plan-chips">${chips("rounds", [["1", "1번"], ["2", "2번"], ["3", "3번"], ["4", "4번"]], "2")}</div></div>
      <div class="plan-row"><p class="plan-label">고르는 기준</p><div class="plan-chips">${chips("sort", [["near", "공항 가까운 순"], ["pop", "후기 많은 순"]], "pop")}</div></div>
    </div>
    <div class="plan-result" aria-live="polite"><p class="plan-cap" id="plan-cap" hidden></p><ol class="plan-list" id="plan-list"></ol><p class="plan-note">이동시간은 가장 가까운 공항에서 차로 걸리는 평소 기준입니다. 예약 가능 여부·티타임·요금은 카톡에서 날짜로 확인해 드립니다. 주말 티타임은 일찍 차니 날짜가 정해지면 먼저 보내 주세요.</p>
      <div class="plan-actions"><button type="button" class="button button-quiet" id="plan-next">🔁 다른 조합 보기</button><a class="button button-kakao button-lg" id="plan-go" href="/go/quick-golf?from=plan" data-cta="home-plan" data-one-tap="">이 일정 복사하고 카톡으로 문의 →</a></div></div></div>
    <script type="application/json" id="plan-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script></section>`;
}

// 골프장 상세 "차량" 링크: 호치민권은 그 골프장 차량 쪽, 판티엣·무이네는 무이네 차량 쪽, 나머지는 차량 상담 쪽.
function courseVehicleLink(course) {
  if (course.area === "hcm") return `<a href="${golfRentPath(course)}">${escapeHtml(courseLabel(course))}까지 차량</a>`;
  if (course.area === "phanthiet") return `<a href="/rent/muine-day-trip.html">호치민→무이네·판티엣 차량</a>`;
  return `<a href="/services/vehicle.html">골프장 왕복 차량 상담</a>`;
}

// 코스 정보(2026-11-23 총괄: 1위 따라잡기 '코스 정보 표'·'시설 목록'). 자료 src/course-info.json(공식·설계사 근거만, 사업부/신짜오/사이트/도구/make_course_info.mjs).
const courseInfo = JSON.parse(readFileSync(new URL("./course-info.json", import.meta.url), "utf8"));
const infoOf = (course) => courseInfo.items.find((x) => x.slug === course.slug);
const courseInfoRows = (course) => { const i = infoOf(course); if (!i) return ""; return [["개장", i.opened], ["파", i.par], ["전장", i.lengthYards], ["설계", i.designer], ["운영 시간", i.hours], ["카트", i.cartRule], ["휴장", i.closedDay]].filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${escapeHtml(v)}</dd></div>`).join(""); };
const courseInfoExtra = (course) => { const i = infoOf(course); if (!i) return ""; const [y, m, d] = (i.checkedAt || courseInfo.checkedAt).split("-"); const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } }; const seen = new Set(); const hosts = i.sources.map((x) => x.url).filter((u) => { const h = host(u); if (seen.has(h)) return false; seen.add(h); return true; }).slice(0, 3); return `${i.facilities ? `<div class="course-facilities"><p class="cf-title">시설</p><ul>${i.facilities.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul></div>` : ""}<p class="course-info-src">코스 정보 출처: ${hosts.map((u) => `<a href="${escapeHtml(u)}" target="_blank" rel="noopener nofollow">${escapeHtml(host(u))}</a>`).join(" · ")} (${+y}.${+m}.${+d} 확인, 운영 시간·시설 이용은 예약 때 다시 확인)</p>`; };
// 구글 평점·후기 수(2026-11-22 대표님 "보완": 진짜 값, 확인일 표기). 자료 src/google-ratings.json.
const googleRatings = JSON.parse(readFileSync(new URL("./google-ratings.json", import.meta.url), "utf8"));
// 1인 1라운드 하한(11-26 총괄 결정: 견적기 값의 하한만, 가격 값 변경 없음). 자료 src/golf-price-floor.json = node scripts/golf-price-floor.mjs
const priceFloor = JSON.parse(readFileSync(new URL("./golf-price-floor.json", import.meta.url), "utf8"));
// 12월 하한(11-26 총괄): 빌드 시각이 next.from(12-01 0시 베트남) 뒤면 12월 값을 그대로 쓰고, 그 전 빌드는 12월 값을 data-dec에 담아 site.js가 0시에 바꾼다.
const decLive = Date.now() >= Date.parse(priceFloor.next.from);
const floorItems = decLive ? priceFloor.next.items : priceFloor.items;
const floorOf = (course) => floorItems.find((x) => x.slug === course.slug);
const nextOf = (course) => (decLive ? null : priceFloor.next.items.find((x) => x.slug === course.slug));
const dec = (now, next) => (next == null || String(next) === String(now) ? String(now) : `<span data-dec="${escapeHtml(String(next))}" data-dec-from="${priceFloor.next.from}">${now}</span>`);
const floorNoteOf = (month) => `평일 최저 요금(${month === priceFloor.next.validMonth ? `${priceFloor.next.label} 요금` : `${month} 요금표`}) 기준이고, 날짜·시간대·카트 조건에 따라 달라집니다.`;
const floorNote = dec(escapeHtml(floorNoteOf(decLive ? priceFloor.next.validMonth : priceFloor.validMonth)), decLive ? null : floorNoteOf(priceFloor.next.validMonth));
const decLabel = (tail) => (decLive ? `${priceFloor.next.label}${tail}` : dec("", `${priceFloor.next.label}${tail}`));
const cardPrice = (course) => { const f = floorOf(course); const n = nextOf(course); return f ? `<p class="card-price">${decLabel(" ")}1인 1라운드 <strong>${dec(f.man, n?.man)}만 원~</strong> <small>($${dec(f.usd, n?.usd)}~)</small></p>` : ""; };
const heroPrice = (course) => { const f = floorOf(course); const n = nextOf(course); return f ? `<p class="hero-price">${decLabel(" ")}1인 1라운드 <strong>${dec(f.man, n?.man)}만 원~</strong> <small>($${dec(f.usd, n?.usd)}~) 평일 최저 요금 기준 · 날짜·시간대·카트 조건에 따라 달라집니다</small></p>` : ""; };
// 12-03 전체점검 1주차 3번: 카드의 '○○만 원~' 아래(카드 묶음 끝)에 기준 한 줄. 가격 숫자는 그대로.
const priceBasis = (list) => (list.some(floorOf) ? `<p class="price-basis">카드 가격 기준: 평일 최저 요금(${decLive ? priceFloor.next.label : `${priceFloor.validMonth} 요금표`})이고, 날짜·시간대·카트 조건에 따라 달라집니다.</p>` : "");
const cardRating = (course) => { const r = googleRatings.items.find((x) => x.slug === course.slug); return r ? `<span class="card-rating" title="구글 지도 평점·후기 수(${googleRatings.checkedAt} 확인)"><b aria-hidden="true">★</b> ${r.rating.toFixed(1)} ${r.reviews ? `<small>후기 ${r.reviews.toLocaleString("ko-KR")}개</small>` : ""}</span>` : ""; };
const ratingLine = (course) => { const r = googleRatings.items.find((x) => x.slug === course.slug); if (!r) return ""; const [y, m, d] = googleRatings.checkedAt.split("-"); return `<p class="g-rating"><a href="${escapeHtml(r.mapsUrl || "")}" target="_blank" rel="noopener"><span class="g-rating-star" aria-hidden="true">★</span> 구글 평점 <strong>${r.rating.toFixed(1)}</strong>${r.reviews ? ` · 후기 ${r.reviews.toLocaleString("ko-KR")}개` : ""}</a> <small>(${+y}.${+m}.${+d} 구글 지도 확인)</small></p>`; };
// 12-21 총괄 검색 고침 4번(글계획 12-19): 탄손넛 쪽만 첫 화면 아래 '코스별 라운드 시간·공항 이동' 표 1개. 금액 없음.
// 근거(12-21 확인): 길이·9홀 2시간 15분·18홀 4시간 30분 = tansonnhatgolf.vn/san-golf, 첫·마지막 티오프 = tansonnhatgolf.vn/lien-he, 공항 이동 = 위 골프장 자료.
function roundTimeTable(course) {
  if (course.slug !== "tan-son-nhat-golf-course") return "";
  const rows = [
    ["떤선녓 공항 → 골프장", `차로 약 ${course.drive}`, `${course.driveKm}, 평소 교통`],
    ["A 코스 9홀", "최대 2시간 15분", "파36 · 3,678야드, 큰 호수"],
    ["B 코스 9홀", "최대 2시간 15분", "파36 · 3,618야드, 숲과 호수"],
    ["C 코스 9홀", "최대 2시간 15분", "파36 · 3,749야드, 가장 긴 코스"],
    ["D 코스 9홀", "최대 2시간 15분", "파36 · 3,619야드, 자연과 가까운 코스"],
    ["18홀(두 코스)", "최대 4시간 30분", "도는 코스는 예약 때 정해짐"],
    ["첫·마지막 티오프", "05:30 · 17:15", "17:15는 야간 18홀 기준"],
  ];
  return `
    <section class="section shell" id="round-time" aria-labelledby="round-time-title"><h2 id="round-time-title">탄손넛 골프장 코스별 라운드 시간·공항 이동</h2><div class="table-scroll"><table class="airport-table rent-choose"><caption>라운드 시간은 골프장 규정의 최대 시간, 길이는 공식 코스 안내 값입니다(2026년 12월 21일 확인).</caption><thead><tr><th scope="col">구간</th><th scope="col">걸리는 시간</th><th scope="col">참고</th></tr></thead><tbody>${rows.map(([a, b, c]) => `<tr><th scope="row">${escapeHtml(a)}</th><td>${escapeHtml(b)}</td><td>${escapeHtml(c)}</td></tr>`).join("")}</tbody></table></div><p class="drive-note" style="margin-top:14px">출처: <a href="https://tansonnhatgolf.vn/san-golf" target="_blank" rel="noopener noreferrer">공식 코스 안내·규정</a> · <a href="https://tansonnhatgolf.vn/lien-he" target="_blank" rel="noopener noreferrer">공식 자주 묻는 질문</a>. 날짜별 빈 티타임은 상담 때 확인합니다.</p></section>`;
}
// 그 골프장에만 해당하는 정보 칸(12-23 총괄). 자료 src/course-facts.mjs, 가격 없음.
function courseFactsSection(course) {
  const f = courseFacts[course.slug];
  if (!f) return "";
  const [y, m, d] = f.checkedAt.split("-").map(Number);
  const keep = (v) => (f.deep && v.length <= 5 ? ' style="white-space:nowrap"' : ""); // 휴대폰에서 3,616 같은 숫자가 두 줄로 갈라지지 않게
  const table = f.table ? `<div class="table-scroll"><table class="airport-table rent-choose" style="overflow-wrap:break-word"><caption>${escapeHtml(f.table.caption)}</caption><thead><tr>${f.table.head.map((h) => `<th scope="col"${keep(h)}>${escapeHtml(h)}</th>`).join("")}</tr></thead><tbody>${f.table.rows.map(([a, ...rest]) => `<tr><th scope="row">${escapeHtml(a)}</th>${rest.map((v) => `<td${keep(v)}>${escapeHtml(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : "";
  const paras = (list) => list.map((x) => `<p>${escapeHtml(x)}</p>`).join("");
  return `<section class="course-guide" id="course-facts" aria-labelledby="course-facts-title">
    <h2 id="course-facts-title">${escapeHtml(f.title)}</h2>${paras([].concat(f.lead))}${f.groups.some((g) => g[2]) ? "" : table}${paras(f.after || [])}${f.ask ? teeAskBox(...f.ask) : ""}
    ${f.groups.map(([title, items, withTable]) => `<h3>${escapeHtml(title)}</h3>${withTable ? table : ""}${f.prose ? paras(items) : `<ul>${items.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>`}`).join("")}
    <p class="drive-note" style="margin-top:16px">출처: ${f.sources.map(([title, url]) => url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(title)}</a>` : escapeHtml(title)).join(" · ")} (${y}년 ${m}월 ${d}일 확인). 운영 시간과 규정은 바뀔 수 있어 예약 때 다시 확인합니다.</p>
  </section>`;
}
function courseDetailPage(course) {
  const guide = courseGuides[course.slug];
  const keyword = keywordCourses[course.slug];
  const content = `
    <section class="course-hero${course.image ? "" : " is-plate"}${heroLowWidth(course) ? " is-lowres" : ""}" data-area="${course.area}">
      ${course.image ? `<div class="course-hero-media"${heroLowWidth(course) ? ` style="--hero-w:${heroLowWidth(course)}px;--hero-h:${imageHeight(courseHeroImage(course))}px;--hero-img:url('/assets/images/${courseHeroImage(course)}')"` : ""}><img src="/assets/images/${courseHeroImage(course)}" width="1200" height="800"${focusStyle(courseHeroImage(course))} fetchpriority="high" alt="${photoAlt(course)}">${aiBadge(course)}</div>` : `<div class="course-hero-card">${courseVisual(course, "course-plate-detail", "eager")}</div>`}
      <div class="shell course-hero-copy"><p class="eyebrow">${course.region} 골프장 · ${escapeHtml(course.holes.split(" ")[0])}</p><h1>${course.h1 || course.name}</h1><p class="english-name large">${course.englishName}</p><p class="detail-lead">${course.heroLead || course.summary}</p>${heroPrice(course)}${ratingLine(course)}<dl class="course-keyfacts"><div><dt>✈ ${escapeHtml(airportShort(course))}에서</dt><dd>차량 약 ${escapeHtml(course.drive)}</dd></div><div><dt>위치</dt><dd>${escapeHtml(course.access)}</dd></div>${golfComboAreas.includes(course.area) ? `<div><dt>숙소</dt><dd><a href="#stay-combo">호치민 풀빌라·아파트 함께 상담 ↓</a></dd></div>` : ""}</dl><div class="hero-x-actions"><a class="button button-glass button-lg" href="#booking-steps-title">예약 순서·견적 문의 ↓</a><a class="button button-glass button-lg" href="/golf#airport-times">다른 골프장과 공항시간 비교</a></div></div>
    </section>${decemberCta(course)}${quickQuoteCard(course)}
    <nav class="breadcrumb shell" aria-label="현재 위치"><a href="/">홈</a><span>›</span><a href="/golf">베트남 골프장</a><span>›</span><a href="${areaHref(areaOf(course))}">${escapeHtml(areaOf(course).name)}</a><span>›</span><span aria-current="page">${course.shortName}</span></nav>${roundTimeTable(course)}
    <section class="detail-hero shell${courseGalleryImages(course).length ? "" : " no-media"}">
      ${courseGalleryImages(course).length ? `<div class="detail-media"><div class="detail-gallery" aria-label="${escapeHtml(course.name)} 사진">${courseGalleryImages(course).map((file, index) => `<a href="/assets/images/${file}" target="_blank" rel="noopener"><img src="/assets/images/${file}" width="1200" height="800"${focusStyle(file)} loading="lazy" decoding="async" alt="${escapeHtml(course.name)} 코스 사진 ${index + 2}"></a>`).join("")}</div></div>` : ""}
      <div class="detail-summary"><p class="eyebrow">골프장 기본 정보</p><dl class="fact-list"><div><dt>지역</dt><dd>${course.location}</dd></div><div><dt>규모</dt><dd>${course.holes}</dd></div>${courseInfoRows(course)}<div><dt>공항</dt><dd>${escapeHtml(course.airport || areaOf(course).airport)}에서 차량 약 ${escapeHtml(course.drive)}${course.driveKm ? ` (${escapeHtml(course.driveKm)})` : ""}</dd></div><div><dt>이동</dt><dd>${course.access}</dd></div></dl><p class="drive-note">공항 시간은 평소 교통 기준입니다. 출퇴근·주말·우천 시 더 걸릴 수 있습니다.</p>${courseInfoExtra(course)}<ul class="detail-steps"><li>날짜·인원 보내기</li><li>티타임·조건 확인</li><li>확정 후 바우처</li></ul>${pricingGuideHtml({ variant: "compact" })}<small>홈페이지에서는 결제나 온라인 예약을 진행하지 않습니다.</small></div>
    </section>${courseStayCombo(course)}
    <section class="section shell detail-content">
      <article><p class="eyebrow">선택 포인트</p><h2>${course.shortName}, 이런 일정에 검토하세요</h2><ul class="point-list">${course.points.map((point) => `<li>${point}</li>`).join("")}</ul>${courseFactsSection(course)}${courseKeywordSections(course)}${courseGuideContent(course, guide)}</article>
      <aside class="side-consult"><strong>예약 안내</strong><p>${course.shortName} 가능 여부와 이동 일정을 확인해드립니다.</p><a class="button button-outline button-block" href="#booking-steps-title">예약 순서 보기 ↓</a></aside>
    </section>${courseBookingSteps(course)}${courseDayCheck(course)}
    <section class="section section-tint"><div class="shell"><div class="section-heading"><div><p class="eyebrow">함께 보기</p><h2>${escapeHtml(areaOf(course).name)} 다른 골프장</h2></div><a class="text-link" href="/golf#area-${course.area}">전체 보기 →</a></div><div class="course-grid">${((related) => `${related.map(courseCard).join("")}</div>${priceBasis(related)}`)(courses.filter((item) => item.slug !== course.slug && item.area === course.area).slice(0, 3))}</div></section>`; // 12-04 검수: 제목이 "<지역> 다른 골프장"이라 다른 지역 카드로 3칸을 채우지 않는다(달랏·푸꾸옥·판티엣 7쪽에 호치민 카드가 섞였음)
  const schema = [{
    "@context": "https://schema.org",
    "@type": "GolfCourse",
    name: course.name,
    alternateName: course.englishName,
    sameAs: guide.sources[0][1],
    description: course.summary,
    url: `${site.siteUrl}/golf/${course.slug}.html`,
    ...(course.image && !course.aiStaged ? { image: `${site.siteUrl}/assets/images/${course.image}` } : {}),
    address: { "@type": "PostalAddress", addressCountry: "VN", addressRegion: course.province || course.region },
    mainEntityOfPage: `${site.siteUrl}/golf/${course.slug}.html`,
  }, breadcrumbSchema([
    // 12-03 전체점검 1주차 9번: 화면 빵부스러기 4단계(홈›베트남 골프장›권역›골프장)와 같게.
    ["홈", "/"],
    ["베트남 골프장", "/golf"],
    [areaOf(course).name, areaHref(areaOf(course))],
    [course.shortName, `/golf/${course.slug}.html`],
  ]), {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: pageFaqs(course).map(([question, answer]) => ({
      "@type": "Question", name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  }];
  return layout({
    // 이름에 괄호가 있으면(예: "쩌우득 골프장 (소나데지)") 괄호 안에서 다시 괄호가 겹치지 않게 "쩌우득 골프장·소나데지"로 쓴다.
    title: keywordTitles[course.slug] || (keyword ? `${keyword} ${priceTitleA.has(course.slug) ? "예약·요금 구성·위치" : "가격·예약·위치"} 안내 (${keyword === flatName(course.name) ? course.englishName : flatName(course.name)})` : floorOf(course) ? `${flatName(course.name)} 가격·예약·위치·공항 이동시간 안내` : `${flatName(course.name)} 예약·위치·공항 이동시간 안내`), // 11-30 SEO 5번: "예약"을 앞에(차량 쪽과 의도 나눔). 12-04 SEO 5번 나머지: 쪽에 1인 하한 가격이 실제로 보이는 곳은 '가격'을 제목에(검색어 표 없는 6곳)
    description: keywordDescriptions[course.slug] || (keyword
      ? `${keyword}(${keyword === flatName(course.name) ? course.englishName : `${flatName(course.name)}, ${course.englishName}`}) 위치·규모(${course.holes})와 ${airportShort(course)}에서 약 ${course.drive} 이동, 요금 구성(그린피+예약대행 수수료)과 예약 방법을 한국어로 안내합니다.`
      : `${course.name}(${course.englishName}) 위치·규모와 ${airportShort(course)}에서 차량 약 ${course.drive} 이동 정보, 한국어 골프 일정 상담 안내.`),
    pathname: `/golf/${course.slug}.html`,
    active: "golf",
    ...(course.image && !course.aiStaged ? { image: course.image } : {}),
    schema,
    keywords: [
      course.name,
      `${course.name} 예약`,
      `${course.name} 가격`,
      `${course.name} 위치`,
      `${course.name} 골프여행`,
      `${course.name} 티오프`,
      `${course.name} 한국인 예약`,
    ],
    content,
  });
}

const regionBoards = [
  { key: "hochiminh", sections: true, name: "호치민", lead: "호치민에서 가까운 골프장은 12곳입니다. 짧은 일정이면 공항에서 10~20분인 탄손넛부터, 하루를 골프에 쓸 수 있으면 공항에서 40~60분인 투득이나 45~70분인 롱탄도 보세요. 날짜와 인원을 카톡으로 보내 주시면 티오프를 확인해 드려요.", words: ["호치민", "롱탄", "송베", "동나이", "빈즈엉", "붕따우", "호짬", "탄손넛", "투득", "트윈도브", "롱안", "떠이닌", "에메랄드", "정산", "하모니", "블러프스", "레만", "웨스트레이크", "로얄롱안", "판티엣", "무이네", "쩌우득"] },
  // 붕따우(2026-11-20 키워드 지도 "붕따우 골프" 칸): 호치민 게시판의 붕따우·호짬·쩌우득 글은 호치민에도 그대로 남는다(글은 두 게시판에 함께 보임).
  { key: "vungtau", sections: true, name: "붕따우", lead: "붕따우 해안·호짬과 호치민에서 붕따우 가는 길의 쩌우득 골프장 예약, 일정, 이동 글을 모았습니다.", words: ["붕따우", "호짬", "호짬", "블러프스", "쩌우득", "소나데지"], extra: ["hochiminh-golf-travel-guide.html", "hochiminh-golf-rental-car-guide.html"] },
  { key: "hanoi", sections: true, name: "하노이", lead: "시내 안에서 치려면 27홀 롱비엔입니다. 조명이 있고 노이바이 공항에서 40~60분입니다. 노이바이 공항에서 가장 가까운 곳은 20~30분 거리의 하노이 골프클럽입니다. 날짜와 인원을 카톡으로 보내 주시면 가능한 티타임과 차량을 함께 알려 드립니다.", words: ["하노이", "하이퐁", "하롱", "도선", "찌린", "속선", "호아빈", "몬타나", "다이라이", "땀다오", "킹스아일랜드", "탄라인", "롱비엔", "스카이레이크", "반찌", "땀다오", "탐다오", "하롱", "닌빈", "짱안", "레전드 밸리", "스톤 밸리", "앰버 힐스", "스톤 하이랜드", "반랑", "실크패스", "동찌에우", "콘힐", "루크남", "로얄 닌빈", "옌탕", "삼선", "탄호아"] },
  { key: "danang", sections: true, name: "다낭·호이안", lead: "다낭·호이안·후에 골프장 예약과 티오프 확인, 가족·단체 일정 글을 모았습니다.", words: ["다낭", "호이안", "호이아나", "몽고메리", "바나힐", "랑꼬"] },
  { key: "nhatrang", sections: true, name: "나트랑", lead: "나트랑·깜란 리조트 골프 예약과 일정 글을 모았습니다.", words: ["나트랑", "캄란", "깜란"] },
  { key: "phuquoc", sections: true, name: "푸꾸옥", lead: "푸꾸옥 골프 예약, 항공 도착과 티오프 연결, 포함 항목 확인 글을 모았습니다.", words: ["푸꾸옥"] },
  { key: "dalat", sections: true, name: "달랏", lead: "달랏 골프장 예약과 일정 글을 모았습니다.", words: ["달랏"] },
];

// 12-12 총괄(5칸초안_구글첫쪽0 B안): 첫 화면 대표 코스 아래·/blog 글 목록 위에도 1개씩.
// 12-08 총괄(검색 노출 원인 파일 초안 1): 순위 글로 가는 안쪽 링크. 쪽마다 1개. 다낭·호치민 쪽은 글 목록에 이미 있어 넣지 않는다.
const rankingPath = "/guide/vietnam-golf-course-ranking-google-reviews.html";
const rankingLines = {
  hanoi: `롱비엔·피닉스·땀다오·스카이레이크가 구글 후기 수로 몇 위인지는 <a href="${rankingPath}">베트남 골프장 순위 TOP 10</a>에서 볼 수 있습니다.`,
  vungtau: `호짬 더 블러프스가 구글 평점으로 몇 위인지는 <a href="${rankingPath}">베트남 골프장 순위 TOP 10</a>에서 볼 수 있습니다.`,
  nhatrang: `빈펄 나트랑과 KN 골프 링크스가 구글 평점으로 몇 위인지는 <a href="${rankingPath}">베트남 골프장 순위 TOP 10</a>에서 볼 수 있습니다.`,
  phuquoc: `빈펄 푸꾸옥이 구글 평점으로 몇 위인지는 <a href="${rankingPath}">베트남 골프장 순위 TOP 10</a>에서 볼 수 있습니다.`,
};
const rankingLine = (key) => (rankingLines[key] ? `<p class="ranking-line">${rankingLines[key]}</p>` : "");

// 게시판 숫자의 범위: 다른 권역을 더했으면 "(하이퐁·하롱 8곳 포함)", 권역 일부를 다른 게시판으로 뺐으면 "(붕따우 3곳 제외)"·"(호치민권 15곳 중)".
function boardScope(board) {
  const mine = courses.filter((course) => boardOf(course) === board.key);
  const areaKeys = [...new Set(mine.map((course) => course.area))];
  const parts = [];
  const mainArea = areaKeys.map((key) => golfAreas.find((area) => area.key === key)).sort((a, b) => mine.filter((c) => c.area === b.key).length - mine.filter((c) => c.area === a.key).length)[0];
  for (const key of areaKeys) {
    const area = golfAreas.find((item) => item.key === key);
    if (area !== mainArea) parts.push(`${area.name} ${mine.filter((course) => course.area === key).length}곳 포함`);
  }
  if (mainArea) {
    const others = courses.filter((course) => course.area === mainArea.key && boardOf(course) !== board.key);
    const total = courses.filter((course) => course.area === mainArea.key).length;
    if (others.length && others.length > mine.length) parts.push(`${mainArea.name} ${total}곳 중`);
    else if (others.length) parts.push(`${[...new Set(others.map((course) => regionBoards.find((item) => item.key === boardOf(course))?.name || "기타"))].join("·")} ${others.length}곳 제외`);
  }
  return parts.length ? ` (${parts.join(", ")})` : "";
}

function regionBoardItems(board) {
  const hit = (text) => board.words.some((word) => text.includes(word));
  // extra: 제목·설명에는 지역 이름이 없지만 본문에서 그 지역 골프장을 다루는 글(붕따우: 호치민 골프여행·렌트카 글).
  const extra = (post) => (board.extra || []).includes(post.file);
  const items = [
    ...guides.filter((guide) => hit(`${guide.title} ${guide.description}`)).map((guide) => ({ href: `/guide/${guide.slug}.html`, title: guide.title, text: guide.sub || guide.description, date: guide.date })),
    ...blogPosts.filter((post) => hit(`${post.title} ${post.description}`) || extra(post)).map((post) => ({ href: `/blog/${post.file}`, title: post.title, text: post.description, date: post.date })),
  ];
  return items.sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

// 지역 게시판 "글 안 섹션"(키워드 지도 07: 가격·예약·이동시간·코스): 이 사이트 골프장 자료(홀 수·위치·공항 이동시간)만 쓴다.
// sections: true인 게시판만. 하노이·푸꾸옥은 2026-11-20 보류 해제(신짜오 사이트 성장 매일 1일차)로 켰다 → 지금은 7곳 모두.
// 후기 섹션은 실제 후기가 없어 만들지 않는다. 요금 문장은 pricing-guide 문장을 한 번씩만 쓴다.
// 12-27 "호치민 골프장 호텔" 검색: 골프장마다 가까운 숙소 동네. 거리는 map-data.json 좌표(동네 중심↔골프장)의 직선거리만 쓰고, 위치가 approx인 골프장은 적지 않는다.
// 12-27 총괄 5칸(G1·G3·G5): 표 바로 아래 카톡 단추. js-consult는 카톡 링크로 바뀌어 붙여넣을 글이 없으니 보낼 한 줄 예시를 단추 바로 위에 둔다(대표님 12-27 SITE-FIX-1227-GOLF ㉡).
// jump: 골프장 쪽은 카톡 링크 3개 상한(test.mjs)이라 카톡을 바로 열지 않고 아래 예약 순서의 카톡 단추로 내려 보낸다.
const teeAskBox = (example, interest, label, jump) => `<div class="tee-ask" style="margin:16px 0"><p class="kakao-paste-note">${jump ? "아래 예약 방법의 카톡 단추를 누르고" : "카톡이 열리면"} 이렇게 한 줄만 보내 주세요 → ${escapeHtml(example)}. 예약 확정은 담당자 답변에서 확인해 주세요.</p>${jump ? `<a class="button button-kakao" href="${escapeHtml(jump)}">${escapeHtml(label)}</a>` : `<button class="button button-kakao js-consult" type="button" data-interest="${escapeHtml(interest)}">${escapeHtml(label)}</button>`}</div>`;
// 우리만 아는 것: 견적·영업 사이트재료_예약기록_20261227.md(확정 예약 기록). 다섯 건 아래 통계·한 팀을 알아볼 말·금액은 쓰지 않는다.
const bookFactsHtml = (place, items) => `<h3>저희 예약 기록으로 본 ${escapeHtml(place)} 골프 일정</h3><ul>${items.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul><p class="drive-note">2026년 12월까지 확정된 예약 기준입니다. 팀마다 일정은 다르니 원하는 순서를 알려 주세요.</p>`;
const hcmBookFacts = [
  "가장 많이 잡는 일정은 3라운드이고, 세 번 모두 다른 골프장에서 치는 경우가 많습니다.",
  "두 번 이상 치는 일정은 열에 일곱이 쉬는 날 없이 날마다 이어서 칩니다. 하루 쉬고 싶으면 날짜를 보낼 때 함께 적어 주세요.",
  "한 여행에 가장 많이 함께 묶는 곳은 롱탄과 탄손넛이고, 그다음이 탄손넛과 투득, 롱탄과 트윈도브입니다.",
  "숙소를 함께 잡을 때는 시내 4성급 호텔이 가장 많고, 그다음이 2군 풀빌라입니다.",
];
const hcmStayAreas = [["1군", "1군 시내"], ["타오디엔", "2군 타오디엔"], ["안푸", "2군 안푸"], ["빈쯩", "2군 빈쯩"], ["힘람", "7군 힘람"]];
function hcmStaySection(list) {
  const areas = hcmStayAreas.map(([key, label]) => { const area = mapData.stays.find((stay) => stay.label === key); if (!area) throw new Error(`숙소 동네 좌표 없음: ${key}`); return { ...area, label }; });
  const exact = list.filter((course) => mapCoordOf(course).precision === "course");
  const rest = list.filter((course) => !exact.includes(course));
  const rows = exact.map((course) => ({ course, near: areas.map((area) => ({ label: area.label, km: mapKm(mapCoordOf(course), area) })).sort((a, b) => a.km - b.km) })).sort((a, b) => a.near[0].km - b.near[0].km);
  const far = (area) => `${area.label} 약 ${area.km}km`;
  return `<section class="guide-group course-guide" id="region-stay"><h2>호치민 골프장 가까운 호텔은 어느 동네가 좋은가요?</h2><p><strong>탄손넛 위주로 치면 1군, 투득·롱탄·에메랄드를 치면 2군 안푸·빈쯩에 묵는 편이 가깝습니다.</strong> 북쪽의 송베·트윈도브·하모니도 1군보다 2군 타오디엔과 안푸에서 조금 더 가깝습니다. 7군 힘람은 탄손넛과 에메랄드를 칠 때는 괜찮지만 북쪽과 동나이 골프장은 멀어집니다.</p><div class="table-scroll"><table class="airport-table"><caption>동네 중심에서 골프장까지 지도에서 잰 직선거리입니다. 실제 도로는 더 길고, 에메랄드처럼 강 건너에 있는 골프장은 다리를 돌아가 더 걸릴 수 있습니다.</caption><thead><tr><th scope="col">골프장</th><th scope="col">가장 가까운 동네</th><th scope="col">다른 동네</th></tr></thead><tbody>${rows.map(({ course, near }) => `<tr><th scope="row"><a href="/golf/${course.slug}.html">${escapeHtml(course.name)}</a></th><td><strong>${near.filter((area) => area.km === near[0].km).map(far).join(" · ")}</strong></td><td>${near.filter((area) => area.km !== near[0].km).map(far).join(" · ")}</td></tr>`).join("")}</tbody></table></div><p>${rest.length ? `${rest.map((course) => escapeHtml(course.name)).join(", ")}는 정확한 위치 좌표가 없어 거리를 적지 않았습니다. ` : ""}묵을 곳과 칠 골프장을 알려 주시면 숙소에서 나설 시각까지 맞춰 드립니다. 동네와 골프장 위치는 <a href="/map">골프장 지도</a>에서 볼 수 있습니다.</p></section>`;
}
function regionKeywordSections(board) {
  if (!board.sections) return "";
  const list = courses.filter((course) => boardOf(course) === board.key);
  const vungtau = board.key === "hochiminh" ? `<p>붕따우·호짬·쩌우득 골프장은 <a href="/regions/vungtau.html">붕따우 골프장 안내</a>에 따로 모았습니다.</p>` : "";
  if (!list.length) return "";
  // 12-27 총괄 5칸(G1): 호치민은 이동시간 표를 첫 문장 바로 아래로 올리고 가까운 순으로, 소제목은 손님이 묻는 말로.
  const hcm = board.key === "hochiminh";
  const drive = (slug) => { const course = list.find((item) => item.slug === slug); if (!course) throw new Error(`호치민 표 골프장 없음: ${slug}`); return course.drive; };
  const hasFloor = list.some((course) => floorOf(course));
  const rows = (hcm ? [...list].sort((a, b) => minutes(a.drive) - minutes(b.drive)) : list).map((course) => `<tr><th scope="row"><a href="/golf/${course.slug}.html">${escapeHtml(course.name)}</a></th><td>${escapeHtml(course.region)}</td><td>${escapeHtml(course.holes)}</td><td>${escapeHtml(airportShort(course))}에서 <strong>${escapeHtml(course.drive)}</strong>${course.driveKm ? ` <small>(${escapeHtml(course.driveKm)})</small>` : ""}</td>${hasFloor ? `<td class="floor-cell">${floorOf(course) ? `<strong>${dec(floorOf(course).man, nextOf(course)?.man)}만 원~</strong>` : "견적 문의"}</td>` : ""}</tr>`).join("");
  const airport = `<section class="guide-group course-guide" id="region-airport"><h2>${hcm ? "공항에서 가장 가까운 호치민 골프장은 어디인가요?" : board.key === "hanoi" ? "노이바이 공항에서 가까운 골프장은 어디인가요?" : `${board.name} 골프장 이동시간`}</h2>${hcm ? `<p><strong>공항에서 가장 가까운 곳은 탄손넛으로 차로 ${drive("tan-son-nhat-golf-course")}입니다.</strong> 도착한 날이나 밤 비행기를 타는 날 한 라운드를 넣기 좋습니다. 탄손넛·투득·롱탄은 모두 36홀이라 이틀을 쳐도 다른 코스를 돌 수 있습니다. 하루를 골프에 쓸 수 있으면 투득(${drive("thu-duc-country-club")})이나 롱탄(${drive("long-thanh-golf-club")})도 보세요. 아래 표는 가까운 순입니다.</p>` : ""}${board.key === "hanoi" ? `<p><strong>노이바이 공항에서 가장 가까운 곳은 하노이 골프클럽으로 차로 ${drive("hanoi-golf-club")}입니다.</strong> 레전드힐은 ${drive("legend-hill-country-club")}, 헤론레이크는 ${drive("heron-lake-golf")}입니다. 표에서 깟비·번돈 공항으로 적힌 줄은 그 공항에서 잰 시간입니다.</p>` : ""}<div class="table-scroll"><table class="airport-table"><caption>평소 교통 기준 이동 시간입니다. 출퇴근 시간·주말·비 오는 날에는 더 걸릴 수 있습니다.</caption><thead><tr><th scope="col">골프장</th><th scope="col">지역</th><th scope="col">규모</th><th scope="col">공항에서 이동</th>${hasFloor ? '<th scope="col">1인 1라운드</th>' : ""}</tr></thead><tbody>${rows}</tbody></table></div>${hcm ? teeAskBox("1월 20일 / 4명 / 탄손넛 18홀", "호치민 골프장 티오프 문의", "골프장 티오프 카톡으로 묻기") : ""}<p>도착일 라운드는 입국 심사·짐 찾기 시간을 더해 티오프를 잡으세요. 골프장 왕복 차량은 <a href="/services/vehicle.html">차량 상담</a>, 하루 동선은 <a href="/golf-itinerary">일정 짜기 글 모음</a>에서 볼 수 있습니다.</p></section>`;
  return `${hcm ? airport : ""}<section class="guide-group" id="region-courses"><h2>${board.name} 골프장 <span>${list.length}곳</span></h2>${boardScope(board) ? `<p class="board-scope">${boardScope(board).trim().replace(/^\(|\)$/g, "")}</p>` : ""}${vungtau}<div class="course-grid">${list.map(courseCard).join("")}</div>${priceBasis(list)}${rankingLine(board.key)}</section>${board.key === "hanoi" ? hanoiQuoteSection() : ""}${hcm ? hcmStaySection(list) : ""}
    ${hcm ? "" : airport}
    <section class="guide-group course-guide" id="region-price"><h2>${board.name} 골프 가격 안내</h2>${hasFloor ? (() => { const m = list.map(floorOf).filter(Boolean).map((f) => f.man); const nm = decLive ? m : list.map(nextOf).filter(Boolean).map((f) => f.man); return `<p class="region-floor">${decLabel(" · ")}${board.name} 골프장 1인 1라운드 <strong>${dec(Math.min(...m), Math.min(...nm))}만~${dec(Math.max(...m), Math.max(...nm))}만 원대부터</strong>입니다. ${floorNote}</p>`; })() : ""}<p>${escapeHtml(pricingSummary)}</p><p>${escapeHtml(pricing.split)} 골프장끼리 비교할 때는 같은 날짜·인원·홀 수·티타임으로 견적을 받으세요. 골프장별 확인 항목은 <a href="/golf-price">골프장별 가격 글 모음</a>에 정리했습니다.</p></section>
    <section class="guide-group course-guide" id="region-booking"><h2>${hcm ? "호치민 골프장은 어떻게 예약하나요?" : board.key === "hanoi" ? "하노이 골프장은 어떻게 예약하나요?" : `${board.name} 골프 예약 방법`}</h2><ol><li>날짜·인원·홀 수·희망 골프장과 티타임을 카카오톡으로 보냅니다.</li><li>가능한 티타임과 포함 조건, 견적을 확인합니다.</li><li>입금 후 예약이 확정되면 바우처를 받습니다.</li></ol><p>${escapeHtml(pricing.howTo)} ${escapeHtml(pricing.reply)} <a href="/golf-booking">예약 방법 글 모음</a></p>${hcm ? bookFactsHtml("호치민", hcmBookFacts) : ""}</section>`;
}

const hcmDecFaq = JSON.parse(readFileSync(new URL("./hcm-dec-faq.json", import.meta.url), "utf8")).items;
// 11-26 1위 비교(조사/2026-11-26_골프_차이표): 1위는 지역 쪽에 일정 유형 묶음과 자주 묻는 질문 메뉴가 있음 → 호치민 쪽에 12월 질문 10개(FAQPage)·일정 유형 묶음·골프장 ItemList를 추가. 금액 약속 없음.
function hcmDecSections() {
  return `<section class="guide-group course-guide" id="region-types"><h2>호치민 골프, 이렇게 골라 보세요</h2><ul class="guide-list"><li><a href="/golf-booking"><strong>골프장만 부킹하기</strong><span>날짜·인원·티타임만 보내면 가능한 골프장을 확인합니다.</span></a></li><li><a href="/#combo"><strong>골프·숙소·차량 한 번에 견적</strong><span>골프장과 풀빌라·차량을 견적서 한 장으로 받습니다.</span></a></li><li><a href="/airport"><strong>공항 픽업·패스트트랙</strong><span>떤선녓 공항 도착부터 골프장·숙소까지 이어서 잡습니다.</span></a></li><li><a href="/club-rental"><strong>골프채 대여</strong><span>골프백 없이 라운드할 수 있게 클럽 세트를 준비합니다.</span></a></li></ul></section>
    ${hcmPlanSection()}
    <section class="guide-group course-guide" id="region-dec-faq"><h2>호치민 골프 자주 묻는 질문</h2><dl class="home-faq-list">${hcmDecFaq.map(([q, a]) => `<div><dt>${escapeHtml(q)}</dt><dd>${escapeHtml(a)}</dd></div>`).join("")}</dl></section>`;
}
// 11-26 1위 차이(베트남골프투어스 2박4일·3박4일 묶음 일정, 베트남해피골프 3박5일 54홀·4박6일 72홀): 1위는 정해진 묶음 일정을 판다.
// 우리는 일정 예시를 보여 주고, 출발일·인원만 고르면 라운드 전체가 '골프 일정 담기'에 한 번에 담긴다(날짜 자동). 가격·결제 없음.
// 마지막 골프 날은 공항 10~20분 탄손넛(밤 비행기 전), 첫 라운드는 이동 짧은 곳부터.
const hcmPlans = [
  { key: "2n4d", title: "2박 4일 · 2라운드", lead: "밤에 도착해 이틀 치고 밤 비행기로 돌아가는 짧은 일정", days: ["long-thanh-golf-club", "tan-son-nhat-golf-course"] },
  { key: "3n5d", title: "3박 5일 · 3라운드", lead: "가장 많이 찾는 일정. 동나이·빈즈엉 명문 두 곳과 마지막 날 공항 옆 코스", days: ["long-thanh-golf-club", "song-be-golf-resort", "tan-son-nhat-golf-course"] },
  { key: "4n6d", title: "4박 6일 · 4라운드", lead: "코스를 골고루 도는 일정. 하루는 시내 가까운 곳으로 쉬어 갑니다", days: ["twin-doves-golf-club", "long-thanh-golf-club", "taekwang-jeongsan-country-club", "tan-son-nhat-golf-course"] },
];
function hcmPlanSection() {
  const cards = hcmPlans.map((plan) => {
    const list = plan.days.map((slug) => { const c = courses.find((x) => x.slug === slug); if (!c) throw new Error(`일정 예시 골프장 없음: ${slug}`); return c; });
    const nights = Number(plan.key[0]);
    const rows = [`<li><b>1일차</b> 밤 도착 · 공항 픽업 · 숙소</li>`, ...list.map((c, i) => `<li><b>${i + 2}일차</b> <a href="/golf/${c.slug}.html">${escapeHtml(c.name)}</a> 18홀 <small>공항에서 ${escapeHtml(c.drive)}${i === list.length - 1 ? " · 샤워 뒤 밤 비행기" : ""}</small></li>`), `<li><b>${nights + 2}일차</b> 새벽 한국 도착</li>`].join("");
    const data = escapeHtml(JSON.stringify(list.map((c) => [c.slug, c.name])));
    return `<article class="plan-card" data-plan="${plan.key}" data-rounds="${data}"><h3>${plan.title}</h3><p>${plan.lead}</p><ol class="plan-days">${rows}</ol><div class="plan-form"><label>출발일(1일차) <input type="date" class="plan-date"></label><label>인원 <select class="plan-people">${[2, 3, 4, 6, 8, 12, 16].map((n) => `<option${n === 4 ? " selected" : ""}>${n}명</option>`).join("")}</select></label></div><button type="button" class="button plan-add" data-cta="plan-${plan.key}">이 일정 그대로 담기</button><p class="plan-note" role="status"></p></article>`;
  }).join("");
  return `<section class="guide-group course-guide" id="region-plans"><h2>호치민 골프 일정 예시 — 출발일만 고르면 한 번에 담깁니다</h2><p>정해진 묶음 일정이 아니라 예시입니다. 담은 뒤 아래 막대에서 골프장·날짜를 빼거나 다른 골프장 쪽에서 더 담고, '한 번에 견적'으로 카톡에 보내 주세요. 숙소·차량은 견적에서 같이 맞춰 드립니다.</p><div class="plan-grid">${cards}</div></section>`;
}
// 12-06 총괄(대표님 "호치민만 존나게 처올리고있네" → "그렇게 해"): 다낭 지역 쪽을 골프·풀빌라·호텔·차량 한 쪽으로.
// 첫 화면 규칙(1부 12번): 꽉 찬 실사 1장 + 한 줄 약속 + 단추 2개. 금액 숫자 0(견적은 카톡), 카톡 링크는 머리말·아래 막대·첫 화면 3개만.
// 숙소 사진은 WDR 이미지(원본)\숙소\풀빌라\다낭풀빌라(우리 자료) 실사. 빌라 이름이 확인 안 된 앨범이라 이름·주소는 적지 않는다.
const danangFaq = [
  ["다낭 도착한 날에도 골프를 칠 수 있나요?", "공항에서 가까운 몽고메리 링크스·레전드 다낭은 차로 20~30분 거리라 오전 도착이면 오후 라운드를 많이 묻습니다. 입국 심사와 골프백 찾는 시간을 더해 티오프를 잡아야 해서, 항공편 도착 시각을 같이 알려 주시면 가능한 시간대로 맞춰 드립니다."],
  ["풀빌라와 호텔 중 어디가 골프 일정에 맞나요?", "4명 넘는 일행이나 가족이 같이 오면 방이 여러 개인 풀빌라가 편하고, 2~4명이 골프 위주로 움직이면 미케 해변·시내 호텔이 이동이 가볍습니다. 인원과 방 수를 알려 주시면 두 가지를 함께 견적으로 비교해 드립니다."],
  ["골프백이 많은데 차량은 어떻게 고르나요?", "사람 수만 보지 않고 골프백·캐리어 수로 차를 고릅니다. 2명이면 7인승, 3명 이상이면 16인승이 기본이고, 고급 차량을 원하시면 리무진 밴으로 바꿀 수 있습니다. 공항 픽업과 골프장 왕복 차를 잡아 드리고, 호이안 저녁은 하루 차량으로 안내합니다."],
  ["다낭 비 오는 철에도 라운드가 되나요?", "다낭은 가을~초겨울(대략 9~12월)에 비가 잦습니다. 비가 와도 라운드는 대부분 진행되지만 폭우·번개 때는 골프장이 중단할 수 있어, 예약 전에 우천 취소·변경 규정을 골프장별로 확인해 드립니다."],
];

// 차량 기준(대표님, rent-data.mjs와 같음): 2명 7인승, 3명 이상 16인승 기본, 리무진은 고급을 원할 때, 17명 이상은 16인승 여러 대.
const hubCars = (limo) => [
  { img: "vehicle-7seat.webp", title: "7인승", text: "2명 + 골프백. 공항 픽업, 골프장 왕복." },
  { img: "vehicle-16seat.webp", title: "16인승", text: "3명 이상 + 골프백·캐리어. 17명부터는 여러 대로 나눕니다." },
  { img: "vehicle-limousine.webp", title: "리무진 밴", text: limo },
];
// 호치민 밖 지역 쪽(하루 1쪽, 다낭 12-06 → 나트랑 12-07 → 푸꾸옥): 같은 틀에 지역 자료만 넣는다.
const regionHubs = {
  danang: {
    // 첫 문장은 답으로(12-26 총괄, 시간은 site-data의 drive와 같게). 12-27 총괄 5칸(G5): 손님 검색어 "다낭 골프장 예약"에 맞춘 h1·첫 문장·묻는 소제목·표 칸.
    // 7곳 가운데 랑꼬·골든 샌즈는 후에 쪽이라 "다낭·호이안·후에 쪽". 템플릿이 뒤에 " 숙소와 차량도 함께 맞춥니다."를 붙인다.
    answer: "다낭 공항에서 20~30분이면 몽고메리와 레전드 다낭에 닿아 도착한 날 치기 좋습니다. 다낭·호이안·후에 쪽에서 모두 7곳을 예약합니다.",
    // 12-27 첫 검수(스킬 정비): 검색 제목이 나트랑·푸꾸옥과 같은 틀이라 다낭만의 제목.
    title: "다낭 골프장 예약 — 도착한 날 몽고메리·레전드, 밤엔 바나힐스",
    h1: "다낭 골프장 예약: 도착한 날 칠 곳과 야간 라운드",
    airportTitle: "도착한 날 칠 수 있는 골프장은 어디인가요?",
    airportLead: "<strong>공항에서 20~30분인 몽고메리 링크스와 레전드 다낭이 도착한 날 치기 좋습니다.</strong> 입국 심사와 골프백 찾는 시간을 더해 티오프를 잡아야 하니 항공편 도착 시각을 함께 알려 주세요. 레전드 다낭은 그렉 노먼 코스와 잭 니클라우스 코스 두 개가 있어, 이틀이면 하루씩 나눠 칠 수 있습니다. 후에 쪽 골든 샌즈는 다낭이 아니라 후에 푸바이 공항에서 가깝습니다.",
    fit: {
      "montgomerie-links-vietnam": "도착일·귀국일",
      "legend-danang-golf-resort": "도착일, 이틀 나눠 36홀",
      "ba-na-hills-golf-club": "야간 라운드, 산 전망",
      "hoiana-shores-golf-club": "호이아나 리조트 숙박",
      "vinpearl-golf-nam-hoi-an": "빈펄 리조트 숙박",
      "laguna-golf-lang-co": "하이반 터널 건너 하루",
      "golden-sands-golf-resort": "후에 여행, 2024년 새 코스",
    },
    night: ["밤에 칠 수 있는 곳이 있나요?", "바나힐스 골프클럽은 조명이 있어 야간 라운드를 상담할 수 있습니다. 공항에서 30~40분, 시내에서 산 쪽으로 들어가는 길이라 저녁 식사와 돌아오는 차량을 함께 잡아 두세요. 야간 운영 날짜와 마지막 티오프는 예약 날짜 기준으로 확인해 드립니다."],
    bookTitle: "다낭 골프장은 어떻게 예약하나요?",
    ask: ["1월 20일 / 4명 / 몽고메리·바나힐스 2라운드", "다낭 골프장 티오프 문의", "골프장 티오프 카톡으로 묻기"],
    bookFacts: [
      "가장 많이 잡는 일정은 3라운드이고, 세 곳을 나눠 치는 경우가 많습니다.",
      "가장 많이 함께 묶는 곳은 레전드 다낭과 바나힐스, 그다음이 몽고메리와 바나힐스입니다. 바닷가 코스 하루, 산 코스 하루로 나누는 일정입니다.",
      "숙소를 함께 잡은 팀은 대부분 시내 4성급 호텔에 묵었습니다.",
    ],
    short: "다낭", scope: "다낭·호이안·후에", range: "다낭·호이안·후에 골프장", kicker: "다낭·호이안 골프 · 한국어 상담", stayWord: "풀빌라·호텔",
    hero: { file: "hero-hoiana", m: [864, 1080], alt: "다낭 남쪽 호이아나 쇼어스 골프클럽 바닷가 코스" },
    near: ["공항 20~30분", "몽고메리·레전드 다낭"],
    coursesLead: "다낭 시내 해안 링크스부터 바나힐 산악 코스, 호이안 남쪽 리조트 코스, 후에 쪽 랑꼬·골든샌즈까지. 카드를 누르면 코스·이동시간·확인할 점을 볼 수 있습니다.",
    airport: "다낭 공항",
    stayTitle: "다낭 숙소 — 풀빌라·호텔", stayLead: "골프장과 저녁 동선을 보고 숙소 위치를 고릅니다. 아래는 상담하는 다낭 풀빌라 실제 사진입니다.",
    stays: [
      { img: "villa-pool.webp", alt: "다낭 4룸 풀빌라 안뜰 수영장", tag: "풀빌라", title: "4~5룸 풀빌라", text: "미케 해변·호쑤언흐엉 길 쪽 단독 빌라. 수영장과 거실이 있어 골프 일행·가족이 한집에 묵기 좋습니다.", who: "4명 넘는 일행·가족" },
      { img: "villa-room.webp", alt: "다낭 풀빌라 침실", tag: "방 구성", title: "방마다 침대·욕실", text: "방 수와 침대 수, 욕실 수를 사진으로 먼저 보여 드리고 인원에 맞는 집을 고릅니다.", who: "방 나눠 쓰는 일행" },
      { img: "hotel-room.webp", alt: "다낭 시내 호텔 객실과 창밖 시내 전망", tag: "호텔", title: "해변·시내 호텔", text: "2~4명이 골프 위주로 움직이면 미케 해변·시내 4성 이하 호텔도 함께 비교합니다. 리조트 안 숙박은 골프장별로 확인합니다.", who: "2~4명 골프 위주" },
    ],
    stayMore: `골프장 안 리조트에 묵는 방법은 <a href="/guide/danang-golf-resort-stay-on-site.html">다낭 골프 리조트 숙박 글</a>에 정리했습니다.`,
    carTitle: "다낭 차량 — 공항·골프장·호이안", carLead: "사람 수보다 골프백·캐리어 수로 차를 고릅니다. 공항 픽업과 골프장 왕복 차를 잡아 드리고, 호이안 저녁이나 바나힐은 하루 차량으로 안내합니다.",
    cars: hubCars("가족·접대 일정. 호이안·바나힐 하루 이동."),
    plans: [
      ["2박 4일 · 2라운드", ["1일차 밤 도착, 미케 해변 숙소", "2일차 몽고메리 링크스, 저녁 시내", "3일차 레전드 다낭, 저녁 호이안", "4일차 새벽 출국"]],
      ["3박 5일 · 3라운드", ["1일차 밤 도착, 풀빌라 체크인", "2일차 레전드 다낭", "3일차 바나힐스(산악 코스)", "4일차 호이아나 쇼어스, 저녁 호이안", "5일차 새벽 출국"]],
    ],
    faq: danangFaq,
  },
  // 12-07: 숙소 사진은 WDR 이미지(원본)\숙소\호텔 리스트\Nha Trang(임페리얼·머큐어), 첫 화면은 골프장사진\나트랑 Anara Bình Tiên 실사. 나트랑 풀빌라 실사는 없어 풀빌라를 내세우지 않는다.
  nhatrang: {
    answer: "깜란 공항에서 20~25분인 KN 골프 링크스가 가깝고, 빈펄은 배나 케이블카로 섬에 건너갑니다.",
    short: "나트랑", scope: "나트랑·깜란", range: "나트랑·깜란 골프장", kicker: "나트랑·깜란 골프 · 한국어 상담", stayWord: "호텔·리조트",
    hero: { file: "hero-anara", m: [1200, 1500], alt: "깜란 남쪽 아나라 빈띠엔 골프클럽 바닷가 그린" },
    near: ["공항 20~25분", "KN 골프 링크스 깜란"],
    coursesLead: "깜란 공항 옆 해안 링크스, 시내 남쪽 다이아몬드베이, 배나 케이블카로 건너가는 혼쩨섬 빈펄, 남쪽 해안 아나라 빈띠엔까지. 카드를 누르면 코스·이동시간·확인할 점을 볼 수 있습니다.",
    airport: "깜란 공항",
    stayTitle: "나트랑 숙소 — 시내·깜란·혼쩨섬", stayLead: "치는 골프장에 맞춰 숙소 위치부터 고릅니다. KN을 치면 깜란 쪽, 빈펄을 치면 선착장이 가까운 시내나 혼쩨섬, 여러 곳을 돌면 시내가 편합니다.",
    stays: [
      { img: "hotel-twin.webp", alt: "머큐어 나트랑 비치 호텔 트윈룸", tag: "트윈룸", title: "침대 두 개 시내 호텔", text: "친구끼리 방을 나눠 쓸 때 고르는 방입니다. 침대 수와 방 크기를 사진으로 먼저 보여 드립니다. 사진은 머큐어 나트랑 비치.", who: "2~4명 친구 일행" },
      { img: "hotel-sea.webp", alt: "머큐어 나트랑 비치 호텔 바다 전망 객실", tag: "바다 전망", title: "바다가 보이는 방", text: "부부·가족 일정은 바다 전망 객실과 조식을 함께 비교합니다. 사진은 머큐어 나트랑 비치 스위트.", who: "부부·가족" },
      { img: "hotel-pool.webp", alt: "임페리얼 나트랑 호텔 옥상 수영장과 바다 전망", tag: "수영장", title: "수영장 있는 호텔", text: "라운드 안 하는 일행이 낮에 쉴 곳이 필요할 때 봅니다. 사진은 임페리얼 나트랑 옥상 수영장.", who: "골프 안 치는 일행이 있을 때" },
    ],
    stayMore: `숙소 위치를 고르는 기준은 <a href="/guide/nha-trang-golf-stay-area-cam-ranh-city-island.html">나트랑 골프 숙소 위치 글</a>에 정리했습니다.`,
    carTitle: "나트랑 차량 — 공항·골프장·선착장", carLead: "깜란 공항과 나트랑 시내는 떨어져 있어 공항 픽업부터 정합니다. 공항 픽업과 골프장·빈펄 선착장 가는 차를 잡아 드리고, 시내 저녁은 하루 차량으로 안내합니다.",
    cars: hubCars("가족·접대 일정. 공항 픽업과 시내 이동."),
    plans: [
      ["2박 4일 · 2라운드", ["1일차 밤 도착, 시내 숙소", "2일차 다이아몬드베이, 저녁 시내", "3일차 KN 골프 링크스, 라운드 뒤 공항 쪽", "4일차 새벽 출국"]],
      ["3박 5일 · 3라운드", ["1일차 밤 도착, 시내 숙소", "2일차 다이아몬드베이", "3일차 빈펄(혼쩨섬, 배·케이블카 시간 더함)", "4일차 KN 골프 링크스, 라운드 뒤 공항 쪽", "5일차 새벽 출국"]],
    ],
    plansMore: `비행기 시각별로 몇 시 티를 잡을지는 <a href="/guide/nha-trang-cam-ranh-golf-course-order.html">나트랑 골프 일정 2박·3박, 어느 골프장부터 칠까요?</a>에 적었습니다.`,
    faq: [
      ["깜란 공항에 도착한 날에도 골프를 칠 수 있나요?", "KN 골프 링크스 깜란이 공항에서 차로 20~25분이라 도착일 라운드에 많이 씁니다. 입국 심사와 골프백 찾는 시간을 더해 티오프를 잡아야 하니 항공편 도착 시각을 같이 알려 주세요."],
      ["빈펄 골프 나트랑은 차로 바로 가나요?", "골프장이 나트랑 앞바다 혼쩨섬에 있어 선착장까지 차로 간 뒤 케이블카나 배로 건너갑니다. 공항에서는 섬 안 이동까지 70~90분을 잡습니다. 골프백을 싣는 방법과 배 시간은 예약 날짜 기준으로 확인해 드립니다."],
      ["숙소는 시내와 깜란 중 어디가 편한가요?", "KN만 치고 돌아가면 깜란 쪽이 이동이 짧고, 두 곳 이상 치거나 저녁을 시내에서 먹으면 시내가 편합니다. 치고 싶은 골프장을 알려 주시면 이동 시간을 넣어 두 가지를 함께 견적으로 비교해 드립니다."],
      ["골프백이 많은데 차량은 어떻게 고르나요?", "2명과 골프백 2개면 7인승, 3명 이상이면 짐 공간이 넉넉한 16인승이 기본입니다. 고급 차량을 원하시면 리무진 밴으로 바꿀 수 있고, 17명부터는 16인승 여러 대로 나눕니다."],
    ],
  },
  // 12-08: 첫 화면은 골프장사진\Eschuri Vũng Bầu 실사(조감도 2장은 안 씀), 숙소 사진은 호텔 리스트\Phu Quoc(빈홀리데이 피에스타·선셋비치·오션펄). 푸꾸옥 풀빌라 실사는 없어 풀빌라를 내세우지 않는다.
  phuquoc: {
    answer: "숲 사이로 치려면 빈펄, 바닷가에서 노을을 보려면 에스츄리 붕바우입니다. 두 곳 모두 섬 북쪽입니다.",
    dim: true, short: "푸꾸옥", scope: "푸꾸옥 북쪽", range: "푸꾸옥 골프장", kicker: "푸꾸옥 골프 · 한국어 상담", stayWord: "호텔·리조트",
    hero: { file: "hero-eschuri", m: [1200, 1500], alt: "푸꾸옥 에스츄리 붕바우 골프장 페어웨이와 바다 노을" },
    near: ["공항 35~50분", "빈펄 골프 푸꾸옥"],
    coursesLead: "숲 사이로 치는 빈펄, 바닷가에서 노을을 보며 치는 에스츄리 붕바우. 두 곳 모두 섬 북쪽에 있어 하루씩 나눠 치기 좋습니다. 카드를 누르면 코스·이동시간·확인할 점을 볼 수 있습니다.",
    airport: "푸꾸옥 공항",
    stayTitle: "푸꾸옥 숙소 — 섬 북쪽·즈엉동", stayLead: "골프장은 섬 북쪽, 식당이 많은 즈엉동 시내는 섬 가운데 서쪽입니다. 골프 이동을 줄이려면 북쪽, 저녁 식사를 즐기려면 즈엉동 시내가 편합니다. 저녁에 갈 곳 가운데 지금 여는 곳은 카톡으로 알려 드려요.",
    stays: [
      { img: "hotel-twin.webp", alt: "빈홀리데이 피에스타 푸꾸옥 트윈룸", tag: "섬 북쪽", title: "골프장 쪽 트윈룸", text: "친구끼리 침대를 따로 쓰고, 아침 티오프에 맞추기 좋은 위치입니다. 사진은 빈홀리데이 피에스타 푸꾸옥.", who: "2~4명 골프 위주" },
      { img: "hotel-sea.webp", alt: "선셋비치 리조트 푸꾸옥 바다 전망 객실", tag: "즈엉동 바다 쪽", title: "바다가 보이는 방", text: "부부·가족 일정은 바다 전망 객실과 조식을 함께 비교합니다. 사진은 선셋비치 리조트.", who: "부부·가족" },
      { img: "hotel-pool.webp", alt: "푸꾸옥 오션펄 호텔 야외 수영장", tag: "즈엉동 수영장", title: "수영장 있는 호텔", text: "라운드 안 하는 일행이 낮에 쉴 곳이 필요할 때 봅니다. 사진은 푸꾸옥 오션펄 호텔.", who: "골프 안 치는 일행이 있을 때" },
    ],
    stayMore: `부모님과 함께라면 <a href="/guide/phu-quoc-parents-golf-stay.html">푸꾸옥 부모님 골프여행 숙소 글</a>에서 방 나누는 방법을 볼 수 있습니다.`,
    carTitle: "푸꾸옥 차량 — 공항·골프장·즈엉동", carLead: "골프장 두 곳이 공항에서 섬 북쪽으로 올라간 곳에 있어 공항 픽업과 골프장 왕복부터 정합니다. 즈엉동 시내 저녁 식사나 빈원더스는 하루 차량으로 안내합니다.",
    cars: hubCars("가족·접대 일정. 공항 픽업과 섬 안 이동."),
    plans: [
      ["2박 4일 · 2라운드", ["1일차 밤 도착, 숙소 체크인", "2일차 오전 빈펄, 저녁 즈엉동 시내 식사", "3일차 오후 에스츄리 붕바우, 저녁 식사 뒤 밤에 공항으로(하루 차량)", "4일차 새벽 비행기로 출국"]],
      ["3박 5일 · 2라운드 + 쉬는 날", ["1일차 밤 도착, 숙소 체크인", "2일차 오전 빈펄, 오후 휴식", "3일차 빈원더스·사파리 또는 바다", "4일차 오후 에스츄리 붕바우, 저녁 식사 뒤 밤에 공항으로(하루 차량)", "5일차 새벽 비행기로 출국"]],
    ],
    faq: [
      ["푸꾸옥에 도착한 날에도 골프를 칠 수 있나요?", "빈펄은 공식 안내 티타임이 오전 6시부터 오후 3시까지이고 공항에서 차로 35~50분 걸립니다. 오전에 도착하는 항공편이면 오후 티오프를 알아볼 수 있습니다. 입국 심사와 골프백 찾는 시간을 더해야 하니 항공편 도착 시각을 같이 알려 주세요."],
      ["빈펄과 에스츄리 붕바우는 어떻게 다른가요?", "빈펄은 숲 사이를 지나는 18홀 파72 코스이고, 에스츄리 붕바우는 2024년에 문을 연 바닷가 18홀 코스입니다. 에스츄리는 조명이 있어 늦은 오후나 야간 라운드도 물어볼 수 있습니다. 야간 운영 날짜와 티타임은 예약 날짜 기준으로 확인해 드립니다."],
      ["빈펄 리조트에 묵지 않아도 빈펄 골프를 예약할 수 있나요?", "숙박과 골프 예약은 따로 확인합니다. 묵는 곳과 날짜·인원을 알려 주시면 외부 투숙객 조건으로 가능한 티타임을 확인해 드립니다."],
      ["골프백이 많은데 차량은 어떻게 고르나요?", "2명과 골프백 2개면 7인승, 3명 이상이면 짐 공간이 넉넉한 16인승이 기본입니다. 고급 차량을 원하시면 리무진 밴으로 바꿀 수 있고, 17명부터는 16인승 여러 대로 나눕니다."],
    ],
  },
};

function regionHubPage(board) {
  const hub = regionHubs[board.key];
  const photos = `/assets/images/${board.key}`;
  const { file, m, alt } = hub.hero;
  const list = courses.filter((course) => boardOf(course) === board.key);
  const items = regionBoardItems(board);
  const others = regionBoards.filter((item) => item.key !== board.key).map((item) => `<a class="button button-quiet" href="/regions/${item.key}.html">${item.name}</a>`).join("");
  const rows = list.map((course) => `<tr><th scope="row"><a href="/golf/${course.slug}.html">${escapeHtml(course.name)}</a></th><td>${escapeHtml(course.region)}</td><td>${escapeHtml(course.holes)}</td><td>${escapeHtml(airportShort(course))}에서 <strong>${escapeHtml(course.drive)}</strong>${course.driveKm ? ` <small>(${escapeHtml(course.driveKm)})</small>` : ""}</td>${hub.fit ? `<td>${escapeHtml(hub.fit[course.slug] ?? (() => { throw new Error(`이런 일정에 칸 없음: ${course.slug}`); })())}</td>` : ""}</tr>`).join("");
  const content = `<section class="hero-x dn-hero${hub.dim ? " dn-dim" : ""}" aria-labelledby="dn-title">
      <picture class="hero-photo"><source media="(max-width: 760px)" srcset="${photos}/${file}-m.webp" width="${m[0]}" height="${m[1]}"><source media="(min-width: 761px)" srcset="${photos}/${file}-1920.webp" width="1920" height="1080"><img src="${photos}/${file}-1920.webp" width="1920" height="1080" fetchpriority="high" alt="${alt}"></picture>
      <div class="shell hero-x-inner">
        <p class="hero-x-kicker">${hub.kicker}</p>
        <h1 id="dn-title">${hub.h1 || `${hub.short} 골프,<br>숙소·차량까지 한 번에`}</h1>
        <p class="hero-x-lead">${hub.answer} 숙소와 <span>차량도 함께 맞춥니다.</span></p>
        ${kakaoOneLineNote(hub.short)}<div class="hero-x-actions"><button class="button button-kakao button-lg js-consult" type="button" data-interest="${hub.short} 골프 일정 상담">카톡으로 ${hub.short} 일정 묻기</button><a class="button button-glass button-lg" href="#region-courses">${hub.short} 골프장 ${list.length}곳 보기</a></div>
        <div class="hub-send-card"><p class="hub-send-title">${hub.short} 문의 때 보낼 것</p><ul><li>날짜</li><li>인원</li><li>골프장 희망(또는 “추천”)</li><li>숙소 희망</li></ul></div>
      </div>
    </section>
    <nav class="breadcrumb shell" aria-label="현재 위치"><a href="/">홈</a><span>›</span><a href="/regions">지역별 골프</a><span>›</span><span aria-current="page">${board.name}</span></nav>
    <section class="section shell dn-page">
      <ul class="dn-facts" aria-label="${hub.short} 상담 범위"><li><strong>골프장 ${list.length}곳</strong><span>${hub.scope}</span></li><li><strong>${hub.near[0]}</strong><span>${hub.near[1]}</span></li><li><strong>숙소·차량</strong><span>${hub.stayWord}·공항 픽업</span></li></ul>
      <nav class="dn-jump" aria-label="이 쪽 차례"><a href="#region-courses">골프장</a><a href="#dn-stay">숙소</a><a href="#dn-car">차량</a><a href="#region-plans">일정 예시</a><a href="#region-booking">예약 순서</a></nav>
      <section class="guide-group" id="region-courses"><h2>${hub.range} <span>${list.length}곳</span></h2><p>${hub.coursesLead}</p><div class="course-grid${list.length === 4 ? " dn-grid-2x2" : list.length === 2 ? " dn-grid-2x2 dn-full-text" : ""}">${list.map((course) => courseCard(course, { price: false, compare: false })).join("")}</div>${rankingLine(board.key)}</section>
      <section class="guide-group course-guide" id="region-airport"><h2>${hub.airportTitle || `${hub.airport}에서 골프장까지`}</h2>${hub.airportLead ? `<p>${hub.airportLead}</p>` : ""}<div class="table-scroll"><table class="airport-table"><caption>평소 교통 기준 차량 이동 시간입니다. 출퇴근 시간·비 오는 날에는 더 걸릴 수 있습니다.</caption><thead><tr><th scope="col">골프장</th><th scope="col">지역</th><th scope="col">규모</th><th scope="col">공항에서 이동</th>${hub.fit ? '<th scope="col">이런 일정에</th>' : ""}</tr></thead><tbody>${rows}</tbody></table></div>${hub.ask ? teeAskBox(...hub.ask) : ""}</section>${hub.night ? `<section class="guide-group course-guide" id="region-night"><h2>${escapeHtml(hub.night[0])}</h2><p>${escapeHtml(hub.night[1])}</p></section>` : ""}
      <section class="guide-group dn-stay" id="dn-stay"><h2>${hub.stayTitle}</h2><p>${hub.stayLead}</p><div class="dn-cards">${hub.stays.map((s) => `<article class="dn-card"><img src="${photos}/${s.img}" width="900" height="600" loading="lazy" decoding="async" alt="${s.alt}"><div><p class="dn-tag">${s.tag}</p><h3>${s.title}</h3><p>${s.text}</p><p class="dn-who">이런 분께: ${s.who}</p></div></article>`).join("")}</div><p>${hub.stayMore}</p></section>
      <section class="guide-group dn-car" id="dn-car"><h2>${hub.carTitle}</h2><p>${hub.carLead}</p><div class="dn-cars">${hub.cars.map((c) => `<article class="dn-car-item"><img src="/assets/images/${c.img}" width="1200" height="900" loading="lazy" decoding="async" alt="${c.title} 차량"><h3>${c.title}</h3><p>${c.text}</p></article>`).join("")}</div><p><a class="text-link" href="/rent">상황별 차량 보기 →</a></p></section>
      <section class="guide-group course-guide" id="region-plans"><h2>${hub.short} 골프 일정 예시</h2><div class="dn-plans">${hub.plans.map(([name, days]) => `<article><h3>${name}</h3><ol>${days.map((day) => `<li>${day}</li>`).join("")}</ol></article>`).join("")}</div><p>항공편·인원에 맞춰 골프장 순서와 티오프를 바꿔 드립니다. 위 일정은 예시입니다.</p>${hub.plansMore ? `<p>${hub.plansMore}</p>` : ""}</section>
      <section class="guide-group course-guide" id="region-price"><h2>${hub.short} 골프 요금 안내</h2><p>${escapeHtml(pricingSummary)}</p><p>${escapeHtml(pricing.split)} 골프·숙소·차량을 함께 물으시면 한 장의 견적으로 받아 볼 수 있습니다.</p></section>
      <section class="guide-group course-guide" id="region-booking"><h2>${hub.bookTitle || `${hub.short} 골프 예약 순서`}</h2><ol><li>날짜·인원·희망 골프장(또는 "추천")·숙소 종류를 카카오톡으로 보냅니다.</li><li>가능한 티타임과 숙소·차량, 포함 조건이 적힌 견적을 받습니다.</li><li>입금 후 예약이 확정되면 바우처를 받습니다.</li></ol><p>${escapeHtml(pricing.howTo)} ${escapeHtml(pricing.reply)}</p>${hub.bookFacts ? bookFactsHtml(hub.short, hub.bookFacts) : ""}</section>
      <section class="guide-group dn-faq" id="dn-faq"><h2>${hub.short} 골프 자주 묻는 질문</h2>${hub.faq.map(([q, a]) => `<details><summary>${escapeHtml(q)}</summary><p>${escapeHtml(a)}</p></details>`).join("")}</section>
      <section class="guide-group"><h2>${board.name} 골프 글 <span>${items.length}</span></h2>${items.length ? `<ul class="guide-list">${items.map((item) => `<li><a href="${item.href}"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.text || "")}</span></a></li>`).join("")}</ul>` : ""}</section>
      <section class="guide-group"><h2>다른 지역 골프</h2><div class="guide-jump">${others}</div></section>
    </section>`;
  const title = hub.title || `${hub.short} 골프 — 골프장 ${list.length}곳 예약·${hub.stayWord.split("·")[0]}·차량 한 번에`;
  const description = `${hub.range} ${list.length}곳의 공항 이동시간과 예약 방법, ${hub.short} ${hub.stayWord}, 공항·골프장 차량까지 한국어로 한 번에 상담합니다. 견적은 날짜·인원에 맞춰 카카오톡으로 드립니다.`;
  return layout({ title, description, pathname: `/regions/${board.key}.html`, active: "regions", content, image: `${board.key}/${file}-1280.webp`, schema: [breadcrumbSchema([["홈", "/"], ["지역별 골프", "/regions"], [board.name, `/regions/${board.key}.html`]]), faqSchema(hub.faq), { "@context": "https://schema.org", "@type": "ItemList", name: `${board.name} 골프장 ${list.length}곳`, itemListElement: list.map((course, i) => ({ "@type": "ListItem", position: i + 1, name: course.name, url: `${site.siteUrl}/golf/${course.slug}.html` })) }] });
}

function regionBoardPage(board) {
  if (regionHubs[board.key]) return regionHubPage(board);
  const items = regionBoardItems(board);
  const courseCount = courses.filter((course) => boardOf(course) === board.key).length;
  // 12-03 전체점검 1주차 7번: 권역(홈·/golf, 예: 호치민권 15)과 게시판(예: 호치민 12) 숫자가 달라 보임 → 제목에 범위를 적는다.
  const countScope = boardScope(board);
  const others = regionBoards.filter((item) => item.key !== board.key).map((item) => `<a class="button button-quiet" href="/regions/${item.key}.html">${item.name}</a>`).join("");
  const content = `<nav class="breadcrumb shell" aria-label="현재 위치"><a href="/">홈</a><span>›</span><a href="/regions">지역별 골프</a><span>›</span><span aria-current="page">${board.name}</span></nav><section class="page-hero"><div class="shell"><p class="eyebrow">지역별 골프 게시판</p><h1>${board.key === "hochiminh" ? `호치민 골프장 추천 ${courseCount}곳: 공항 이동시간·예약 비교` : board.sections ? `${board.name} 골프장 ${board.key === "hochiminh" ? "추천 " : ""}${courseCount}곳${countScope} ${["hanoi", "vungtau", "dalat"].includes(board.key) ? "예약·이동시간·요금 구성" : `${board.key === "hochiminh" ? "그린피" : "가격"}·예약${board.key === "hochiminh" ? "·부킹" : ""}·이동시간`} 안내` : `${board.name} 골프 예약·일정 안내`}</h1><p>${board.lead}</p>${board.key === "hanoi" ? hanoiSendBox : ""}${board.key === "hochiminh" ? `<div class="region-send-card"><p class="region-send-title">호치민 문의 때 보낼 것</p><ul><li>날짜</li><li>인원</li><li>골프장 희망(또는 “추천”)</li><li>숙소 희망</li></ul><div class="dec-hot-box">${xmasWeekendLine}${kakaoOneLineNote("호치민")}<button class="button button-kakao js-consult" type="button" data-interest="호치민 1월 주말 티타임 문의">1월 날짜 카톡으로 먼저 묻기</button></div><p class="region-send-more"><a href="/airport">떤선녓 공항 픽업·패스트트랙만 필요하면 →</a></p></div>` : ""}<div class="guide-jump">${board.key === "hochiminh" ? `<a class="button button-quiet" href="#region-plans">일정 예시 2박4일·3박5일·4박6일</a>` : ""}${others}</div></div></section><section class="section shell">${regionKeywordSections(board)}${board.key === "hochiminh" ? hcmDecSections() : ""}<section class="guide-group"><h2>${board.name} 골프 글 <span>${items.length}</span></h2>${items.length ? `<ul class="guide-list">${items.map((item) => `<li><a href="${item.href}"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.text || "")}</span></a></li>`).join("")}</ul>` : `<p>아직 이 지역 글을 준비 중입니다. 원하는 골프장과 날짜를 알려주시면 상담으로 먼저 안내해 드립니다.</p>`}</section></section><section class="cta-section"><div class="shell cta-inner"><div><p class="eyebrow">${board.name} 골프 상담</p><h2>날짜·인원·희망 골프장을 알려주세요</h2><p>골프장 예약과 숙소·차량까지 일정에 맞춰 한 번에 안내해 드립니다.</p></div><button class="button js-consult" type="button" data-interest="${board.name} 골프 상담">${board.name} 골프 상담하기</button></div></section>`;
  // 11-21 검색 맞춤: 제목은 "<지역> 골프"로 시작(손님 검색어 "호치민 골프"), H1은 "<지역> 골프장 N곳"
  // 11-30 총괄 SEO 1번: 서치콘솔 28일 "호치민 골프장 예약" 검색은 이 쪽이 1위(노출 6, 홈 2) → 호치민은 "골프장 예약"을 맨 앞에, 홈은 "호치민 골프 예약".
  // 12-05 【공통】 검색 노출 지시①: 구글 '호치민 골프 예약·부킹' 1위가 골프장 목록 쪽 → 이 쪽을 대표 쪽으로, 제목·h1에 부킹, 첫 화면·/golf에서 직접 링크.
  // 12-04 검색노출 조사: "호치민 골프장 추천"·"호치민 골프장" 1위(wingolf "추천 7선 (2026): 이동시간·그린피")에 맞춰 추천·그린피를 제목 앞쪽에.
  const title = board.key === "hochiminh" ? `호치민 골프장 추천·예약·부킹 ${courseCount}곳 (2026) — 그린피·공항 이동시간 비교` : board.sections ? `${board.name} 골프 — 골프장 ${courseCount}곳 ${["hanoi", "vungtau", "dalat"].includes(board.key) ? "예약·이동시간·요금 구성" : "가격·예약·이동시간"}` : `${board.name} 골프 예약·일정 안내`;
  const description = board.sections
    ? `${board.name} 골프장 ${courseCount}곳의 공항 이동시간과 요금 구성·예약 방법${board.key === "hochiminh" ? ", 성수기 티타임·단체·결제 질문 10가지" : ""}, ${board.name} 골프 글을 모았습니다. 날짜·인원·희망 골프장을 알려주시면 숙소·차량까지 한국어로 상담합니다.`
    : `${board.lead} 날짜·인원·희망 골프장을 알려주시면 골프장 예약과 숙소·차량까지 한국어로 상담합니다.`;
  return layout({ title, description, pathname: `/regions/${board.key}.html`, active: "regions", content, schema: [breadcrumbSchema([["홈", "/"], ["지역별 골프", "/regions"], [board.name, `/regions/${board.key}.html`]]), ...(board.key === "hochiminh" ? [faqSchema(hcmDecFaq), { "@context": "https://schema.org", "@type": "ItemList", name: `${board.name} 골프장 ${courseCount}곳`, itemListElement: courses.filter((course) => boardOf(course) === board.key).map((course, i) => ({ "@type": "ListItem", position: i + 1, name: course.name, url: `${site.siteUrl}/golf/${course.slug}.html` })) }] : [])] });
}

// 지도 쪽(/map, 2026-11-22 총괄): 골프장 66곳 중심. 누르면 공항 시간(골프장 상세의 drive 그대로)과 가까운 숙소(풀빌라 동네, 직선거리)가 나온다.
// 지도 코드·CSS는 풀빌라 사이트 지도와 같은 파일(public/assets/js/site-map.js = hochiminh-poolvilla js/villa-map.js). 자료는 src/map-data.json.
const mapData = JSON.parse(readFileSync(new URL("./map-data.json", import.meta.url), "utf8"));
const mapKm = (a, b) => { const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r; const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2; return Math.round(2 * 6371 * Math.asin(Math.sqrt(h))); };
const MAP_STAY_KM = 45;
const mapCoordOf = (course) => { const c = mapData.courses.find((x) => x.slug === course.slug); if (!c) throw new Error(`지도 좌표 없음: ${course.slug}`); return c; };
const nearStays = (course) => { const c = mapCoordOf(course); return mapData.stays.map((st) => ({ ...st, km: mapKm(c, st) })).filter((st) => st.km <= MAP_STAY_KM).sort((a, b) => a.km - b.km).slice(0, 3); };
const mapCourseFacts = (course) => {
  const stays = nearStays(course);
  const air = `✈️ ${escapeHtml(airportShort(course))}에서 차로 ${escapeHtml(course.drive)}${course.driveKm ? ` (${escapeHtml(course.driveKm)})` : ""}`;
  const stay = stays.length ? `🏠 가까운 풀빌라 동네(직선) ${stays.map((st) => `<a href="${st.url}" target="_blank" rel="noopener">${escapeHtml(st.label)} 약 ${st.km}km</a>`).join(" · ")}` : "🏠 숙소는 지역에 맞춰 상담으로 안내";
  return { air, stay };
};
function mapPage() {
  const pathname = "/map";
  const regionsOnMap = golfAreas.map((area) => ({ area, list: courses.filter((course) => course.area === area.key) })).filter((r) => r.list.length);
  const areas = regionsOnMap.map(({ area, list }) => {
    const pts = list.map(mapCoordOf);
    const lat = pts.reduce((n, p) => n + p.lat, 0) / pts.length;
    const lon = pts.reduce((n, p) => n + p.lon, 0) / pts.length;
    return { id: `region-${area.key}`, label: area.name, title: `${area.name} 골프장 ${list.length}곳`, lat: +lat.toFixed(4), lon: +lon.toFixed(4), n: list.length, b: [[Math.min(...pts.map((p) => p.lat)), Math.min(...pts.map((p) => p.lon))], [Math.max(...pts.map((p) => p.lat)), Math.max(...pts.map((p) => p.lon))]] };
  });
  const golf = courses.map((course) => {
    const c = mapCoordOf(course);
    const f = mapCourseFacts(course);
    const approx = c.precision === "approx";
    return { slug: course.slug, name: course.name, short: course.shortName, area: course.area, region: course.region, lat: c.lat, lon: c.lon, url: `/golf/${course.slug}.html`, approx, pop: `<strong class="mk-pop-title">${escapeHtml(course.name)}</strong><br><span class="mk-pop-sub">${escapeHtml(course.region)} · ${escapeHtml(course.holes)}${approx ? " · 대략 위치(지역 중심)" : ""}</span><br>${f.air}<br>${f.stay}<br><a href="/golf/${course.slug}.html">골프장 자세히 보기 →</a><br><a href="/golf/${course.slug}.html#quick-quote">빠른 견적 →</a>` };
  });
  const stays = mapData.stays.map((st) => ({ label: `${st.label} ${st.n}채`, lat: st.lat, lon: st.lon, pop: `<strong class="mk-pop-title">🏠 ${escapeHtml(st.label)} 풀빌라 ${st.n}채</strong><br><span class="mk-pop-sub">동네 중심 위치(실제 집 위치 아님)</span><br><a href="${st.url}" target="_blank" rel="noopener">이 동네 풀빌라 보기 →</a><br><a href="${golfComboPath}">⛳ 숙소와 골프 한 번에 견적 →</a>` }));
  const data = { areas, golf, stays, startAll: true, sideKm: 150 };
  const approxN = golf.filter((g) => g.approx).length;
  const panel = ({ area, list }) => `<section class="map-panel" id="region-${area.key}" data-area="region-${area.key}" aria-labelledby="region-${area.key}-title"><h3 id="region-${area.key}-title">⛳ ${escapeHtml(area.name)} <small>골프장 ${list.length}곳</small></h3><p class="map-facts">공항 기준: ${escapeHtml(area.airport)}. 시간은 골프장 상세의 평소 교통 기준, 숙소 거리는 풀빌라 동네 중심까지 직선거리입니다.</p><ul class="map-villas">${list.map((course) => {
    const f = mapCourseFacts(course);
    const approx = mapCoordOf(course).precision === "approx";
    return `<li class="map-villa map-course"><div class="map-villa-text"><strong>${escapeHtml(course.name)}${approx ? " <small>(지도는 대략 위치)</small>" : ""}</strong><span class="map-course-meta">${escapeHtml(course.region)} · ${escapeHtml(course.holes)}</span><span class="map-course-meta">${f.air}</span><span class="map-course-meta">${f.stay}</span><span class="map-villa-btns"><a href="/golf/${course.slug}.html" class="map-btn">자세히</a><a href="/golf/${course.slug}.html#quick-quote" class="map-btn map-btn-qq">빠른 견적</a></span></div></li>`;
  }).join("")}</ul></section>`;
  const villaMapUrl = "https://hochiminhpoolvilla.com/map/hochiminh-pool-villa-map.html";
  const content = `<section class="page-hero"><div class="shell"><p class="eyebrow">지도로 보기</p><h1>지도로 보는 베트남 골프장 ${courses.length}곳</h1><p>골프장을 누르면 공항에서 걸리는 시간과 가까운 풀빌라 동네가 나옵니다. 지역 단추를 누르면 그 지역 골프장만 모아 보여 드립니다.</p></div></section>
<div class="map-page"><div class="map-main">
<div class="map-wrap"><div id="villaMap" class="map-canvas" role="region" aria-label="베트남 골프장과 풀빌라 동네 지도"><noscript><p class="map-noscript">지도는 자바스크립트가 켜져 있어야 보입니다. 아래 지역 목록으로도 모두 보실 수 있습니다.</p></noscript></div>
<div class="map-layers" role="group" aria-label="지도에 보일 것"><button type="button" class="map-chip" aria-pressed="true" data-layer="golf-hcm">⛳ 호치민권 골프장</button><button type="button" class="map-chip" aria-pressed="true" data-layer="golf-all">⛳ 다른 지역 골프장</button><button type="button" class="map-chip" aria-pressed="true" data-layer="stay">🏠 풀빌라 동네</button></div></div>
<div class="map-side"><nav class="map-areas" aria-label="지역 고르기">${regionsOnMap.map(({ area, list }) => `<a href="#region-${area.key}" class="map-area-btn" data-area-btn="region-${area.key}">${escapeHtml(area.name)} <b>${list.length}</b></a>`).join("")}</nav>
<div class="map-panels" id="mapPanels">${regionsOnMap.map(panel).join("\n")}</div>
<div class="map-actions"><a href="${golfComboPath}" class="button button-kakao">⛳ 골프·숙소·차량 한 번에 견적</a><a href="${villaMapUrl}" class="button button-quiet" target="_blank" rel="noopener">풀빌라 지도 보기</a></div>
<p class="map-note">골프장 ${courses.length}곳 중 ${approxN}곳은 지도 자료에 골프장 자리가 없어 그 지역 중심에 놓았습니다(점선 표시). 풀빌라는 동네 중심 위치만 보여 드립니다. 지도 © OpenStreetMap 기여자.</p></div>
</div></div>
<script type="application/json" id="mapData">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>
<script src="/assets/vendor/leaflet/leaflet.js"></script><script src="/assets/js/site-map.js"></script>`;
  return layout({ title: `지도로 보는 베트남 골프장 ${courses.length}곳`, description: `베트남 골프장 ${courses.length}곳을 한 지도에서 봅니다. 골프장을 누르면 공항에서 걸리는 시간과 가까운 풀빌라 동네가 나오고, 상세와 빠른 견적으로 바로 갑니다.`, pathname, active: "golf", content, keywords: ["베트남 골프장 지도", "호치민 골프장 지도", "하노이 골프장 지도", "다낭 골프장 위치", "골프장 가까운 숙소"], schema: [breadcrumbSchema([["홈", "/"], ["지도로 보기", pathname]])] }).replace("</head>", `<link rel="stylesheet" href="/assets/vendor/leaflet/leaflet.css">\n</head>`);
}
// 손님이 찾는 답(hub-answers.mjs). {{slug|이름}} → 골프장 링크, {{t:slug}} → 공항 이동시간
const answerCourse = (slug) => { const course = courses.find((item) => item.slug === slug); if (!course) throw new Error(`hub-answers: 없는 골프장 ${slug}`); return course; };
const answerText = (text) => escapeHtml(text).replace(/\{\{t:([a-z0-9-]+)\}\}/g, (_, slug) => escapeHtml(answerCourse(slug).drive)).replace(/\{\{([a-z0-9-]+)\|([^}]+)\}\}/g, (_, slug, label) => `<a href="/golf/${answerCourse(slug).slug}.html">${label}</a>`);
const regionAnswerSection = (region) => `<section class="guide-group hub-answer" id="answer-${region.key}"><h2>${region.title}</h2>${region.paras.map((text) => `<p>${answerText(text)}</p>`).join("")}<div class="table-scroll"><table class="airport-table"><caption>${region.airport}에서 평소 교통으로 걸리는 시간입니다. 출퇴근 시간과 비 오는 날에는 더 걸립니다.</caption><thead><tr><th scope="col">골프장</th><th scope="col">이런 날에</th><th scope="col">공항에서</th></tr></thead><tbody>${region.rows.map(([slug, when]) => { const course = answerCourse(slug); return `<tr><th scope="row"><a href="/golf/${slug}.html">${escapeHtml(course.name)}</a></th><td>${escapeHtml(when)}</td><td><strong>${escapeHtml(course.drive)}</strong> <small>(${escapeHtml(course.holes)})</small></td></tr>`; }).join("")}</tbody></table></div><h3>${region.dayTitle}</h3><ol>${region.day.map((text) => `<li>${answerText(text)}</li>`).join("")}</ol><p class="hub-more"><a href="/regions/${region.key}.html">${region.more} →</a></p></section>`;
const hubAnswerSection = (answer) => `<section class="guide-group hub-answer"><h2>${answer.title}</h2>${answer.items.map(([title, text]) => `<h3>${title}</h3><p>${answerText(text)}</p>`).join("")}</section>`;
function regionsPage() {
  const boardCards = regionBoards.map((board) => `<li><a href="/regions/${board.key}.html"><strong>${board.name} 골프 게시판 <em>${regionBoardItems(board).length}개 글</em></strong><span>${board.lead}</span></a></li>`).join("");
  const content = `<section class="page-hero"><div class="shell"><p class="eyebrow">베트남 골프</p><h1>지역별 베트남 골프: 공항에서 가까운 골프장과 하루 일정</h1><p>하노이, 다낭, 나트랑, 푸꾸옥, 호치민에서 어느 골프장이 공항과 가깝고 하루를 어떻게 쓰면 되는지 지역마다 적었습니다.</p><div class="guide-jump"><a class="button button-quiet" href="/map">🗺️ 지도로 보기</a>${regionBoards.map((board) => `<a class="button button-quiet" href="/regions/${board.key}.html">${board.name}</a>`).join("")}</div></div></section><section class="section shell">${regionAnswers.map(regionAnswerSection).join("")}<section class="guide-group"><h2>지역별 골프 게시판</h2><ul class="guide-list">${boardCards}</ul></section><div class="region-list">${regions.map((region, index) => `<article><span>${String(index + 1).padStart(2, "0")}</span><div><p class="eyebrow">${region.emphasis}</p><h2>${region.name}</h2><p>${region.text}</p></div><button class="button button-quiet js-consult" type="button" data-interest="${region.name} 골프 상담">상담하기</button></article>`).join("")}</div></section>`;
  return layout({ title: "하노이·다낭·나트랑·푸꾸옥·호치민 골프장, 공항 거리와 하루 일정", description: "하노이, 다낭, 나트랑, 푸꾸옥, 호치민 골프장을 공항에서 걸리는 시간으로 비교하고 지역마다 하루 일정을 적었습니다. 붕따우와 달랏 글도 모아 볼 수 있습니다.", pathname: "/regions", active: "regions", content });
}

function servicesPage() {
  // 숙소(아파트·풀빌라) 목록은 자매 사이트 호치민풀빌라로 바로 연결(새 탭). 차량만 사이트 안 자료로 간다.
  const links = {
    apartment: `<a class="button" href="${poolvilla.apartmentList}" target="_blank" rel="noopener">${poolvilla.name}에서 아파트 보기</a>`,
    villa: `<a class="button" href="${poolvilla.villaList}" target="_blank" rel="noopener">${poolvilla.name}에서 풀빌라 보기</a>`,
    vehicle: `<a class="button" href="/rent">상황별 차량 렌트 보기</a><a class="button button-outline" href="/services/vehicle.html">차량 종류 보기</a>`,
  };
  const content = `<section class="page-hero"><div class="shell"><p class="eyebrow">숙소·차량</p><h1>${servicesAnswer.h1}</h1><p>${answerText(servicesAnswer.lead)}</p></div></section><section class="section shell">${hubAnswerSection(servicesAnswer)}<div class="service-list">${services.map((service) => `<article id="${service.slug}"><img src="/assets/images/${service.image}" width="1200" height="700" loading="lazy" decoding="async" alt="${service.name} 상담"><div><p class="eyebrow">연계 서비스</p><h2>${service.name}</h2><p>${service.text}</p><p class="muted">인원, 이용 날짜와 골프 일정을 알려주시면 적합한 조건을 함께 확인합니다.</p><div class="inline-actions">${links[service.slug]}<button class="button button-outline js-consult" type="button" data-interest="${service.name} 상담">상담하기</button></div></div></article>`).join("")}</div></section>`;
  return layout({ title: "호치민 골프 숙소와 차량 상담", description: "호치민 골프여행에 필요한 아파트·풀빌라 숙소와 골프장 왕복·공항 픽업 차량을 라운드 일정과 인원에 맞춰 한국어로 함께 상담합니다. 숙소·차량·골프 부킹을 한 번에 견적으로 받아 보세요.", pathname: "/services", active: "services", content });
}

// 숙소 목록 2쪽은 짧은 소개 + 자매 사이트 호치민풀빌라 목록 연결만 남긴다(2026-11-20). 상세 19쪽은 풀빌라 사이트로 308.
function lodgingIntroPage({ eyebrow, heading, kind, listUrl, title, description, pathname, topLink = "" }) {
  const content = `<section class="page-hero"><div class="shell"><p class="eyebrow">${eyebrow}</p><h1>${heading}</h1>${topLink}<p>골프 일정에 맞는 ${kind}는 자매 사이트 ${poolvilla.name}에서 안내합니다. 사진과 객실 구성은 아래 버튼으로 호치민풀빌라 목록을 열어 보시고, 골프장·차량과 함께 잡을 날짜와 인원은 카카오톡으로 알려 주세요.</p></div></section><section class="section shell"><div class="compact-copy"><p class="eyebrow">자매 사이트 안내</p><h2>${poolvilla.name}의 ${kind} 목록</h2><p>${kind} 정보는 ${poolvilla.name}에서 한곳에 모아 관리합니다. 가능 여부와 조건은 이용 날짜와 인원에 따라 달라 상담 시 확인합니다.</p><div class="inline-actions"><a class="button" href="${listUrl}" target="_blank" rel="noopener">${poolvilla.name}에서 ${kind} 목록 보기</a><button class="button button-outline js-consult" type="button" data-interest="골프 일정 ${kind} 상담">카카오톡으로 상담하기</button></div></div></section>`;
  return layout({ title, description, pathname, active: "services", content });
}

function apartmentsPage() {
  return lodgingIntroPage({ eyebrow: "아파트", heading: "호치민 아파트 안내", kind: "아파트", listUrl: poolvilla.apartmentList, title: "호치민 골프 아파트 안내", description: `호치민 골프여행 아파트는 자매 사이트 ${poolvilla.name}에서 사진·객실 구성과 함께 안내합니다. 골프장·차량과 함께 잡을 날짜와 인원을 카카오톡으로 보내 주시면 가능 여부와 조건을 확인해 드립니다.`, pathname: "/services/apartments.html" });
}

function villasPage() {
  return lodgingIntroPage({ eyebrow: "풀빌라", heading: "호치민 풀빌라 안내", kind: "풀빌라", listUrl: poolvilla.villaList, title: "호치민 골프 풀빌라 안내", description: `호치민 단체 골프여행 풀빌라는 자매 사이트 ${poolvilla.name}에서 사진·객실 구성과 함께 안내합니다. 골프장·차량과 함께 잡을 날짜와 인원을 카카오톡으로 보내 주시면 가능 여부와 조건을 확인해 드립니다.`, pathname: "/services/villas.html", topLink: `<p class="villa-site-cta"><a class="button button-lg" href="${poolvilla.villaList}?from=xg-services" data-cta="villa-site">풀빌라 37채 전용 사이트 →</a></p>` });
}

// ── 요청서 카드(2026-11-23 총괄: 공항 픽업·패스트트랙 / 묶음 견적) ───────────────────
// public/assets/js/req-card.js가 고른 칩을 요약해 복사하고 data-go(카톡 /go/)로 보낸다. 견적기·가격은 건드리지 않는다.
const reqChip = (attrs, label, pressed = false) => `<button type="button" class="qq-chip" aria-pressed="${pressed}" ${attrs}>${label}</button>`;
const reqGroup = (field, legend, chips, { multi = false, required = false, input = "" } = {}) => `<fieldset class="qq-group" data-field="${field}"${multi ? " data-multi" : ""}${required ? " data-required" : ""}><legend>${legend}</legend><div class="qq-chips">${chips}</div>${input}</fieldset>`;
const reqDate = (extra = "") => reqGroup("날짜", "날짜", `${reqChip('data-date="sat0"', "이번 주 토")}${reqChip('data-date="sat1"', "다음 주 토")}${extra}${reqChip("data-pick", "직접 고르기")}`, { required: true, input: `<input class="qq-input" type="date" hidden aria-label="날짜 직접 고르기">` });
const reqPeople = (list) => reqGroup("인원", "인원", `${list.map((n) => reqChip(`data-v="${n}명"`, `${n}명`)).join("")}${reqChip("data-pick", "직접")}`, { required: true, input: `<input class="qq-input" type="number" min="1" max="99" inputmode="numeric" placeholder="인원 수" hidden aria-label="인원 직접 입력">` });
const reqFoot = (label, before = "") => `${before}<button class="button button-kakao button-lg req-send" type="button">${label}</button><p class="qq-status" role="status" aria-live="polite"></p><textarea class="qq-fallback" readonly hidden aria-label="요청 요약"></textarea>`;

const airportGo = "/go/airport-pickup";
function airportReqCard() {
  return `<section class="req-card shell" id="req" aria-labelledby="req-title" data-go="${airportGo}" data-head="[신짜오골프 공항 픽업·패스트트랙 요청]">
      <div class="qq-head"><p class="eyebrow">1분 요청서</p><h2 id="req-title">골라서 복사하고, 카톡에 붙여 보내기</h2><p>로그인·결제 없이, 고른 내용이 요약으로 복사됩니다. 카톡이 열리면 붙여넣고 직접 보내 주세요. 복사가 안 되면 편명·도착일과 시각·인원·짐을 적어 보내 주세요. 접수와 예약 확정은 담당자 답변으로 확인해 주세요.</p></div>
      ${reqGroup("필요한 것", "필요한 것 <small>(여러 개 가능)</small>", [["공항 픽업(도착)", "공항 픽업", true], ["공항 샌딩(출국)", "공항 샌딩"], ["입국 패스트트랙", "입국 패스트트랙"], ["출국 패스트트랙", "출국 패스트트랙"]].map(([v, label, on]) => reqChip(`data-v="${v}"`, label, !!on)).join(""), { multi: true, required: true })}
      ${reqDate()}
      ${reqPeople([1, 2, 3, 4, 8])}
      ${reqGroup("짐", "짐 <small>(선택)</small>", [["골프백 있음", "골프백"], ["캐리어 3개 이상", "캐리어 많음"], ["유모차·어린이 동반", "유모차·어린이"]].map(([v, label]) => reqChip(`data-v="${v}"`, label)).join(""), { multi: true })}
      ${reqGroup("도착 후 가는 곳", "도착 후 가는 곳 <small>(선택)</small>", ["시내 호텔·아파트", "풀빌라", "바로 골프장", "아직 모름"].map((v) => reqChip(`data-v="${v}"`, v)).join(""))}
      <label class="req-text">편명·도착 시각 <small>(알면)</small><input class="qq-input" type="text" data-field="편명·시각" placeholder="예: VJ861 22:40 도착" autocomplete="off"></label>
      ${reqFoot("카톡으로 요청 보내기")}
      <p class="qq-note">차량·패스트트랙 가능 여부와 요금은 날짜·인원·짐에 따라 달라 견적으로 안내합니다. 홈페이지에서는 결제하지 않습니다.</p>
    </section>`;
}

function comboReqCard() {
  return `<section class="req-card shell combo-card" id="combo" aria-labelledby="combo-title" data-go="${golfComboPath}" data-head="[신짜오골프 골프·숙소·차량 한 번에 견적]">
      <div class="qq-head"><p class="eyebrow">1월 성수기 · 주말 티타임은 먼저 찹니다</p><h2 id="combo-title">골프·숙소·차량, 한 장의 견적으로</h2><p>골프장·숙소·공항 차량을 따로 알아보지 마세요. 날짜·인원을 골라 요약을 카톡에 붙여 보내 주시면 세 가지를 묶어 견적 드립니다.</p></div>
      ${reqDate(reqChip('data-v="1월 중(날짜 상담)"', "1월 중"))}
      ${reqPeople([2, 4, 8, 12])}
      ${reqGroup("라운드", "라운드 수", ["1회", "2회", "3회", "4회 이상"].map((v) => reqChip(`data-v="${v}"`, v)).join(""))}
      ${reqGroup("숙소", "숙소", [["풀빌라", "풀빌라"], ["아파트", "아파트"], ["호텔", "호텔"], ["숙소 필요 없음", "필요 없음"]].map(([v, label]) => reqChip(`data-v="${v}"`, label)).join(""))}
      ${reqGroup("차량", "차량 <small>(기본 포함, 빼려면 누르기)</small>", [["공항 픽업·샌딩", "공항 픽업·샌딩", true], ["숙소↔골프장 왕복", "골프장 왕복", true], ["입국 패스트트랙", "입국 패스트트랙"]].map(([v, label, on]) => reqChip(`data-v="${v}"`, label, !!on)).join(""), { multi: true })}
      <label class="req-text">희망 골프장 <small>(알면)</small><input class="qq-input" type="text" data-field="희망 골프장" placeholder="예: 롱탄, 트윈도브 / 아직 모름" autocomplete="off"></label>
      ${reqFoot("카톡으로 묶음 견적 받기")}
      <p class="qq-note">티오프·숙소·차량 가능 여부와 요금은 상담 때 확인합니다. <a href="/airport">공항 픽업·패스트트랙만 필요하면 →</a></p>
      ${cancelPolicyMini}
    </section>`;
}

// 주제 모음(가격·예약·일정) 1분 요청서(2026-11-23): 방문 2·3위 쪽에서 바로 카톡 견적. 금액은 적지 않는다.
function hubReqCard(hub) {
  const t = { price: ["같은 조건으로 가격 받기", "날짜·인원·홀 수를 고르면 이 조건이 요약으로 복사됩니다. 그린피·캐디·카트·차량을 나눠 견적 드립니다.", "카톡으로 가격 받기"], booking: ["티타임 가능 여부부터 확인", "날짜·인원·홀 수를 고르면 요약이 복사됩니다. 골프장 회신을 받아 티오프를 알려 드립니다.", "카톡으로 예약 문의"], itinerary: ["일정 그대로 상담 받기", "날짜·인원·라운드 수를 고르면 요약이 복사됩니다. 골프장·이동 순서를 맞춰 드립니다.", "카톡으로 일정 상담"] }[hub.key] || ["카톡으로 바로 상담", "날짜·인원을 고르면 요약이 복사됩니다.", "카톡으로 보내기"];
  return `<section class="req-card shell" id="req" aria-labelledby="req-title" data-go="/go/quick-golf" data-head="[신짜오골프 ${escapeHtml(hub.label)} 문의]">
      <div class="qq-head"><p class="eyebrow">1분 요청서 · 1월은 주말 티타임이 먼저 찹니다</p><h2 id="req-title">${t[0]}</h2><p>${t[1]}</p></div>
      ${reqDate(reqChip('data-v="1월 중(날짜 상담)"', "1월 중"))}
      ${reqPeople([2, 4, 8, 12])}
      ${reqGroup("홀·라운드", "홀·라운드", ["18홀 1회", "18홀 2회", "36홀(하루 2번)", "라운드 3회 이상"].map((v) => reqChip(`data-v="${v}"`, v)).join(""))}
      ${reqGroup("함께 필요한 것", "함께 필요한 것 <small>(여러 개 가능)</small>", [["공항·골프장 차량", "차량"], ["숙소(풀빌라·호텔)", "숙소"], ["입국 패스트트랙", "패스트트랙"], ["골프채 대여(호치민 라운드)", "골프채 대여"]].map(([v, label]) => reqChip(`data-v="${v}"`, label)).join(""), { multi: true })}
      <label class="req-text">희망 골프장 <small>(알면)</small><input class="qq-input" type="text" data-field="희망 골프장" placeholder="예: 롱탄, 트윈도브 / 아직 모름" autocomplete="off"></label>
      ${reqFoot(t[2], kakaoPasteNote)}
      <p class="qq-note">요금은 날짜·인원·홀 수·티타임에 따라 달라 견적으로 안내합니다. 홈페이지에서는 결제하지 않습니다.</p>
    </section>`;
}

function airportPage() {
  const faqs = [
    ["비행기가 늦게 도착하면 기사는 어떻게 하나요?", "편명을 함께 보내 주시면 실제 도착 시각에 맞춰 기사 일정을 잡습니다. 지연 때 대기 조건은 예약할 때 미리 안내해 드립니다."],
    ["밤늦게·새벽에 도착해도 픽업되나요?", "네. 늦은 밤·새벽 도착도 상담합니다. 시간대에 따라 요금이 달라질 수 있어 편명과 도착 시각을 보내 주시면 견적으로 안내합니다."],
    ["패스트트랙은 무엇이고 언제까지 신청해야 하나요?", "입국 심사나 출국 심사를 전용 줄로 안내하는 서비스입니다. 호치민 떤선녓 공항에 도착하시면 비행기에서 내려 입국심사장 쪽으로 오시는 곳에 LOVE VIETNAM 피켓을 든 공항 직원이 기다리고 있습니다. 손님 이름 피켓은 출구에서 만나는 기사가 듭니다. 여권 이름과 편명이 필요해 미리 신청할수록 확실합니다. 맞이하는 위치와 끝나는 지점은 예약 때 안내합니다."],
    ["골프백이 있으면 어떤 차가 맞나요?", "2명과 골프백 2개는 7인승, 3명 이상이면 16인승이 기본입니다(가장 경제적). 고급 차량을 원하면 카니발 7인승·9인승 리무진 밴을 안내합니다. 인원과 골프백·캐리어 수를 함께 알려 주세요."],
    ["공항 픽업 때 환전이나 식사도 할 수 있나요?", "공항과 숙소 사이를 편하게 모셔다드려요. 차량은 중간에 들르지 않으니 환전이나 식사는 짐 푸신 뒤에 따로 다녀오시면 편하세요. 여러 곳을 들르고 싶으시면 하루 차량으로 견적을 드립니다."],
    ["공항에서 바로 골프장으로 갈 수 있나요?", "네. 도착일 라운드는 입국 심사·짐 찾기 시간과 공항→골프장 이동시간을 더해 티오프를 잡습니다. 골프장마다 공항 이동시간을 표로 정리해 두었습니다."],
  ];
  const services = [
    ["공항 픽업", "도착", "출구에서 기사가 이름 피켓으로 맞이하고 숙소까지 바로 모십니다. 골프장으로 바로 가시는 차는 따로 견적에 넣어 드립니다.", "편명·도착 시각, 인원, 골프백·캐리어 수, 숙소 주소"],
    ["공항 샌딩", "출국", "숙소에서 짐을 싣고 출국 시간에 맞춰 공항으로 바로 모십니다. 골프장에서 떠나시는 차는 따로 견적에 넣어 드립니다.", "출국 편명·시각, 출발 장소, 인원·짐 수"],
    ["입국 패스트트랙", "도착", "공항 직원이 맞이해 입국 심사를 전용 줄로 안내합니다. 부모님·아이 동반, 단체에 많이 씁니다.", "여권 영문 이름, 편명, 인원(성인·아동)"],
    ["출국 패스트트랙", "출국", "체크인 뒤 출국 심사를 전용 줄로 안내합니다.", "여권 영문 이름, 출국 편명, 인원"],
  ];
  const content = `<nav class="breadcrumb shell" aria-label="현재 위치"><a href="/">홈</a><span>›</span><span aria-current="page">공항 픽업·패스트트랙</span></nav>
    <section class="page-hero page-hero-photo" style="--hero-img:url('/assets/images/service-vehicle.webp')"><div class="shell"><p class="eyebrow">공항 픽업·샌딩 · 패스트트랙</p><h1>호치민 공항 픽업·골프 픽업·패스트트랙, <span class="nowrap">카톡으로 예약 문의</span></h1><p>떤선녓 국제공항(탄손넛 공항)에서 숙소까지, 공항과 골프장을 오가는 호치민 골프 픽업까지. 편명·인원·짐만 보내 주시면 차량과 패스트트랙을 함께 잡아 드립니다.</p><div class="hero-x-actions"><a class="button button-kakao" href="#req">1분 요청서 쓰기</a><a class="button button-glass" href="${airportGo}">카톡 바로 문의</a></div><div class="airport-send-card"><p class="airport-send-title">픽업 문의 때 보낼 것</p><ul><li>편명</li><li>도착일과 현지 시각</li><li>인원</li><li>숙소명</li><li>캐리어와 골프백 개수</li></ul><p class="airport-send-ft">차량 없이 패스트트랙만이면 요청서에 기본 선택된 ‘공항 픽업’을 눌러 해제하고 보내 주세요.</p></div></div></section>
    ${airportReqCard()}
    <section class="section shell"><div class="section-heading"><div><p class="eyebrow">도착하는 날</p><h2>비행기에서 숙소까지 이렇게 진행됩니다</h2></div></div>
      <ol class="airport-steps"><li><strong>예약 확정</strong><span>편명·인원·짐을 보내 주시면 차량과 패스트트랙을 확정하고 기사 정보를 카톡으로 보내 드립니다.</span></li><li><strong>입국 패스트트랙 <small>(신청 시)</small></strong><span>비행기에서 내려 입국심사장 쪽으로 오시면 LOVE VIETNAM 피켓을 든 공항 직원이 맞이해 입국 심사를 전용 줄로 안내합니다.</span></li><li><strong>짐 찾기</strong><span>골프백·캐리어를 모두 받은 뒤 출구로 나옵니다.</span></li><li><strong>기사 미팅</strong><span>출구에서 이름 피켓을 든 기사를 만납니다. 손님 단톡방에서 기사가 실시간 위치를 알려 드립니다.</span></li><li><strong>숙소 도착</strong><span>시내 숙소나 풀빌라까지 바로 모십니다. 골프장으로 바로 가시는 차는 따로 견적에 넣어 드립니다.</span></li></ol>
    </section>
    <section class="section section-tint"><div class="shell"><div class="section-heading"><div><p class="eyebrow">맡길 수 있는 것</p><h2>네 가지를 한 번에 또는 따로</h2></div></div>
      <div class="option-grid">${services.map(([name, tag, text, need]) => `<article><span>${tag}</span><h3>${name}</h3><p>${text}</p><p class="airport-need"><b>보내 주실 것</b> ${need}</p></article>`).join("")}</div>
    </div></section>
    <section class="ops-section" aria-labelledby="ops-title"><div class="shell ops-inner">
      <figure class="ops-shot"><img src="/assets/images/ops/zalo-pickup.webp" alt="손님 전용 단톡방 실제 운영 화면(이름·사진·지도는 가림)" width="440" height="905" loading="lazy"><figcaption>실제 공항 픽업 단톡방(개인정보 가림)</figcaption></figure>
      <div class="ops-copy"><p class="eyebrow">신짜오만의 방식</p><h2 id="ops-title">"어디세요?" 할 필요 없이</h2>
        <ol class="ops-list"><li><strong>손님 한 팀마다 기사와 전용 단톡방</strong><span>도착 전에 기사 이름·차량 정보를 받고, 같은 방에서 바로 연락합니다.</span></li><li><strong>기사가 실시간 위치 공유</strong><span>출구에 나오기 전부터 기사가 지금 어디쯤인지 보입니다.</span></li><li><strong>픽업부터 귀국 샌딩까지 한 방에서</strong><span>골프장 이동·숙소 연락도 같은 단톡방에서 이어집니다.</span></li></ol></div></div></section>
    <section class="section shell"><div class="section-heading"><div><p class="eyebrow">차량 고르기</p><h2>인원과 골프백 수로 고르세요</h2></div><a class="text-link" href="/rent">상황별 차량 전체 →</a></div>${chooseTable("인원·짐별 공항 차량")}</section>
    <section class="section shell"><div class="section-heading"><div><p class="eyebrow">공항에서 바로 골프</p><h2>도착일 라운드, 이동시간부터 보세요</h2></div></div>
      <div class="guide-jump"><a class="button button-quiet" href="/golf#airport-times">공항→골프장 시간표</a><a class="button button-quiet" href="/guide/first-day-flight-tee-time-buffer.html">첫날 항공·티오프 간격</a><a class="button button-quiet" href="/rent/family-luggage.html">짐 많은 일정 차량</a><a class="button button-quiet" href="/#combo">골프·숙소·차량 한 번에 견적</a></div>
    </section>
    <section class="section shell">${cancelPolicyFull}</section>
    <section class="section shell"><div class="section-heading"><div><p class="eyebrow">자주 묻는 질문</p><h2>공항 픽업·패스트트랙 FAQ</h2></div></div><dl class="home-faq-list">${faqs.map(([q, a]) => `<div><dt>${escapeHtml(q)}</dt><dd>${escapeHtml(a)}</dd></div>`).join("")}</dl></section>
    <section class="cta-section"><div class="shell cta-inner"><div><p class="eyebrow">편명·인원·짐만</p><h2>공항부터 숙소까지,<br>카톡 한 번으로 맡기세요</h2><p>요금은 날짜·차량·시간대에 따라 달라 견적으로 안내합니다. 홈페이지에서는 결제하지 않습니다.</p></div><a class="button button-kakao button-lg" href="#req">1분 요청서 쓰기</a></div></section>`;
  return layout({ title: "호치민 공항 픽업·호치민 골프 픽업(공항↔골프장)·패스트트랙 예약", description: "호치민 떤선녓 공항 픽업·샌딩 차량과 입국·출국 패스트트랙을 카카오톡 한 번에 요청하세요. 편명·인원·골프백 수에 맞춰 7인승·16인승 차량과 패스트트랙을 함께 잡아 드립니다.", pathname: "/airport", active: "airport", image: "service-vehicle.webp", keywords: ["호치민 공항 픽업", "호치민 골프 픽업", "떤선녓 공항 픽업", "탄손넛 공항 픽업", "호치민 패스트트랙", "떤선녓 패스트트랙", "탄손넛 패스트트랙", "호치민 공항 샌딩", "호치민 골프 공항 픽업"], schema: [faqSchema(faqs), breadcrumbSchema([["홈", "/"], ["공항 픽업·패스트트랙", "/airport"]])], content });
}

// 호치민 골프채 대여(2026-11-25 대표님 새 상품, 총괄 지시): 호치민 라운드 전용·남성용 4세트. 금액 숫자·타사 비교 없음.
// 자료 = 총괄연락/골프채대여_상담용_20261125/골프채대여_상담안내.md. 세트 사진은 제조사 카탈로그라 싣지 않고 구성만 글로 보여 준다(실물 사진 오면 넣음).
// 12-12 총괄(사업부\공통\검색노출\유입문의_끊김_20261212.md): 검색 손님 3명·카톡 열기 0인 4쪽만 아래 띠 카톡 단추를 그 쪽 주제 글로 바꾸고,
// /go/quick-golf 중간 쪽 없이 카톡으로 바로 보내 그 쪽 '카톡 열기'로 셈(중간 쪽 자동 열기는 kakao_auto라 안 셈). data-cta로 어느 쪽 단추인지 남김. 요약 복사(data-one-tap)는 그대로.
const TOPIC_KAKAO = {
  "/golf/thu-duc-country-club.html": ["course-thu-duc", "투득CC 티타임·견적 카톡", "[신짜오골프] 투득 컨트리클럽 견적 문의\n날짜·인원·티오프 희망 시간은 이어서 알려 드릴게요."],
  "/golf/leman-golf-club.html": ["course-leman", "레만CC 티타임·견적 카톡", "[신짜오골프] 빈펄 레만 골프클럽 견적 문의\n날짜·인원·티오프 희망 시간은 이어서 알려 드릴게요."],
  "/club-rental": ["club-rental", "골프채 대여 카톡 문의", "[신짜오골프] 골프채 대여 문의\n세트 번호·날짜·라운드 수는 이어서 알려 드릴게요."],
  "/blog/hochiminh-golf-clothing-guide.html": ["clothing-guide", "골프 준비물·예약 카톡", "[신짜오골프] 골프 라운드 준비·예약 문의\n날짜·인원·골프장은 이어서 알려 드릴게요."],
};
function topicKakao(pathname) {
  const key = String(pathname || "").replace(/index\.html$/, "").replace(/(.)\/$/, "$1");
  const t = TOPIC_KAKAO[key];
  return t ? `<a class="mobile-cta-kakao" href="${site.kakaoUrl}" data-cta="${t[0]}" data-one-tap="${escapeHtml(t[2])}">${t[1]}</a>` : "";
}
const clubGo = "/go/quick-golf?from=club";
const clubSets = [
  ["SET 1", "테일러메이드 M4 세트", "한 브랜드로 맞춘 세트, 웨지까지", [["드라이버", "테일러메이드 M4"], ["우드", "테일러메이드 제트스피드 3번(15°)"], ["유틸리티", "테일러메이드 M4 레스큐 3번(19°)"], ["아이언", "테일러메이드 M4"], ["웨지", "테일러메이드 M4"], ["퍼터", "오디세이 VERSA #2 또는 도깨비 KDX-333P"]]],
  ["SET 2", "캘러웨이·브리지스톤·스릭슨 세트", "우드 2개+하이브리드, 가장 많은 구성", [["드라이버", "캘러웨이 패러다임"], ["우드", "브리지스톤 TOUR B JGR 3번, 5번"], ["유틸리티", "코브라 다크스피드 하이브리드"], ["아이언", "스릭슨 Z545"], ["퍼터", "오디세이 O-Works R-Line"]]],
  ["SET 3", "캘러웨이·브리지스톤·스릭슨 세트", "우드 2개", [["드라이버", "캘러웨이 패러다임"], ["우드", "브리지스톤 TOUR B XD-F 3번, 5번"], ["아이언", "스릭슨 Z 시리즈"], ["퍼터", "오디세이 화이트 핫 OG 빅T"]]],
  ["SET 4", "핑·야마하 세트", "간단한 구성(우드 없이 하이브리드)", [["드라이버", "핑 G430 9°"], ["유틸리티", "핑 G430 하이브리드 4번(22°)"], ["아이언", "야마하 인프레스 RMX"], ["퍼터", "오디세이 트리플 트랙 TEN"]]],
];

function clubReqCard() {
  return `<section class="req-card shell" id="req" aria-labelledby="req-title" data-go="/go/quick-golf" data-from="club" data-head="[신짜오골프 골프채 대여 요청]">
      <div class="qq-head"><p class="eyebrow">1분 요청서</p><h2 id="req-title">세트 번호·날짜·인원을 골라 주세요</h2><p>로그인·결제 없이, 고른 내용이 요약으로 복사됩니다. 카톡이 열리면 붙여넣고 직접 보내 주세요. 복사가 안 되면 세트 번호·날짜·인원을 적어 보내 주세요. 접수와 예약 확정은 담당자 답변으로 확인해 주세요.</p></div>
      ${reqGroup("세트", "세트 번호 <small>(여러 명이면 번호를 다르게, 여러 개 가능)</small>", clubSets.map(([no]) => reqChip(`data-v="${no}"`, no)).join("") + reqChip('data-v="세트 추천 부탁"', "추천해 주세요"), { multi: true, required: true })}
      ${reqDate()}
      ${reqPeople([1, 2, 3, 4])}
      ${reqGroup("새 장갑", "새 장갑 필요하면 사이즈 <small>(선택 · 별도 판매 · 오른손잡이는 왼손 장갑)</small>", ["22", "23", "24", "25", "26"].map((v) => reqChip(`data-v="${v}호(별도 판매)"`, `${v}호`)).join("") + reqChip('data-v="사이즈 모름(상담)"', "잘 모름"), { multi: true })}
      <label class="req-text">골프장 <small>(알면)</small><input class="qq-input" type="text" data-field="골프장" placeholder="예: 롱탄, 트윈도브 / 아직 모름" autocomplete="off"></label>
      ${reqFoot("카톡으로 대여 요청 보내기")}
      <p class="qq-note">요금은 견적서에 골프 예약과 함께 항목으로 넣어 드립니다. 전달·반납 시간과 장소는 차량 배차와 함께 견적서에 적어 드립니다.</p>
    </section>`;
}

function clubRentalPage() {
  const faqs = [
    ["호치민 말고 다른 지역 라운드도 빌릴 수 있나요?", "골프채 대여는 호치민 라운드 손님만 해 드립니다. 다른 지역 라운드는 카톡으로 문의해 주세요."],
    ["여성용·왼손용도 있나요?", "지금은 남성용 오른손 기준 4세트입니다. 여성·왼손 골퍼는 카톡으로 말씀해 주시면 가능한 방법을 확인해 드립니다."],
    ["여러 명이 같은 세트를 빌릴 수 있나요?", "세트마다 한 벌씩이라 여러 분이면 세트 번호를 다르게 골라 주세요. 최대 4명까지 한 번에 빌릴 수 있습니다."],
    ["요금은 얼마인가요?", "1세트 × 1라운드 약 59,000원($41, 현지 1,100,000동)입니다. 서비스 볼 5개와 티가 함께 나갑니다. 세트 수·라운드 수만큼 견적서에 골프 예약과 함께 항목으로 넣어 드립니다(원화·$는 환율로 바꾼 참고값)."],
    ["언제, 어디서 받고 돌려주나요?", "라운드 날 차량 배차와 함께 정해 견적서에 적어 드립니다."],
  ];
  const perks = [
    ["가격", "1세트 × 1라운드 약 59,000원", "$41(현지 1,100,000동). 골프장에서 빌리는 것보다 저렴하게, 견적서에 골프 예약과 함께 넣어 드립니다."],
    ["서비스", "볼 5개·티 무료", "라운드에 쓸 서비스 볼 5개와 티를 함께 드립니다. 새 장갑은 별도 판매입니다."],
    ["치기 쉬움", "한국 골퍼가 많이 쓰는 브랜드", "테일러메이드·캘러웨이·핑·스릭슨·브리지스톤·오디세이로 치기 쉽게 맞췄습니다."],
  ];
  const content = `<nav class="breadcrumb shell" aria-label="현재 위치"><a href="/">홈</a><span>›</span><span aria-current="page">골프채 대여</span></nav>
    <section class="page-hero page-hero-photo" style="--hero-img:url('/assets/images/hero-golf-longthanh.webp')"><div class="shell"><p class="eyebrow">호치민 라운드 전용 · 남성용 4세트</p><h1>호치민 골프채 대여,<br>세트 번호만 고르세요</h1><p>골프백 없이 가볍게 오세요. 브랜드 클럽 4세트 중 번호와 날짜·인원을 알려 주시면 됩니다. <strong>1세트 × 1라운드 약&nbsp;59,000원($41, 현지 1,100,000동)</strong>, 볼&nbsp;5개·티는 무료로 챙겨 드립니다. 새 장갑은 별도 판매이며, 원하시면 사이즈를 맞춰 준비해 드립니다.</p><div class="hero-x-actions"><a class="button button-kakao" href="#req">1분 요청서 쓰기</a><a class="button button-glass" href="${clubGo}">카톡 바로 문의</a></div></div></section>
    <section class="section shell"><div class="section-heading"><div><p class="eyebrow">신짜오 골프채 대여</p><h2>골프장에서 빌리는 것보다 나은 세 가지</h2></div></div>
      <div class="option-grid club-perks">${perks.map(([tag, name, text]) => `<article><span>${tag}</span><h3>${name}</h3><p>${text}</p></article>`).join("")}</div>
    </section>
    <section class="section section-tint" id="sets"><div class="shell"><div class="section-heading"><div><p class="eyebrow">세트 4가지</p><h2>번호만 골라 주세요</h2></div></div>
      <div class="club-sets">${clubSets.map(([no, name, fit, rows]) => `<article class="club-set"><p class="club-set-no">${no}</p><h3>${escapeHtml(name)}</h3><p class="club-set-fit">${escapeHtml(fit)}</p><dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${escapeHtml(v)}</dd></div>`).join("")}</dl></article>`).join("")}</div>
      <p class="vehicle-note">모두 남성용 오른손 기준입니다. 세트마다 한 벌씩이라 여러 분이면 번호를 다르게 골라 주세요.</p>
    </div></section>
    ${clubReqCard()}
    <section class="section shell"><div class="section-heading"><div><p class="eyebrow">예약할 때</p><h2>이것만 보내 주시면 됩니다</h2></div></div>
      <ol class="airport-steps"><li><strong>라운드 날짜·골프장</strong><span>골프 예약과 함께 보내 주시면 한 번에 견적 드립니다.</span></li><li><strong>빌릴 인원과 세트 번호</strong><span>1~4명, 사람마다 다른 세트 번호. 고르기 어려우면 '추천해 주세요'.</span></li><li><strong>새 장갑 <small>(원하시면)</small></strong><span>새 장갑은 별도 판매입니다. 사이즈를 알려 주시면 맞춰 준비해 드립니다. 오른손잡이는 왼손 장갑입니다.</span></li><li><strong>견적서로 확정</strong><span>요금과 전달·반납 시간·장소를 차량 배차와 함께 견적서에 적어 드립니다.</span></li></ol>
      <div class="guide-jump"><a class="button button-quiet" href="/golf-booking">호치민 골프 예약 방법</a><a class="button button-quiet" href="/regions/hochiminh.html">호치민 골프장 보기</a><a class="button button-quiet" href="/airport">공항 픽업·패스트트랙</a><a class="button button-quiet" href="/#combo">골프·숙소·차량 한 번에 견적</a></div>
    </section>
    <section class="section shell"><div class="section-heading"><div><p class="eyebrow">자주 묻는 질문</p><h2>골프채 대여 FAQ</h2></div></div><div class="home-faq-list faq-heads">${faqs.map(([q, a]) => `<div><h3>${escapeHtml(q)}</h3><p>${escapeHtml(a)}</p></div>`).join("")}</div></section>
    <section class="cta-section"><div class="shell cta-inner"><div><p class="eyebrow">골프백 없이 가볍게</p><h2>세트 번호·날짜·인원을 골라<br>카톡에 붙여 보내 주세요</h2><p>요금은 골프 예약 견적서에 항목으로 함께 넣어 드립니다. 홈페이지에서는 결제하지 않습니다.</p><p class="cta-direct"><a href="/go/quick-golf?from=club-end">요청서 없이 카톡 바로 문의</a></p></div><a class="button button-kakao button-lg" href="#req">1분 요청서 쓰기</a></div></section>`;
  return layout({ title: "호치민 골프채 대여·렌탈 — 남성용 브랜드 클럽 4세트·볼·티 서비스", description: "호치민 라운드 전용 골프채 대여. 테일러메이드·캘러웨이·핑 등 남성용 4세트 중 번호와 날짜·인원을 알려 주세요. 1세트 × 1라운드 약 59,000원($41, 현지 1,100,000동), 볼 5개·티 무료. 새 장갑은 별도 판매(원하시면 사이즈 맞춰 준비).", pathname: "/club-rental", active: "services", image: "hero-golf-longthanh.webp", keywords: ["호치민 골프채 대여", "호치민 골프채 렌탈", "호치민 골프 클럽 렌탈", "베트남 골프채 대여", "호치민 골프 예약"], schema: [faqSchema(faqs), breadcrumbSchema([["홈", "/"], ["골프채 대여", "/club-rental"]])], content });
}

function vehiclePage() {
  const options = [
    ["골프장 왕복", "호텔·아파트·풀빌라에서 골프장까지 일정에 맞춰 상담합니다.", "/rent/golf-transfer.html", "골프장별 차량 보기"],
    ["공항 픽업·샌딩", "항공편 시간과 인원, 짐 수량에 맞는 차량과 입국 패스트트랙을 확인합니다.", "/airport", "공항 픽업·패스트트랙 보기"],
    ["당일 전용 차량", "골프와 식사·관광 일정을 함께 이동할 때 상담합니다.", "/rent/city-full-day.html", "종일 전용 차량 보기"],
    ["시외·장거리", "호치민에서 붕따우·호짬·무이네 등 장거리 이동을 확인합니다.", "/rent/vungtau-day-trip.html", "붕따우 당일 차량 보기"],
  ];
  const content = `<section class="page-hero page-hero-photo" style="--hero-img:url('/assets/images/service-vehicle.webp')"><div class="shell"><p class="eyebrow">골프 차량</p><h1>호치민 골프 차량 상담</h1><p>2명은 7인승, 3명 이상은 16인승이 기본이고, 고급 차량을 원하면 카니발 7인승·9인승 리무진 밴도 상담합니다. 인승별·골프장별·당일 여행별 안내는 상황별 차량 렌트에 모았습니다.</p><div class="hero-x-actions"><button class="button js-consult" type="button" data-interest="호치민 골프 차량 상담">차량 상담하기</button><a class="button button-glass" href="/rent">상황별 차량 보기</a></div></div></section><section class="section shell"><div class="option-grid">${options.map(([name, text, href, label]) => `<article><span>차량 서비스</span><h2>${name}</h2><p>${text}</p><a class="text-link" href="${href}">${label} →</a></article>`).join("")}</div></section><section class="section section-tint"><div class="shell"><div class="section-heading"><div><p class="eyebrow">차량 종류</p><h2>인원과 골프백에 맞춰 고르세요</h2></div><a class="text-link" href="/rent">상황별 차량 전체 →</a></div><div class="vehicle-grid">${vehicleTypes.map((type) => `<article class="vehicle-card"><a href="${type.page}"><img src="/assets/images/${type.image}" width="1200" height="900" loading="lazy" decoding="async" alt="${type.alt}"></a><div><h3><a href="${type.page}">${type.name}</a></h3><p>${type.text}</p></div></article>`).join("")}</div><p class="vehicle-note">사진은 차량 종류 예시입니다. 실제 배정 차량은 날짜와 인원에 따라 달라질 수 있습니다.</p></div></section><section class="section"><div class="shell compact-copy"><p class="eyebrow">상담 전에 확인</p><h2>인원뿐 아니라 골프백 수량도 중요합니다</h2><p>이용 날짜, 탑승 인원, 골프백과 캐리어 수량, 출발지와 도착지를 알려주시면 차량 확인이 빨라집니다.</p></div></section>`;
  return layout({ title: "호치민 골프 차량 상담", description: "호치민 골프장 왕복·공항 픽업·샌딩·당일 전용·시외 이동 차량을 상담합니다. 2명은 7인승, 3명 이상은 16인승이 기본이고 골프백·캐리어 수에 맞춰 고릅니다. 날짜·인원·출발지를 보내 주시면 한국어로 확인해 드립니다.", pathname: "/services/vehicle.html", active: "services", image: "service-vehicle.webp", content });
}

// ── 차량 렌트 상황별 페이지(/rent) ──────────────────────────────────────────
// 공통 틀: 누구에게 맞는지 · 차량 고르는 기준 · 일정 예시 · 함께 묶으면 좋은 것 · FAQ 3개(화면=FAQPage) · 카톡 /go/rent-*.
const faqSchema = (faqs) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) });
const rentPageTitle = (pathname) => {
  const course = courses.find((item) => golfRentPath(item) === pathname);
  if (course) return `${courseLabel(course)}까지 차량`;
  return rentPages.find((page) => `/rent/${page.slug}.html` === pathname).h1;
};
const stayItems = () => `<li>숙소: 자매 사이트 ${poolvilla.name}에서 ${poolvilla.villaRooms} 풀빌라를 룸 수로 골라 볼 수 있습니다. <a href="${poolvilla.villaList}" target="_blank" rel="noopener">룸 수별 풀빌라 목록</a> · <a href="${poolvilla.apartmentList}" target="_blank" rel="noopener">아파트 목록</a></li>`;
const chooseTable = (caption) => `<div class="table-scroll"><table class="airport-table rent-choose"><caption>${escapeHtml(caption)}</caption><thead><tr><th scope="col">인원·짐</th><th scope="col">차량</th></tr></thead><tbody>${chooseRows.map(([who, name, href]) => `<tr><th scope="row">${escapeHtml(who)}</th><td><a href="${href}">${escapeHtml(name)}</a></td></tr>`).join("")}</tbody></table></div><p>${escapeHtml(luggageNote)} 사진은 차량 종류 예시이며, 실제 배정 차량은 날짜와 인원에 따라 달라질 수 있습니다.</p>`;
const minutes = (drive) => { const low = drive.split("~")[0]; const hour = low.match(/(\d+)\s*시간/); const min = low.match(/(\d+)\s*분/); return hour ? Number(hour[1]) * 60 + (min ? Number(min[1]) : 0) : parseInt(low, 10); }; // "1시간~1시간 30분" → 60
// 골프장 픽업 쪽(G4, 12-27)만: /rent 첫 쪽의 골프장 표와 같은 표 대신 방면으로 묶어, 이틀 연속 라운드 동선을 한눈에.
const golfDirectionTable = () => {
  const groups = new Map();
  for (const course of [...hcmCourses].sort((a, b) => minutes(a.drive) - minutes(b.drive))) {
    const name = directionOf(course) || "호치민시 안";
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(course);
  }
  return `<div class="table-scroll"><table class="airport-table"><caption>떤선녓 국제공항(SGN)에서 평소 교통 시간입니다. 같은 방면 골프장은 숙소를 옮기지 않고 이틀 연속 라운드로 묶기 좋고, 편도 1시간 40분~2시간 30분인 붕따우·호짬은 현지 1박이 편합니다. 출퇴근·주말·비 오는 날에는 더 걸립니다.</caption><thead><tr><th scope="col">방면</th><th scope="col">골프장 · 공항에서</th></tr></thead><tbody>${[...groups].map(([name, list]) => `<tr><th scope="row">${escapeHtml(name)}</th><td>${list.map((course) => `<a href="${golfRentPath(course)}">${escapeHtml(courseLabel(course))}</a> ${escapeHtml(course.drive)}`).join(" · ")}</td></tr>`).join("")}</tbody></table></div>`;
};
const golfTimeTable = (caption) => `<div class="table-scroll"><table class="airport-table"><caption>${caption}</caption><thead><tr><th scope="col">골프장</th><th scope="col">방면</th><th scope="col">공항에서</th></tr></thead><tbody>${hcmCourses.map((course) => `<tr><th scope="row"><a href="${golfRentPath(course)}">${escapeHtml(course.name)}까지 차량</a></th><td>${escapeHtml(directionOf(course) || course.location)}</td><td><strong>${escapeHtml(course.drive)}</strong>${course.driveKm ? ` <small>(${escapeHtml(course.driveKm)})</small>` : ""}</td></tr>`).join("")}</tbody></table></div>`;

function rentShell({ pathname, title, description, image, eyebrow, h1, lead, go, body, faqs, ctaText }) {
  const content = `<nav class="breadcrumb shell" aria-label="현재 위치"><a href="/">홈</a><span>›</span><a href="/rent">차량 렌트</a><span>›</span><span aria-current="page">${escapeHtml(h1)}</span></nav>
    <section class="page-hero page-hero-photo" style="--hero-img:url('/assets/images/${image}')"><div class="shell"><p class="eyebrow">${escapeHtml(eyebrow)}</p><h1>${escapeHtml(h1)}</h1><p>${lead}</p><div class="hero-x-actions"><a class="button button-kakao" href="${rentGo(go)}" data-rent="${go}">카카오톡으로 차량 상담</a><a class="button button-glass" href="/rent">상황별 차량 전체</a></div></div></section>
    <section class="section shell"><div class="course-guide rent-body">${body}
      <section class="rent-faq" aria-labelledby="rent-faq-title"><h2 id="rent-faq-title">자주 묻는 질문</h2><dl class="home-faq-list">${faqs.map(([question, answer]) => `<div><dt>${escapeHtml(question)}</dt><dd>${escapeHtml(answer)}</dd></div>`).join("")}</dl></section>
      <div class="stay-combo-box rent-cta"><p class="eyebrow">차량 상담</p><h2>날짜·인원·골프백·캐리어 수를 보내 주세요</h2><p>${escapeHtml(ctaText || "출발지와 도착지, 일정 시작·종료 시간을 함께 알려 주시면 맞는 차량을 확인합니다. 요금은 날짜·차량·일정에 따라 달라 견적으로 안내합니다.")}</p><a class="button button-kakao button-lg" href="${rentGo(go)}" data-rent="${go}">카카오톡으로 차량 상담</a></div>
    </div></section>`;
  return layout({ title, description, pathname, active: "rent", image, content, schema: [breadcrumbSchema([["홈", "/"], ["차량 렌트", "/rent"], [h1, pathname]]), faqSchema(faqs)] });
}

// 받침 있으면 a(은·과), 없으면 b(는·와). 끝 글자가 한글이 아니면(CC 등) 받침 없음으로 읽는다.
const josa = (word, a, b) => { const code = word.trim().slice(-1).charCodeAt(0) - 0xac00; return code >= 0 && code <= 11171 && code % 28 ? a : b; };
const rentLinks = (paths) => paths.map((href) => `<a href="${href}">${escapeHtml(rentPageTitle(href))}</a>`).join(" · ");

function rentSituationPage(page) {
  const pathname = `/rent/${page.slug}.html`;
  const list = page.courses.map((slug) => courses.find((course) => course.slug === slug));
  const route = page.trip ? dayTripRoutes[page.trip] : null;
  const body = `
      ${page.slug === "golf-transfer" ? `<h2>차량 고르는 기준</h2>${chooseTable("인원과 골프백·캐리어 수로 고르는 기준입니다.")}` : ""}
      <h2>이런 분께 맞습니다</h2><ul>${page.fit.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      ${route ? `<h2>이동시간</h2><p>호치민 1군(벤탄 시장)에서 ${escapeHtml(route.to)}까지 공개 도로 경로 계산으로 ${escapeHtml(route.km)}, ${escapeHtml(route.time)}입니다(교통 상황에 따라 다름). 막힘 없는 경우의 계산이라 출퇴근·주말에는 더 걸립니다. ${escapeHtml(page.tripNote)}</p>` : ""}
      ${page.slug === "golf-transfer" ? `<h2>방면별 골프장 이동시간: 같은 방면은 이틀 연속으로</h2>${golfDirectionTable()}` : ""}
      ${page.slug === "golf-transfer" ? "" : `<h2>차량 고르는 기준</h2>${chooseTable("인원과 골프백·캐리어 수로 고르는 기준입니다.")}`}
      <h2>일정 예시</h2><ol>${page.schedule.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ol>
      <h2>함께 묶으면 좋은 것</h2><ul>${list.map((course) => `<li>골프: <a href="/golf/${course.slug}.html">${escapeHtml(course.name)}</a> — ${escapeHtml(airportShort(course))}에서 약 ${escapeHtml(course.drive)}${course.area === "hcm" ? ` · <a href="${golfRentPath(course)}">이 골프장까지 차량</a>` : ""}</li>`).join("")}${stayItems()}<li>다른 차량 안내: ${rentLinks(page.related)}</li></ul>`;
  return rentShell({ pathname, title: page.title, description: page.description, image: page.image, eyebrow: `차량 렌트 · ${page.group}`, h1: page.h1, lead: escapeHtml(page.lead), go: page.go, body, faqs: page.faq });
}

function golfRentPage(course) {
  const pathname = golfRentPath(course);
  const airport = course.airport || areaOf(course).airport;
  const direction = directionOf(course);
  const siblings = direction ? hcmCourses.filter((item) => item !== course && directionOf(item) === direction) : [];
  const km = course.driveKm ? ` (${escapeHtml(course.driveKm)})` : "";
  const facts = golfRentFacts[course.slug];
  const reads = courseGuides[course.slug].related.map((file) => {
    const post = file.startsWith("guide/") ? guides.find((item) => `guide/${item.slug}.html` === file) : blogPosts.find((item) => item.file === file);
    return post ? `<a href="${relatedHref(file)}">${escapeHtml(post.title)}</a>` : "";
  }).filter(Boolean);
  const first = course.slug === "tan-son-nhat-golf-course"
    ? `공항 도착 뒤 바로, 또는 출국 전 마지막 라운드 — 공항에서 약 ${course.drive}`
    : `숙소 출발 — ${airportShort(course)} 기준 약 ${course.drive} 거리라 숙소 위치에 맞춰 출발 시간을 정합니다`;
  const after = longDistance(course) && / 숙박 일정과 함께 추천$/.test(course.access)
    ? `라운드 뒤 ${course.access.replace(/ 일정과 함께 추천$/, "")}, 또는 호치민 숙소로 복귀`
    : "라운드 뒤 숙소 복귀, 또는 저녁 식사·시내 일정으로 이동";
  const schedule = [first, "티오프 전에 접수·환복·골프백 하차 시간을 넣어 도착", after, ...(siblings.length ? [`다음 날 같은 ${direction} ${siblings.map(courseLabel).join("·")}${josa(courseLabel(siblings.at(-1)), "과", "와")} 연속 라운드로 묶기`] : [])];
  const body = `
      <h2>${escapeHtml(courseLabel(course))} 이동 정보</h2><ul><li>위치: ${escapeHtml(course.location)} (${escapeHtml(course.province)})</li><li>공항에서: ${escapeHtml(airport)} 기준 평소 교통 약 ${escapeHtml(course.drive)}${km} — 공항 기준이라 숙소에서 출발하면 숙소 위치에 따라 달라집니다</li><li>이동 안내: ${escapeHtml(course.access)}</li>${direction ? `<li>방면: ${escapeHtml(direction)}${siblings.length ? ` — 같은 방면 ${siblings.map((item) => `<a href="${golfRentPath(item)}">${escapeHtml(courseLabel(item))}</a>`).join(" · ")}` : ""}</li>` : ""}</ul><p class="drive-note">출퇴근·주말·비 오는 날에는 더 걸릴 수 있습니다.</p>${facts ? `
      <h2>${escapeHtml(facts.title)}</h2><ul>${facts.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>` : ""}
      <h2>몇 인승을 고를까</h2>${chooseTable(`${courseLabel(course)} 일정에 맞는 차량을 인원과 골프백·캐리어 수로 고르는 기준입니다.`)}${longDistance(course) ? `<p>${escapeHtml(courseLabel(course))}${josa(courseLabel(course), "은", "는")} 호치민에서 이동이 길어 고급 차량을 원하면 <a href="/rent/limousine-van.html">9인승 리무진 밴</a>도 편합니다. 당일 왕복이면 <a href="/rent/vungtau-day-trip.html">붕따우 당일 차량</a>도 함께 보세요.</p>` : ""}
      <h2>일정 예시</h2><ol>${schedule.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ol>
      <h2>함께 묶으면 좋은 것</h2><ul><li>골프: <a href="/golf/${course.slug}.html">${escapeHtml(course.name)} 골프장 안내</a> — ${escapeHtml(course.holes)}, 예약 가능 날짜 상담</li>${stayItems()}${reads.length ? `<li>이동·예약 글: ${reads.join(" · ")}</li>` : ""}<li>다른 골프장 차량: <a href="/rent/golf-transfer.html">호치민 골프장 ${hcmCourses.length}곳 이동시간</a></li></ul>`;
  return rentShell({
    pathname,
    // 11-30 총괄 SEO 점검표 5번: /golf/* 와 같은 골프장 이름·"공항 이동시간"으로 겨루지 않게 차량 쪽은 "가는 차량 렌트·인승"만 앞에 둔다.
    title: `${flatName(course.name)} 가는 차량 렌트 — 호치민 출발 7·16인승 고르기`,
    description: `${flatName(course.name)} 가는 차량 렌트. 2명은 7인승, 3명 이상은 16인승이 기본이고 인원·골프백·캐리어 수에 맞춰 고릅니다. ${airportShort(course)} 기준 약 ${course.drive} 거리이며 숙소·골프 일정을 함께 한국어로 상담합니다.`,
    image: course.image && !course.aiStaged ? courseHeroImage(course) : "service-vehicle.webp", // AI 연출 사진은 차량 쪽에 쓰지 않는다 · 12-13 총괄: 첫 화면은 골프장 쪽과 같은 큰 사진(하모니 672→1200, 1280폭 흐림)
    eyebrow: `차량 렌트 · ${course.region} 골프장`,
    h1: `${courseLabel(course)}까지 차량`,
    lead: `${escapeHtml(course.name)}(${escapeHtml(course.location)})까지 차량을 상담합니다. ${escapeHtml(airportShort(course))}에서 평소 교통 약 ${escapeHtml(course.drive)}${km}입니다.`,
    go: "golf",
    body,
    faqs: golfRentFaqs(course, airport),
    ctaText: `${courseLabel(course)} 날짜·티오프와 숙소 위치를 함께 알려 주시면 출발 시간과 차량을 맞춰 드립니다. 요금은 날짜·차량·일정에 따라 달라 견적으로 안내합니다.`,
  });
}

function rentHubPage() {
  const groups = ["당일 여행", "호치민 시내", "짐 많은 가족"];
  const card = (page) => `<li><a href="/rent/${page.slug}.html"><em>${escapeHtml(page.group)}</em><strong>${escapeHtml(page.h1)}</strong><span>${escapeHtml(page.lead)}</span></a></li>`;
  const content = `<nav class="breadcrumb shell" aria-label="현재 위치"><a href="/">홈</a><span>›</span><a href="/services">숙소·차량</a><span>›</span><span aria-current="page">차량 렌트</span></nav>
    <section class="page-hero page-hero-photo" style="--hero-img:url('/assets/images/service-vehicle.webp')"><div class="shell"><p class="eyebrow">차량 렌트</p><h1>${rentAnswer.h1}</h1><p>${answerText(rentAnswer.lead)}</p><div class="hero-x-actions"><button class="button button-kakao js-consult" type="button" data-interest="차량 렌트 상담">카카오톡으로 차량 상담</button><a class="button button-glass" href="#rent-golf">골프장별 차량</a></div></div></section>
    <section class="section shell">${hubAnswerSection(rentAnswer)}<section class="guide-group" id="rent-vehicles"><h2>차량 종류별 <span>${vehicleTypes.length}</span></h2><div class="vehicle-grid">${vehicleTypes.map((type) => `<article class="vehicle-card"><a href="${type.page}"><img src="/assets/images/${type.image}" width="1200" height="900" loading="lazy" decoding="async" alt="${type.alt}"></a><div><h3><a href="${type.page}">${type.name}</a></h3><p>${type.text}</p></div></article>`).join("")}</div><p class="vehicle-note">사진은 차량 종류 예시입니다. 실제 배정 차량은 날짜와 인원에 따라 달라질 수 있습니다.</p></section>
    <section class="guide-group" id="rent-golf"><h2>골프장까지 차량 <span>${hcmCourses.length}곳</span></h2>${golfTimeTable("떤선녓 국제공항(SGN) 기준 평소 교통 시간입니다. 출퇴근 시간·주말·비 오는 날에는 더 걸릴 수 있습니다.")}<p class="hub-more"><a href="/rent/golf-transfer.html">골프장 이동 차량 안내 전체 →</a></p></section>
    ${groups.map((group) => `<section class="guide-group"><h2>${group}</h2><ul class="guide-list">${rentPages.filter((page) => page.group === group).map(card).join("")}</ul></section>`).join("")}
    <section class="guide-group"><h2>숙소와 함께</h2><ul class="guide-list"><li><a href="${poolvilla.villaList}" target="_blank" rel="noopener"><em>숙소</em><strong>${poolvilla.name} 풀빌라 목록</strong><span>${poolvilla.villaRooms} 풀빌라를 룸 수로 골라 보고, 골프장·차량과 함께 견적 받으세요.</span></a></li></ul></section></section>
    <section class="cta-section"><div class="shell cta-inner"><div><p class="eyebrow">날짜와 인원만 알려주세요</p><h2>골프·숙소·차량, 한 번에 견적</h2><p>차량은 기본으로 넣어 드리고 필요 없으면 빼 드립니다. 홈페이지에서는 결제하지 않습니다.</p></div><a class="button button-kakao button-lg" href="/go/golf-combo" data-combo="rent-hub">골프·숙소·차량 한 번에 견적</a></div></section>`;
  const itemUrls = [...vehicleTypes.map((type) => type.page), "/rent/golf-transfer.html", ...hcmCourses.map(golfRentPath), ...rentPages.filter((page) => groups.includes(page.group)).map((page) => `/rent/${page.slug}.html`)];
  const itemList = { "@context": "https://schema.org", "@type": "ItemList", name: "호치민 차량 렌트 상황별 안내", itemListElement: itemUrls.map((url, index) => ({ "@type": "ListItem", position: index + 1, url: `${site.siteUrl}${url}` })) };
  return layout({ title: "호치민 차량 렌트 상황별 안내", description: `호치민 차량 렌트를 7인승·9인승 리무진·16인승(17명 이상은 여러 대), 골프장 ${hcmCourses.length}곳, 붕따우·무이네·껀저 당일, 시내 반나절·종일, 짐 많은 가족 상황별로 비교하고 한국어로 상담하세요.`, pathname: "/rent", active: "rent", image: "service-vehicle.webp", content, schema: [itemList, breadcrumbSchema([["홈", "/"], ["숙소·차량", "/services"], ["차량 렌트", "/rent"]])] });
}

function guideIndexPage() {
  const sections = guideCategories.map((category) => {
    const items = guides.filter((guide) => guide.category === category);
    return `<section class="guide-group" id="guide-${guideCategories.indexOf(category) + 1}"><h2>${category} <span>${items.length}</span></h2><ul class="guide-list">${items.map((guide) => `<li><a href="/guide/${guide.slug}.html"><strong>${escapeHtml(guide.title)}</strong><span>${escapeHtml(guide.sub)}</span></a></li>`).join("")}</ul></section>`;
  }).join("");
  const content = `<section class="page-hero"><div class="shell"><p class="eyebrow">예약 가이드</p><h1>베트남 골프 예약 가이드</h1><p>예약 준비, 일정 짜기, 비용 확인까지 상담 전에 알아두면 좋은 내용을 모았습니다.</p><div class="guide-jump">${guideCategories.map((category, index) => `<a class="button button-quiet" href="#guide-${index + 1}">${category}</a>`).join("")}</div></div></section><section class="section shell"><section class="guide-group"><h2>주제별로 모아 보기</h2><ul class="guide-list">${topicHubs.map((hub) => `<li><a href="${hub.path}"><em>${hub.category} ${guides.filter((guide) => guide.category === hub.category).length}개 글</em><strong>${escapeHtml(hub.title)}</strong><span>${escapeHtml(hub.lead)}</span></a></li>`).join("")}<li><a href="${rankingPath}"><em>골프장 고르기</em><strong>베트남 골프장 순위 TOP 10</strong><span>구글 지도 후기 수와 평점, 두 가지로 줄 세운 표입니다.</span></a></li></ul></section>${sections}</section><section class="cta-section"><div class="shell cta-inner"><div><p class="eyebrow">찾는 내용이 없나요?</p><h2>날짜와 인원만 알려주세요</h2><p>골프장과 차량·숙소를 함께 확인합니다.</p></div><button class="button button-light js-consult" type="button" data-interest="골프 예약 가이드 상담">상담하기</button></div></section>`;
  return layout({ title: "베트남 골프 예약 가이드", description: "베트남 골프 예약 가이드: 예약 준비(영문명·티오프·바우처), 일정 짜기(항공·도착일·출국일 라운드), 비용 확인(그린피 포함 항목·취소수수료)을 주제별로 모았습니다. 상담 전에 확인할 순서대로 읽어 보세요.", pathname: "/guide", active: "guide", content });
}

// 골프채 대여 쪽(/club-rental)으로 가는 링크(11-30 총괄 SEO 3번: 들어오는 링크 17→30 이상). 호치민 골프 글의 옆 칸에만 붙인다.
const clubRentalSideLink = '<a class="side-link" href="/club-rental">호치민 골프채 대여·렌탈 예약 →</a>';
const hcmGolfGuide = (guide) => (guide.title.includes("호치민") || guide.slug.includes("hochiminh")) && guide.slug !== "hochiminh-golf-club-rental-available";
const hcmGolfPost = (post) => String(post.region || "").startsWith("호치민") && String(post.category || "").includes("골프");
// 12-14 총괄: '같이 보면 좋은 글'은 같은 지역 글 먼저(다낭 글에 하노이·호치민·달랏 글이 붙던 문제). 글 데이터에 지역 칸이 없어 제목의 지역 낱말(게시판 words)로, 없으면 slug로 정한다. 두 지역 이상이 걸리면 지역 없음.
const guideSlugRegions = [["hochiminh", /hochiminh|ho-chi-minh|saigon/], ["hanoi", /hanoi|ha-noi|ha-long|halong|haiphong|tam-dao/], ["danang", /danang|da-nang|hoian|hoi-an|hoiana|ba-na|montgomerie|lang-co/], ["nhatrang", /nhatrang|nha-trang|cam-ranh/], ["phuquoc", /phuquoc|phu-quoc/], ["dalat", /dalat|da-lat/]];
function guideRegionOf(guide) {
  if (guide.region) return guide.region;
  const hits = regionBoards.filter((board) => board.key !== "vungtau" && board.words.some((word) => guide.title.includes(word))).map((board) => board.key);
  if (hits.length) return hits.length === 1 ? hits[0] : "";
  const slugHits = guideSlugRegions.filter(([, re]) => re.test(guide.slug)).map(([key]) => key);
  return slugHits.length === 1 ? slugHits[0] : "";
}
function relatedGuidesFor(guide) {
  const region = guideRegionOf(guide);
  const others = guides.filter((item) => item.slug !== guide.slug);
  const sameRegion = region ? others.filter((item) => guideRegionOf(item) === region) : [];
  const picks = [...sameRegion.filter((item) => item.category === guide.category), ...sameRegion.filter((item) => item.category !== guide.category), ...others.filter((item) => item.category === guide.category)];
  return [...new Map(picks.map((item) => [item.slug, item])).values()].slice(0, 4);
}
// 공유 그림(og:image)은 글의 첫 사진으로(12-25 총괄). 사진이 없거나 AI 연출 대표 사진이면 기본 그림을 그대로 쓴다.
const stagedImages = new Set(courses.filter((course) => course.aiStaged).map((course) => course.image));
const guideShareImage = (guide) => {
  const file = guide.shareImage || guide.body.match(/<img[^>]*?\ssrc="\/assets\/images\/([^"]+)"/)?.[1];
  return file && !stagedImages.has(file) ? file : undefined;
};
// 글마다 그 지역 골프장 쪽으로 가는 링크 하나(12-26 총괄, 네이버 노출: 호치민 글 70편 가운데 66편에 없었다). 본문에 이미 있으면 넣지 않는다.
function postBoardLine(post, html) {
  const vungtau = regionBoards.find((item) => item.key === "vungtau");
  const key = vungtau.words.some((word) => post.title.includes(word)) ? "vungtau" : guideRegionOf(post);
  if (!key || html.includes(`/regions/${key}.html`)) return "";
  return `<p><a class="text-link" href="/regions/${key}.html">${regionBoards.find((item) => item.key === key).name} 골프장 ${courses.filter((course) => boardOf(course) === key).length}곳 한눈에 보기 →</a></p>`;
}
function guidePage(guide) {
  const related = relatedGuidesFor(guide);
  const hub = hubForCategory(guide.category);
  const content = `<nav class="breadcrumb shell" aria-label="현재 위치"><a href="/">홈</a><span>›</span><a href="/guide">예약 가이드</a><span>›</span>${hub ? `<a href="${hub.path}">${escapeHtml(hub.label)}</a><span>›</span>` : ""}<span aria-current="page">${escapeHtml(guide.title)}</span></nav><section class="article-hero shell"><p class="eyebrow">${guide.category}</p><h1>${escapeHtml(guide.title)}</h1><p>${escapeHtml(guide.sub)}</p><div><time datetime="${guide.date}">${guide.date}</time><span>신짜오골프 편집부</span></div></section><div class="article-layout shell"><div class="article-body guide-article">${guide.body}${related.length ? `<h2>같이 보면 좋은 글</h2><ul>${related.map((item) => `<li><a href="/guide/${item.slug}.html">${escapeHtml(item.title)}</a></li>`).join("")}</ul>` : ""}${postBoardLine(guide, guide.body)}</div><aside class="side-consult"><strong>예약 상담</strong><p>날짜·인원·희망 골프장을 알려주시면 가능 여부를 확인해드립니다.</p>${hub ? `<a class="side-link" href="${hub.path}">${escapeHtml(hub.label)} 글 모아 보기 →</a>` : ""}${hcmGolfGuide(guide) ? clubRentalSideLink : ""}<a class="side-link" href="/guide">예약 가이드 전체 →</a><button class="button button-block js-consult" type="button" data-interest="${escapeHtml(guide.title)} 관련 상담">상담하기</button></aside></div>`;
  const schema = [{
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.description,
    datePublished: guide.date,
    dateModified: guide.date,
    author: { "@id": `${site.siteUrl}/#organization` },
    publisher: { "@id": `${site.siteUrl}/#organization` },
    mainEntityOfPage: `${site.siteUrl}/guide/${guide.slug}.html`,
    inLanguage: "ko-KR",
  }, breadcrumbSchema([["홈", "/"], ["예약 가이드", "/guide"], ...(hub ? [[hub.label, hub.path]] : []), [guide.title, `/guide/${guide.slug}.html`]])];
  if (Array.isArray(guide.faq) && guide.faq.length) {
    schema.push({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: guide.faq.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) });
  }
  return layout({ title: guide.title, description: guide.description, pathname: `/guide/${guide.slug}.html`, image: guideShareImage(guide), active: "guide", schema, content, pageType: "article", publishedTime: guide.date, modifiedTime: guide.date });
}

// 주제별 모음(골프장별 가격·예약 방법·일정 짜기). 그린피 금액은 적지 않는다(요금 구성은 src/pricing-guide.mjs).
function topicHubPage(hub) {
  const items = guides.filter((guide) => guide.category === hub.category);
  const stepGuides = hub.steps.map((slug) => {
    const found = guides.find((item) => item.slug === slug);
    if (!found || found.category !== hub.category) throw new Error(`주제 모음 단계 글 누락: ${hub.key}/${slug}`);
    return found;
  });
  const courseRows = courses.map((course) => ({ course, list: items.filter((guide) => coursesForGuide(guide, courses).includes(course)) })).filter((row) => row.list.length);
  const others = topicHubs.filter((item) => item.key !== hub.key);
  const guideItem = (guide, tag) => `<li><a href="/guide/${guide.slug}.html">${tag ? `<em>${tag}</em>` : ""}<strong>${escapeHtml(guide.title)}</strong><span>${escapeHtml(guide.sub)}</span></a></li>`;
  const content = `<nav class="breadcrumb shell" aria-label="현재 위치"><a href="/">홈</a><span>›</span><a href="/guide">예약 가이드</a><span>›</span><span aria-current="page">${escapeHtml(hub.label)}</span></nav>
<section class="page-hero"><div class="shell"><p class="eyebrow">${escapeHtml(hub.category)}</p><h1>${escapeHtml(hub.h1 || hub.title)}</h1><p>${escapeHtml(hub.lead)}</p><div class="hero-x-actions"><a class="button button-kakao" href="#req">1분 요청서로 ${hub.key === "price" ? "가격 받기" : hub.key === "booking" ? "예약 문의" : "일정 상담"}</a></div><div class="guide-jump">${others.map((item) => `<a class="button button-quiet" href="${item.path}">${escapeHtml(item.title)}</a>`).join("")}<a class="button button-quiet" href="/guide">예약 가이드 전체</a></div></div></section>
${hubReqCard(hub)}
<section class="section shell">
<p class="hub-notice">${escapeHtml(hub.notice)}</p>
${hub.stepTable ? `<section class="guide-group course-guide" id="hub-steps"><h2>${escapeHtml(hub.stepTable.title)}</h2><div class="table-scroll"><table class="airport-table"><caption>문의부터 바우처까지 순서입니다. 바우처를 받기 전에는 확정이 아닙니다.</caption><thead><tr><th scope="col">할 일</th><th scope="col">손님이 줄 것</th><th scope="col">우리가 드리는 것</th></tr></thead><tbody>${hub.stepTable.rows.map(([step, give, get], index) => `<tr><th scope="row">${index + 1}. ${escapeHtml(step)}</th><td>${escapeHtml(give)}</td><td>${escapeHtml(get)}</td></tr>`).join("")}</tbody></table></div>${teeAskBox(...hub.stepTable.ask)}</section>` : ""}
${hub.ruleTable ? `<section class="guide-group course-guide" id="hub-rules"><h2>${escapeHtml(hub.ruleTable.title)}</h2><div class="table-scroll"><table class="airport-table"><caption>${escapeHtml(hub.ruleTable.caption)}</caption><thead><tr><th scope="col">골프장</th><th scope="col">예약이 열리는 때</th><th scope="col">함께 알아 둘 것</th></tr></thead><tbody>${hub.ruleTable.rows.map(([slug, open, note]) => { const course = courses.find((item) => item.slug === slug); if (!course) throw new Error(`예약 규칙 표 골프장 없음: ${slug}`); return `<tr><th scope="row"><a href="/golf/${course.slug}.html">${escapeHtml(course.area === "hcm" ? course.name : `${course.name}(${course.region})`)}</a></th><td>${escapeHtml(open)}</td><td>${escapeHtml(note)}</td></tr>`; }).join("")}</tbody></table></div></section>` : ""}
<section class="guide-group"><h2>${escapeHtml(hub.stepsTitle)}</h2><ol class="guide-list">${stepGuides.map((guide, index) => guideItem(guide, String(index + 1).padStart(2, "0"))).join("")}</ol>${hub.key === "itinerary" ? `<p class="hub-more"><a href="/golf#airport-times">공항→골프장 이동시간표</a> · <a href="/services/vehicle.html">골프장 왕복 차량 상담</a></p>` : ""}</section>
${courseRows.length ? `<section class="guide-group"><h2>${escapeHtml(hub.courseTitle)} <span>${courseRows.length}곳</span></h2><div class="table-scroll"><table class="airport-table"><caption>골프장 이름을 누르면 위치·홀 수·공항 이동시간을, 글 제목을 누르면 확인 순서를 볼 수 있습니다.</caption><thead><tr><th scope="col">골프장</th><th scope="col">지역</th><th scope="col">관련 글</th></tr></thead><tbody>${courseRows.map(({ course, list }) => `<tr><th scope="row"><a href="/golf/${course.slug}.html">${escapeHtml(course.name)}</a></th><td>${escapeHtml(areaOf(course).name)}</td><td>${list.map((guide) => `<a href="/guide/${guide.slug}.html">${escapeHtml(guide.title)}</a>`).join("<br>")}</td></tr>`).join("")}</tbody></table></div></section>` : ""}
<section class="guide-group"><h2>${escapeHtml(hub.category)} 글 전체 <span>${items.length}</span></h2><ul class="guide-list">${items.map((guide) => guideItem(guide)).join("")}</ul></section>
<section class="guide-group hub-faq"><h2>자주 묻는 질문</h2>${hub.faq.map(([question, answer]) => `<h3>${escapeHtml(question)}</h3><p>${escapeHtml(answer)}</p>`).join("")}</section>
</section>
<section class="cta-section"><div class="shell cta-inner"><div><p class="eyebrow">날짜와 인원만 알려주세요</p><h2>같은 조건으로 확인해 드립니다</h2><p>골프장·티타임·차량·숙소를 한국어로 상담합니다. 홈페이지에서는 결제하지 않습니다.</p></div><button class="button button-light js-consult" type="button" data-interest="${escapeHtml(hub.title)} 상담">상담하기</button></div></section>`;
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: hub.title,
      numberOfItems: items.length,
      itemListElement: items.map((guide, index) => ({ "@type": "ListItem", position: index + 1, url: `${site.siteUrl}/guide/${guide.slug}.html`, name: guide.title })),
    },
    breadcrumbSchema([["홈", "/"], ["예약 가이드", "/guide"], [hub.label, hub.path]]),
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: hub.faq.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })) },
  ];
  return layout({ title: hub.seoTitle || hub.title, description: hub.description, pathname: hub.path, active: "guide", content, schema, keywords: hub.keywords });
}

function blogPage() {
  const cards = blogPosts.map((post) => `<article class="post-card"><a href="/blog/${post.file}"><img src="/assets/blog/${post.cover}" width="1200" height="800" loading="lazy" decoding="async" alt="${escapeHtml(post.title)}"></a><div><span>${post.category}</span><h2><a href="/blog/${post.file}">${escapeHtml(post.title)}</a></h2><p>${escapeHtml(post.description)}</p><a class="text-link" href="/blog/${post.file}">내용 보기 →</a></div></article>`).join("");
  const content = `<section class="page-hero"><div class="shell"><p class="eyebrow">골프·숙소 정보</p><h1>베트남 골프·숙소 정보</h1><p>골프장 고르기, 숙소 이용, 이동과 일정 준비까지 베트남 골프여행 전에 알아 두면 좋은 정보를 모았습니다.</p></div></section><section class="section shell"><p class="ranking-line blog-ranking-line">골프장 고르기가 처음이면 구글 후기 수와 평점으로 줄 세운 <a href="${rankingPath}">베트남 골프장 순위 TOP 10</a>부터 보세요.</p><div class="post-grid">${cards}</div></section><section class="cta-section"><div class="shell cta-inner"><div><p class="eyebrow">찾는 정보가 없나요?</p><h2>날짜와 인원만 알려주세요</h2><p>골프장과 숙소·차량을 함께 확인합니다.</p></div><button class="button button-light js-consult" type="button" data-interest="골프 및 숙소 상담">상담하기</button></div></section>`;
  return layout({ title: "베트남 골프·숙소 정보", description: "호치민을 중심으로 베트남 골프장 고르기·예약, 공항과 골프장 차량, 풀빌라·아파트 숙소, 우천·복장까지 상담 전에 알아둘 정보를 한국어로 정리한 글 모음입니다. 날짜·인원을 보내 주시면 카카오톡으로 확인해 드립니다.", pathname: "/blog", active: "blog", content });
}

// 글 본문에서 "FAQ"·"자주 묻는 질문" h2 아래의 h3(질문)과 다음 h3 전까지의 글(답)을 뽑는다. "*확인 기준…*" 같은 별표 메모 문단은 답에서 뺀다.
function faqFromArticle(html) {
  const text = (fragment) => fragment.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
  const heads = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)];
  const faqHead = heads.find((match) => /FAQ|자주\s*묻는\s*질문/i.test(text(match[1])));
  if (!faqHead) return [];
  const start = faqHead.index + faqHead[0].length;
  const nextHead = heads.find((match) => match.index > faqHead.index);
  const endCandidates = [nextHead ? nextHead.index : -1, html.indexOf("</article>", start)].filter((value) => value >= start);
  const section = html.slice(start, endCandidates.length ? Math.min(...endCandidates) : html.length);
  return section.split(/(?=<h3\b)/i).filter((part) => /^<h3\b/i.test(part)).map((part) => {
    const question = text(part.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i)[1]);
    const body = part.replace(/<h3\b[^>]*>[\s\S]*?<\/h3>/i, "");
    const blocks = [...body.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((match) => text(match[2])).filter((value) => value && !value.startsWith("*"));
    return { question, answer: blocks.join(" ") };
  }).filter((item) => item.question && item.answer);
}

// 12-27 대표님 18:38(SITE-FIX-1227-GOLF ㉠): 글 위쪽 공식 링크가 손님을 골프장 공식 사이트로 먼저 보냄 →
// 첫 문단 아래 카톡 상자, 본문의 바깥 링크는 글자만 남기고 글 끝 '참고한 공식 자료'로 모은다(이미 있는 '확인한 공식 자료' 목록은 그 자리에서 합침).
const blogCourseBase = (course) => course.shortName.split(" · ")[0].replace(/CC$/, "").trim();
function blogKakaoFirst(html, post) {
  const external = /<a href="(https?:\/\/[^"]+)" target="_blank" rel="noopener noreferrer">([\s\S]*?)<\/a>/g;
  const sources = new Map();
  const kept = [];
  let slot = false;
  html = html.replace(/<h2>[^<]*(?:공식 자료|참고 자료|출처)[^<]*<\/h2>\s*<ul>([\s\S]*?)<\/ul>/, (all, items) => {
    if (items.replace(/<li><a href="https?:\/\/[^"]+" target="_blank" rel="noopener noreferrer">[\s\S]*?<\/a><\/li>\s*/g, "").trim()) return all;
    for (const [, url, title] of items.matchAll(external)) kept.push([url, title]);
    slot = true;
    return "<!--blog-sources-->";
  });
  const ours = (url) => /kakao\.com|xinchao|hochiminhpoolvilla|vietnambam/i.test(url) || url.startsWith(site.siteUrl);
  html = html.replace(external, (all, url, title) => { if (ours(url)) return all; if (!sources.has(url)) sources.set(url, title); return title; });
  for (const [url, title] of kept) if (!sources.has(url)) sources.set(url, title);
  const course = courses.find((item) => blogCourseBase(item).length >= 2 && post.title.includes(blogCourseBase(item)));
  const oneTap = `[신짜오골프] ${course ? course.name : post.title} 날짜·티타임 확인 요청\n날짜·인원은 이어서 알려 드릴게요.`;
  const box = `<div class="blog-kakao-box"><a href="/go/quick-golf?from=blog" data-cta="blog-kakao-box" data-one-tap="${escapeHtml(oneTap)}">${course ? "이 골프장" : "골프장"} 날짜·티타임, 카톡으로 대신 확인해 드려요 →</a></div>`;
  html = html.replace("</p>", () => `</p>${box}`);
  const list = sources.size ? `<section class="blog-sources" aria-labelledby="blog-sources-title"><h2 id="blog-sources-title">참고한 공식 자료</h2><ul>${[...sources].map(([url, title]) => `<li><a href="${url}" target="_blank" rel="noopener noreferrer">${title}</a></li>`).join("")}</ul></section>` : "";
  return slot ? html.replace("<!--blog-sources-->", () => list) : html.replace(/<\/article>\s*$/, () => `${list}</article>`);
}

async function blogPostPage(post) {
  const pageDescription = post.pageDescription || post.description;
  let article;
  if (post.sourceType === "markdown") {
    article = blogKakaoFirst(post.articleHtml, post);
  } else {
    const source = await readFile(path.join(root, "src/legacy-blog", post.file), "utf8");
    const rawArticle = source.match(/<article\b[^>]*>[\s\S]*?<\/article>/i)?.[0];
    if (!rawArticle) throw new Error(`${post.file}: article 영역을 찾을 수 없습니다.`);
    article = rawArticle
      .replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/i, "")
      .replace(/<p\s+class="villa-detail-address">[\s\S]*?<\/p>/i, "")
      .replaceAll("신짜오호치민", site.name)
      .replaceAll("숙소 / 가이드 / 가라오케 / 로컬가라오케 / 풀빌라", "골프 / 차량 / 아파트 / 풀빌라")
      .replaceAll("카페 예약 문의 (카카오톡 채널)", "카카오톡 상담")
      .replace(/\/picter\/blog\/([^"']+)\.jpg/gi, "/assets/blog/$1.webp")
      .replace(/<figure\b[^>]*>[\s\S]*?src="\/assets\/blog\/y4\/5\.webp"[\s\S]*?<\/figure>/gi, "")
      .replace(/<img\b[^>]*src="\/assets\/blog\/lexington\/facility\/[^"]+"[^>]*>/gi, "")
      .replace(/<div class="villa-detail-section">\s*<h2[^>]*>[^<]*객실 요금 안내[^<]*<\/h2>[\s\S]*?<\/div>/gi, `<div class="article-note"><h2>객실 조건 안내</h2><p>기존 가격표는 현재 조건과 다를 수 있어 노출하지 않습니다. 이용 날짜와 인원에 따른 가능 여부와 조건은 상담 시 확인합니다.</p></div>`)
      .replace(/<img\b(?![^>]*\bloading=)([^>]*?)>/gi, '<img loading="lazy" decoding="async" width="1200" height="800"$1>');
  }

  const relatedUrl = post.category === "아파트" ? "/services/apartments.html" : post.category.includes("차량") ? "/services/vehicle.html" : post.category.includes("골프") ? "/golf-booking" : "/services/villas.html";
  const content = `<nav class="breadcrumb shell" aria-label="현재 위치"><a href="/">홈</a><span>›</span><a href="/blog">골프·숙소 정보</a><span>›</span><span aria-current="page">${escapeHtml(post.title)}</span></nav><section class="article-hero shell"><p class="eyebrow">${post.category}</p><h1>${escapeHtml(post.title)}</h1><p>${escapeHtml(pageDescription)}</p><div><time datetime="${post.date}">${post.date}</time><span>신짜오골프 편집부</span></div></section><div class="article-layout shell"><div class="article-body">${article}${["아파트", "풀빌라"].includes(post.category) ? "" : postBoardLine({ title: post.title, slug: post.file }, article)}</div><aside class="side-consult"><strong>관련 상담</strong><p>골프 일정과 숙소·차량을 함께 확인해드립니다.</p><a class="side-link" href="${relatedUrl}">${post.category} 자료 보기 →</a>${hcmGolfPost(post) ? clubRentalSideLink : ""}<button class="button button-block js-consult" type="button" data-interest="${escapeHtml(post.title)} 관련 상담">상담하기</button></aside></div>`;
  // 12-03 21:3x 총괄(전체점검 1주차 1번): FAQ 스키마는 앞머리 faqNQuestion이 아니라 화면에 보이는 FAQ 문답에서 만든다(구글: 마크업=보이는 내용). 화면 FAQ가 없으면 FAQPage를 내지 않는다.
  const visibleFaq = faqFromArticle(article);
  const schema = [{
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: pageDescription,
    datePublished: post.date,
    dateModified: post.modified || site.lastUpdated,
    author: { "@id": `${site.siteUrl}/#organization` },
    publisher: { "@id": `${site.siteUrl}/#organization` },
    mainEntityOfPage: `${site.siteUrl}/blog/${post.file}`,
    image: `${site.siteUrl}/assets/blog/${post.cover}`,
    inLanguage: "ko-KR",
  }, breadcrumbSchema([
    ["홈", "/"],
    ["골프·숙소 정보", "/blog"],
    [post.title, `/blog/${post.file}`],
  ]), ...(visibleFaq.length ? [{
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: visibleFaq.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  }] : [])];
  return layout({ title: post.title, description: pageDescription, pathname: `/blog/${post.file}`, active: "blog", image: `blog/${post.cover}`, schema, content, pageType: "article", publishedTime: post.date, modifiedTime: post.modified || site.lastUpdated, keywords: post.keywords });
}

function notFoundPage() {
  const content = `<section class="page-hero error-page"><div class="shell"><p class="eyebrow">404 ERROR</p><h1>페이지를 찾을 수 없습니다</h1><p>주소가 변경됐거나 존재하지 않는 페이지입니다. 골프장 목록으로 이동하거나 바로 상담할 수 있습니다.</p><div class="hero-actions"><a class="button" href="/golf">베트남 골프장 보기</a><button class="button button-outline js-consult" type="button" data-interest="페이지를 찾지 못한 고객 상담">상담하기</button></div></div></section>`;
  return layout({ title: "페이지를 찾을 수 없습니다", description: "요청한 페이지를 찾을 수 없습니다. 신짜오골프 주요 메뉴를 이용해 주세요.", pathname: "/404.html", content, robots: "noindex,nofollow" });
}

// 자주 묻는 질문 모음(2026-11-24): 블로그·검색 창 FAQ 후보 80개 중 골프·차량·공통 55개(src/site-faq.json, 사이트/도구/faq_md_to_json.mjs).
// 질문 찾기·분류 칩·질문마다 "이 질문 카톡으로 묻기"(질문을 복사하고 /go/quick-golf?from=faq). 근거 글이 있으면 링크.
const siteFaq = JSON.parse(readFileSync(new URL("./site-faq.json", import.meta.url), "utf8"));
const FAQ_GROUPS = [["골프", "faq-golf", "⛳ 골프 예약·라운드"], ["차량", "faq-car", "🚐 차량·공항 이동"], ["공통", "faq-common", "💬 견적·결제·숙소"]];
const golfFaqItems = () => siteFaq.items.filter((item) => FAQ_GROUPS.some(([cat]) => cat === item.cat));
const FAQ_ASK = "[신짜오골프] 자주 묻는 질문 보고 문의\n날짜·인원·골프장은 이어서 알려 드릴게요.";
function faqPage() {
  const items = golfFaqItems();
  const refHref = (item) => !item.path ? "" : item.site === "골프" ? item.path : `${poolvilla.siteUrl}${item.path}`;
  const askText = (question) => `[신짜오골프] 자주 묻는 질문 보고 문의
질문: ${question}
날짜·인원은 이어서 알려 드릴게요.`;
  const groups = FAQ_GROUPS.map(([cat, id, label]) => {
    const list = items.filter((item) => item.cat === cat);
    return `<section class="faq-group" id="${id}" aria-labelledby="${id}-title"><h2 id="${id}-title">${label} <small>${list.length}</small></h2><div class="faq-list">${list.map((item) => `<details class="faq-item"><summary>${escapeHtml(item.q)}</summary><div class="faq-a"><p>${escapeHtml(item.a)}</p><p class="faq-more">${refHref(item) ? `<a href="${escapeHtml(refHref(item))}"${item.site === "골프" ? "" : ' target="_blank" rel="noopener"'}>자세한 글 보기 →</a>` : ""}<a class="faq-ask" href="/go/quick-golf?from=faq" data-one-tap="${escapeHtml(askText(item.q))}">💬 이 질문 카톡으로 묻기</a></p></div></details>`).join("")}</div></section>`;
  }).join("");
  const title = `호치민 골프 FAQ ${items.length}개: 티타임·인원·차량·결제·변경`;
  const content = `<nav class="breadcrumb shell" aria-label="현재 위치"><a href="/">홈</a><span>›</span><span aria-current="page">자주 묻는 질문</span></nav>
    <section class="page-hero page-hero-photo" style="--hero-img:url('/assets/images/hero-golf-longthanh.webp')"><div class="shell"><p class="eyebrow">자주 묻는 질문</p><h1>${escapeHtml(title)}</h1><p>티타임·조인·복장·비 오는 날·차량·공항·견적·결제까지, 카톡 상담에서 실제로 많이 받는 질문에 답했습니다. 찾는 답이 없으면 질문 그대로 카톡으로 보내 주세요.</p><div class="hero-x-actions"><a class="button button-kakao" href="/go/quick-golf?from=faq" data-one-tap="${escapeHtml(FAQ_ASK)}">카카오톡으로 바로 묻기</a><a class="button button-glass" href="/golf">골프장 ${courses.length}곳 보기</a></div></div></section>
    <section class="section shell faq-page"><div class="faq-tools"><label class="faq-search-label" for="faq-search">궁금한 말로 찾기</label><input id="faq-search" class="faq-search" type="search" placeholder="예: 조인, 비, 16인승, 바우처" autocomplete="off"><div class="faq-chips">${FAQ_GROUPS.map(([, id, label]) => `<a class="faq-chip" href="#${id}">${label}</a>`).join("")}</div><p class="faq-count" role="status" aria-live="polite"></p></div>${groups}
      <p class="faq-empty" hidden>맞는 질문이 없습니다. 궁금한 점을 그대로 카톡으로 보내 주세요.</p>
      <div class="stay-combo-box rent-cta"><p class="eyebrow">바로 상담</p><h2>날짜·인원·골프장을 보내 주세요</h2><p>골프 부킹만, 차량만, 숙소까지 한 번에 — 필요한 것만 골라 견적을 드립니다. 요금은 날짜·인원에 따라 달라 견적으로 안내합니다.</p><a class="button button-kakao button-lg" href="/go/quick-golf?from=faq" data-one-tap="${escapeHtml(FAQ_ASK)}">카카오톡으로 견적 받기</a></div>
    </section>`;
  return layout({ title, description: `호치민 골프 예약 전 많이 묻는 ${items.length}가지 — 티타임·1·2인 인원·복장·우천·티타임 변경, 7인승·16인승 차량과 공항 픽업, 견적서·바우처·결제 확인까지 한곳에 정리했습니다.`, pathname: "/faq.html", content, keywords: ["호치민 골프 자주 묻는 질문", "호치민 골프 예약 방법", "호치민 골프 인원", "호치민 골프 차량", "골프 바우처 확인"], schema: [breadcrumbSchema([["홈", "/"], ["자주 묻는 질문", "/faq.html"]]), faqSchema(items.map((item) => [item.q, item.a]))] });
}

function trustPage({ title, description, pathname, content }) {
  return layout({
    title,
    description,
    pathname,
    schema: [breadcrumbSchema([["홈", "/"], [title, pathname]])],
    content: `<nav class="breadcrumb shell" aria-label="현재 위치"><a href="/">홈</a><span>›</span><span aria-current="page">${escapeHtml(title)}</span></nav><article class="section shell compact-copy"><p class="eyebrow">XIN CHAO GOLF</p><h1>${escapeHtml(title)}</h1>${content}</article>`,
  });
}

// 12-03 전체점검 1주차 10번: /assets 는 1년 immutable 캐시라 같은 이름으로 사진을 바꾸면 옛 사진이 남는다.
// → 쪽 HTML 안 사진 주소(/assets/images·/assets/blog)에 파일 내용 해시 ?v= 를 붙인다(CSS·JS 와 같은 방식). 파일이 없으면 그대로.
const imageVersionCache = new Map();
const imageVersionOf = (assetPath) => {
  if (!imageVersionCache.has(assetPath)) {
    let version = "";
    try { version = createHash("sha256").update(readFileSync(path.join(root, "public", decodeURIComponent(assetPath)))).digest("hex").slice(0, 10); } catch {}
    imageVersionCache.set(assetPath, version);
  }
  return imageVersionCache.get(assetPath);
};
const IMAGE_URL = /(?<![\w.:/])\/assets\/(?:images|blog)\/[^"'()\s?,]+\.(?:webp|jpe?g|png|avif|gif)(?![\w?])/g;
const versionImages = (html) => html.replace(IMAGE_URL, (url) => { const version = imageVersionOf(url); return version ? `${url}?v=${version}` : url; });

// 2026-12-04 휴대폰 표 칸 쌓기: .airport-table(rent-choose 제외)의 각 칸에 머리 칸 이름을 data-label로 붙인다. 글·값은 그대로.
const labelTables = (html) => html.replace(/<table class="airport-table">[\s\S]*?<\/table>/g, (table) => {
  const head = table.match(/<thead>[\s\S]*?<\/thead>/);
  if (!head) return table;
  const labels = [...head[0].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1].replace(/<[^>]+>/g, "").replace(/"/g, "&quot;").trim());
  return table.replace(/<tbody>[\s\S]*?<\/tbody>/, (body) => body.replace(/<tr>([\s\S]*?)<\/tr>/g, (row, cells) => {
    let i = 0;
    return `<tr>${cells.replace(/<(td|th)\b([^>]*)>/g, (tag, name, attrs) => { const label = labels[i++]; return label && !/data-label=/.test(attrs) ? `<${name}${attrs} data-label="${label}">` : tag; })}</tr>`;
  }));
});

async function write(relativePath, html) {
  const target = path.join(dist, relativePath);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, relativePath.endsWith(".html") ? versionImages(labelTables(html)) : html);
}

// llms.txt (llmstxt.org 형식): 사이트맵 주소 목록과 dist에 쓴 각 페이지의 <title>·설명으로 만든다.
async function llmsTxt(urls) {
  const decode = (value) => value.replaceAll("&quot;", '"').replaceAll("&#039;", "'").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
  const fileFor = (url) => url === "/" ? "index.html" : url.endsWith(".html") ? url.slice(1) : `${url.slice(1)}/index.html`;
  const pages = await Promise.all(urls.map(async (url) => {
    const html = await readFile(path.join(dist, fileFor(url)), "utf8");
    const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] || url).replace(new RegExp(`\\s*\\|\\s*${site.name}$`), "").trim();
    const description = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] || "").replace(/\s+/g, " ").trim();
    return { url, line: `- [${title}](${site.siteUrl}${url})${description ? `: ${description}` : ""}` };
  }));
  const core = ["/", "/golf", "/regions", "/services", "/guide", "/blog", "/faq.html"];
  const groups = [
    ["핵심 페이지", (url) => core.includes(url)],
    ["주제별 모음", (url) => topicHubs.some((hub) => hub.path === url)],
    ["골프장", (url) => url.startsWith("/golf/")],
    ["지역별 골프장", (url) => url.startsWith("/regions/")],
    ["차량·숙소 서비스", (url) => /^\/services\/[^/]+\.html$/.test(url)],
    ["차량 렌트", (url) => url === "/rent" || url.startsWith("/rent/")],
    ["예약 가이드", (url) => url.startsWith("/guide/")],
    ["블로그", (url) => url.startsWith("/blog/")],
    ["운영 원칙", (url) => ["/about.html", "/editorial-policy.html", "/source-policy.html"].includes(url)],
  ];
  const sections = groups.map(([name, test]) => {
    const lines = pages.filter((page) => test(page.url)).map((page) => page.line);
    if (!lines.length) return "";
    return `## ${name}${name === "핵심 페이지" ? "" : ` (${lines.length}${name === "골프장" ? "곳" : "편"})`}\n\n${lines.join("\n")}\n\n`;
  }).join("");
  return `# ${site.name}\n\n> ${site.description}입니다. 베트남 골프장 ${courses.length}곳의 위치와 공항 이동시간을 비교하고, 골프장 예약·차량·숙소를 카카오톡으로 상담합니다.\n\n- 상담 채널: 카카오톡 ${site.kakaoUrl}\n- 지역: ${golfAreas.map((area) => area.name).join(", ")}\n- 홈페이지에서는 상품을 판매하거나 결제받지 않습니다.\n- 요금 구성: ${pricingSummary}\n- 티오프, 포함 항목, 휴장과 차량 가능 여부는 수시로 달라질 수 있어 상담으로 확인합니다.\n\n${sections}## Optional\n\n- [사이트맵](${site.siteUrl}/sitemap.xml): 전체 공개 페이지 목록과 마지막 수정일\n`;
}

async function build() {
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });
  await cp(path.join(root, "public"), dist, { recursive: true });
  await write("index.html", homePage());
  await write("golf/index.html", golfIndexPage());
  for (const course of courses) await write(`golf/${course.slug}.html`, courseDetailPage(course));
  // 영어 골프장 5쪽(12-24): EN.live 전에는 noindex, 사이트맵·메뉴·hreflang에 없음.
  for (const slug of enGolfSlugs) await write(enGolfPath(slug).slice(1), enGolfPage(slug, '<script src="https://company-site-monitor.vercel.app/tracker.js?site=xinchao-golf" defer></script>'));
  await write("regions/index.html", regionsPage());
  await write("map/index.html", mapPage());
  for (const board of regionBoards) await write(`regions/${board.key}.html`, regionBoardPage(board));
  await write("services/index.html", servicesPage());
  await write("services/apartments.html", apartmentsPage());
  await write("services/villas.html", villasPage());
  await write("services/vehicle.html", vehiclePage());
  await write("airport/index.html", airportPage());
  await write("club-rental/index.html", clubRentalPage());
  await write("rent/index.html", rentHubPage());
  for (const page of rentPages) await write(`rent/${page.slug}.html`, rentSituationPage(page));
  for (const course of hcmCourses) await write(golfRentPath(course).slice(1), golfRentPage(course));
  await write("guide/index.html", guideIndexPage());
  for (const guide of guides) await write(`guide/${guide.slug}.html`, guidePage(guide));
  for (const hub of topicHubs) await write(`${hub.path.slice(1)}/index.html`, topicHubPage(hub));
  await write("blog/index.html", blogPage());
  for (const post of blogPosts) await write(`blog/${post.file}`, await blogPostPage(post));
  await write("about.html", trustPage({
    title: "신짜오골프 소개: 베트남 골프장 예약·차량·숙소 한국어 상담",
    description: "신짜오골프는 호치민을 중심으로 베트남 골프장 예약과 차량·숙소를 한국어로 상담하는 여행 부킹 서비스입니다. 요금 구성(그린피+예약대행 수수료), 선입금·현장결제 구분, 변경·취소 기준과 카카오톡으로 견적 받는 법을 안내합니다.",
    pathname: "/about.html",
    content: `<h2>한국어로 확인하는 베트남 골프 일정</h2><p>신짜오골프는 호치민을 중심으로 베트남 골프장 정보와 차량·숙소 준비 정보를 정리하고 한국어 상담으로 연결합니다.</p><h2>서비스 범위</h2><p>사이트의 정보는 후보를 비교하고 문의를 준비하기 위한 안내입니다. 티오프, 포함 항목과 이용 가능 여부는 날짜와 인원에 따라 달라질 수 있어 상담 시점에 다시 확인합니다.</p><h2 id="company">운영 회사</h2><p>신짜오골프는 베트남 현지 법인 <strong>NURIGO CO., LTD</strong>(사업자번호 MST 0319810922, 2026년 11월 26일 호치민시 등록)이 운영합니다.</p><figure class="company-cert"><img src="/assets/images/company/nurigo-business-registration-20261126.webp" alt="NURIGO CO., LTD 베트남 호치민시 기업등록증(홍보용 사본, 주소·연락처·개인정보 가림)" width="1277" height="2000" loading="lazy"><figcaption>호치민시 기업등록증 홍보용 사본(주소·연락처·개인정보는 가렸습니다)</figcaption></figure><p>사업자번호로 베트남 정부 사업자 등록 사이트(<a href="https://dangkykinhdoanh.gov.vn" target="_blank" rel="noopener">https://dangkykinhdoanh.gov.vn</a>)에서 조회할 수 있어요.</p><h2 id="payment">결제 안내</h2><p>이 홈페이지 안에서는 상품을 판매하거나 결제를 받지 않습니다. 상담과 결제 안내는 공식 카카오톡 연결을 통해 진행합니다.</p>${pricingGuideHtml({})}`,
  }));
  await write("editorial-policy.html", trustPage({
    title: "편집 원칙: 골프장·숙소·차량 글을 쓰고 고치는 기준",
    description: "신짜오골프가 골프장·숙소·차량 글을 쓸 때 지키는 작성 원칙과 사실 확인, 수정 요청 처리, 최신 정보 관리 방법을 안내합니다.",
    pathname: "/editorial-policy.html",
    content: "<h2>검색 질문에 먼저 답합니다</h2><p>각 글은 골프장 선택, 이동 동선, 예약 준비처럼 실제 고객 질문에 직접 답하도록 작성합니다. 같은 키워드를 반복해 분량을 늘리지 않습니다.</p><h2>확인되지 않은 경험은 쓰지 않습니다</h2><p>직접 확인하지 않은 체험을 실제 이용 후기처럼 표현하지 않으며, 변동 가능한 가격·티오프·운영 조건은 확정 사실처럼 안내하지 않습니다.</p><h2>수정과 최신성</h2><p>출처가 바뀌거나 운영 조건이 달라진 사실을 확인하면 해당 내용을 다시 검토합니다. 중요한 예약 조건은 게시 날짜와 무관하게 상담 시점에 재확인합니다.</p>",
  }));
  await write("source-policy.html", trustPage({
    title: "출처 원칙: 골프장 요금 구성·규정 자료를 확인하는 기준",
    description: "신짜오골프가 골프장·차량·숙소 정보를 어디서 확인하고 어떻게 표시하는지, 정보가 바뀌었을 때 고치는 기준을 안내합니다.",
    pathname: "/source-policy.html",
    content: "<h2>출처 우선순위</h2><p>골프장과 서비스 운영 주체가 제공하는 공식 안내처럼 원정보에 가까운 출처를 우선합니다. 제3자 자료는 비교와 발견을 돕는 보조 자료로 사용합니다.</p><h2>변동 정보</h2><p>가격, 티오프, 포함 항목, 휴장과 차량 가능 여부는 수시로 달라질 수 있습니다. 확인 시점이 오래됐거나 출처가 서로 다르면 확정 정보로 표시하지 않고 상담 시점에 다시 확인합니다.</p><h2>표시하지 않는 정보</h2><p>근거가 부족한 최저가, 보장되지 않은 예약 가능 여부, 검증되지 않은 평점과 후기는 구조화 데이터나 본문에 넣지 않습니다. 예외로 골프장 카드의 '○○만 원~'은 평일 최저 요금이며, 그 기준을 카드 옆에 한 줄로 함께 적습니다.</p>",
  }));
  await write("faq.html", faqPage());
  await write("404.html", notFoundPage());

  for (const course of courses.filter((item) => item.legacy)) {
    await write(course.legacy, `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=/golf/${course.slug}.html"><link rel="canonical" href="${site.siteUrl}/golf/${course.slug}.html"><title>${course.name} 이동</title><a href="/golf/${course.slug}.html">${course.name} 새 페이지로 이동</a>`);
  }
  // 숙소 상세 19쪽과 그 옛 주소(apartment-detail_N·villa-detail_hcm_N)는 만들지 않는다. vercel redirects가 풀빌라 사이트로 바로 308.
  const legacyRedirects = {
    "home.html": "/",
    "golf.html": "/golf",
    "apartment.html": "/services/apartments.html",
    "villa.html": "/services/villas.html",
    "car-rental.html": "/services/vehicle.html",
    "blog.html": "/blog",
    ...Object.fromEntries(blogPosts.map((post) => [post.file, `/blog/${post.file}`])),
  };
  for (const [file, target] of Object.entries(legacyRedirects)) {
    await write(file, `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=${target}"><link rel="canonical" href="${site.siteUrl}${target}"><title>신짜오골프 이동</title><a href="${target}">새 페이지로 이동</a>`);
  }

  const urls = [
    "/", "/golf", "/map", "/regions", ...regionBoards.map((board) => `/regions/${board.key}.html`), "/services", "/services/apartments.html", "/services/villas.html", "/services/vehicle.html", "/airport", "/club-rental", "/rent", ...rentPages.map((page) => `/rent/${page.slug}.html`), ...hcmCourses.map(golfRentPath), "/blog", "/faq.html", "/about.html", "/editorial-policy.html", "/source-policy.html",
    ...courses.map((course) => `/golf/${course.slug}.html`),
    ...blogPosts.map((post) => `/blog/${post.file}`),
    "/guide",
    ...topicHubs.map((hub) => hub.path),
    ...guides.map((guide) => `/guide/${guide.slug}.html`),
    ...(EN.live ? enGolfSlugs.map(enGolfPath) : []),
  ];
  const blogLastModified = new Map(blogPosts.map((post) => [`/blog/${post.file}`, post.modified || post.date]));
  for (const guide of guides) blogLastModified.set(`/guide/${guide.slug}.html`, guide.date);
  for (const hub of topicHubs) blogLastModified.set(hub.path, guides.filter((guide) => guide.category === hub.category).map((guide) => guide.date).sort().at(-1));
  for (const course of courses) blogLastModified.set(`/golf/${course.slug}.html`, courseGuides[course.slug].checkedAt);
  // 12-03 총괄 SEO 진단 3번: lastmod가 실제와 어긋남(날짜 없는 쪽은 모두 site.lastUpdated 07-17). 쪽마다 <main> 본문 해시를
  // src/lastmod.json(첫 값은 07-17부터 하루 단위 빌드 61번을 비교해 찾은 실제 마지막 수정일)과 비교해, 본문이 바뀐 날만 날짜를 올린다.
  // 해시가 다르면: 새 쪽이고 글 날짜가 있으면 그 날짜, 아니면 로컬 빌드는 오늘(VN)·Vercel 빌드는 HEAD 커밋 날짜(다시 빌드해도 날짜가 안 밀리게).
  // 로컬 빌드(npm run check)는 src/lastmod.json을 고쳐 쓴다 → 같은 커밋에 넣는다.
  const lastmodPath = path.join(root, "src", "lastmod.json");
  let lastmodMap = {};
  try { lastmodMap = JSON.parse(await readFile(lastmodPath, "utf8")); } catch {}
  const vnToday = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  let headDate = vnToday;
  if (process.env.VERCEL) {
    try { const { execSync } = await import("node:child_process"); headDate = execSync("git log -1 --format=%cd --date=short", { cwd: root }).toString().trim() || vnToday; } catch {}
  }
  // 12-10 검색 노출 5칸 건1: <main> 전체가 아니라 그 쪽만의 글(제목 + 공통 칸·링크 글자·5쪽 넘게 같은 문구를 뺀 본문)로 해시한다
  // (src/own-text.mjs). 공통 칸을 한 번 고칠 때마다 수십 쪽 날짜가 같은 날로 몰리던 것(12-04·12-06·12-08)을 막는다.
  // \r 은 뺀다: 옛 숙소 글 원본(src/legacy-blog)이 윈도 체크아웃은 CRLF·Vercel은 LF라 해시가 갈림.
  const fileOfUrl = (url) => (url === "/" ? ["index.html"] : url.endsWith(".html") ? [url.slice(1)] : [`${url.slice(1)}/index.html`, `${url.slice(1)}.html`]);
  const pageHtml = {};
  for (const url of urls) {
    for (const file of fileOfUrl(url)) {
      try { pageHtml[url] = { file: path.join(dist, file), html: (await readFile(path.join(dist, file), "utf8")).replace(/\r/g, "") }; break; } catch {}
    }
  }
  const pageBlocks = Object.fromEntries(Object.entries(pageHtml).map(([url, { html }]) => [url, ownBlocks(html)]));
  const blockFreq = blockFrequency(Object.values(pageBlocks));
  const nextLastmod = {};
  for (const url of urls) {
    const hash = pageBlocks[url] ? ownHash(pageBlocks[url], blockFreq) : "";
    const known = lastmodMap[url];
    const stated = blogLastModified.get(url) || "";
    let date;
    if (known && known.h === hash) date = known.d;
    else if (!known && stated) date = stated;
    else date = headDate;
    if (stated > date) date = stated;
    nextLastmod[url] = { h: hash, d: date };
  }
  // 쪽 안 dateModified·article:modified_time을 사이트맵 lastmod와 같은 값으로(구글: 둘이 맞아야 lastmod를 믿고 씀). 처음 낸 날보다 앞이면 처음 낸 날.
  for (const url of urls) {
    const page = pageHtml[url];
    if (!page || !/dateModified|article:modified_time/.test(page.html)) continue;
    const published = (page.html.match(/"datePublished":"(\d{4}-\d\d-\d\d)/) || [])[1] || "";
    const date = published > nextLastmod[url].d ? published : nextLastmod[url].d;
    nextLastmod[url].d = date;
    const html = page.html
      .replace(/"dateModified":"\d{4}-\d\d-\d\d[^"]*"/g, `"dateModified":"${date}"`)
      .replace(/(<meta property="article:modified_time" content=")[^"]*(")/g, `$1${date}$2`);
    if (html !== page.html) await writeFile(page.file, html);
  }
  const lastmodText = `${JSON.stringify(Object.fromEntries(Object.entries(nextLastmod).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))), null, 1)}\n`;
  if (!process.env.VERCEL && lastmodText !== `${JSON.stringify(lastmodMap, null, 1)}\n`) await writeFile(lastmodPath, lastmodText);
  await writeFile(path.join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((url) => `  <url><loc>${site.siteUrl}${url}</loc><lastmod>${nextLastmod[url].d}</lastmod></url>`).join("\n")}\n</urlset>\n`);
  await writeFile(path.join(dist, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site.siteUrl}/sitemap.xml\n`);
  await writeFile(path.join(dist, "llms.txt"), await llmsTxt(urls));
  // RSS 2.0 (네이버 서치어드바이저 RSS 제출용): 예약 가이드·블로그 글 최신 60개 + 골프장·지역·대표 쪽 전부. 본문은 쪽 본문 전체(src/rss-body.mjs).
  // 글은 처음 낸 날, 골프장·지역 쪽은 사이트맵 lastmod(실제 고친 날)를 쓴다. 새것처럼 보이게 바꾸지 않는다.
  const newestFirst = (a, b) => b.date.localeCompare(a.date) || a.url.localeCompare(b.url);
  const feedPosts = [
    ...guides.map((guide) => ({ url: `/guide/${guide.slug}.html`, title: guide.title, description: guide.description, date: guide.date })),
    ...blogPosts.map((post) => ({ url: `/blog/${post.file}`, title: post.title, description: post.description, date: post.date })),
  ].filter((item) => urls.includes(item.url)).sort(newestFirst).slice(0, 60);
  const feedMain = ["/golf", "/golf-price", "/golf-booking", "/golf-itinerary", "/map", "/club-rental", "/airport", "/rent"]; // 12-26: 대표 쪽도 싣는다
  const feedPages = urls.filter((url) => feedMain.includes(url) || /^\/(golf|regions)\/[^/]+\.html$/.test(url)).map((url) => ({
    url, titleHtml: pageHtml[url].html.match(/<title>([^<]+)<\/title>/)[1].split(" | ")[0].trim(), date: nextLastmod[url].d,
  }));
  const feedItems = [...feedPosts, ...feedPages].sort(newestFirst);
  const rssDate = (date) => new Date(`${String(date).slice(0, 10)}T09:00:00+07:00`).toUTCString();
  const rssItems = feedItems.map((item) => [
    "<item>",
    `<title>${item.titleHtml || escapeHtml(item.title)}</title>`,
    `<link>${site.siteUrl}${item.url}</link>`,
    `<guid isPermaLink="true">${site.siteUrl}${item.url}</guid>`,
    `<description><![CDATA[${rssBody(pageHtml[item.url].html, `${site.siteUrl}${item.url}`)}]]></description>`,
    `<pubDate>${rssDate(item.date)}</pubDate>`,
    "</item>",
  ].join("\n"));
  await writeFile(path.join(dist, "rss.xml"), [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "<channel>",
    `<title>${escapeHtml(site.name)}</title>`,
    `<link>${site.siteUrl}/</link>`,
    `<description>${escapeHtml(site.description)}</description>`,
    "<language>ko</language>",
    `<lastBuildDate>${rssDate(feedItems[0]?.date || site.lastUpdated)}</lastBuildDate>`,
    `<atom:link href="${site.siteUrl}/rss.xml" rel="self" type="application/rss+xml"/>`,
    ...rssItems,
    "</channel>",
    "</rss>",
    "",
  ].join("\n"));
  await writeFile(path.join(dist, "manifest.webmanifest"), `${JSON.stringify({
    name: site.name,
    short_name: site.name,
    description: site.description,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0f5138",
    icons: [
      { src: "/assets/images/xinchao-golf-logo-192.webp", sizes: "192x192", type: "image/webp" },
      { src: "/assets/images/xinchao-golf-logo-512.webp", sizes: "512x512", type: "image/webp" },
    ],
  }, null, 2)}\n`);

  // 옛 주소(xinchao-golf.vercel.app)로 온 요청은 같은 경로의 새 .com 주소로 308(2026-11-20 xinchaogolf.com 이전).
  // 구글·네이버 인증 파일과 IndexNow 키 파일은 옛 주소에서도 그대로 열리게 뺀다. 맨 앞에 둬야 다른 규칙보다 먼저 걸린다.
  const legacyHostRules = [{ type: "host", value: legacyHost }];
  const keepOnLegacyHost = ["google42ff51d2f339800e\\.html", "google9dfe2426ca118753\\.html", "naveracfd10be671c96cdfb93a6b8dadd8e45\\.html", "d5b83e4cf4084a38b2b71a6f9a62c7de\\.txt"];
  const VIDEO_GO = "/go/:code((?:yt|tt|ig|th|nc|fb|xhs)-[0-9][a-z0-9-]{0,29})";
  const redirects = [
    { source: "/", has: legacyHostRules, destination: `${site.siteUrl}/`, permanent: true },
    { source: `/:path((?!(?:${keepOnLegacyHost.join("|")})$).+)`, has: legacyHostRules, destination: `${site.siteUrl}/:path`, permanent: true },
    // 12-04: 확장자 없는 영상 코드(/go/fb-1205a)는 .html 주소로 넘긴다 → 고정 파일(12-05 사이트행 등)이 있으면 그 파일, 없으면 공용 쪽(_video). rewrite로 바로 보내면 고정 파일을 건너뛰었음.
    { source: VIDEO_GO, destination: "/go/:code.html", permanent: true },
    // 12-04 총괄: .html 없는 /regions/hochiminh 이 404 → 지역 게시판 주소는 .html로 넘긴다(쇼츠 설명란·블로그에 손으로 적힌 주소 대비).
    { source: `/regions/:key(${regionBoards.map((board) => board.key).join("|")})`, destination: "/regions/:key.html", permanent: true },
    { source: "/golf/compare-regions", destination: "/regions", permanent: true },
    // 12-22 총괄: 풀빌라와 같이 쓰는 지도 코드(site-map.js)의 예비 말풍선이 거는 주소가 이 사이트엔 없어 404 → 풀빌라 쪽 같은 주소로.
    ...["", ".html"].map((ext) => ({ source: `/go/villa-golf-combo${ext}`, destination: "https://hochiminhpoolvilla.com/go/villa-golf-combo.html", permanent: true })),
    // /zh 루트는 쪽이 없어 404였음(11-28 시험 손님) → 중국어 가격 안내로. 나중에 중국어 첫 쪽을 만들 수 있게 임시(307)
    { source: "/zh", destination: "/zh/price", permanent: false },
    { source: "/blog/vietnam-golf-caddie-tip-checklist.html", destination: "/blog/hochiminh-golf-stay-selection-checklist.html", permanent: true },
    { source: "/vietnam-golf-caddie-tip-checklist.html", destination: "/blog/hochiminh-golf-stay-selection-checklist.html", permanent: true },
    ...Object.entries(legacyRedirects).map(([source, destination]) => ({ source: `/${source}`, destination, permanent: true })),
    ...courses.filter((course) => course.legacy).map((course) => ({ source: `/${course.legacy}`, destination: `/golf/${course.slug}.html`, permanent: true })),
    // 숙소 상세 19쪽(빌라 15·아파트 4)과 옛 주소 → 호치민풀빌라 최종 주소로 한 번에 308(골프 상세를 거치지 않음, 2026-11-20)
    ...[...apartments.map((item) => ["apartment", item]), ...villas.map((item) => ["villa", item])].flatMap(([type, item]) => [
      { source: `/services/${type}/${item.slug}.html`, destination: item.moved, permanent: true },
      { source: `/${item.legacy}`, destination: item.moved, permanent: true },
    ]),
    // 닫힌 골프 사이트 3곳의 골프장 상세 /golf/<지역>/<옛slug> → 새 상세 또는 지역 골프장 목록(대응표: src/legacy-golf-paths.mjs). 끝 / 붙은 것은 맨 앞 규칙(12-10)이 한 번에 보낸다
    ...legacyGolfPaths.map((entry) => ({ source: `/golf/${entry.from}`, destination: legacyGolfDestination(entry), permanent: true })),
    // 같은 틀 안내글 42편 거둠(2026-11-27, src/retired-guides.mjs) → 가장 가까운 원래 글·모음·상세로 308
    ...Object.entries(retiredGuides).map(([slug, item]) => ({ source: `/guide/${slug}.html`, destination: item.to, permanent: true })),
  ];
  // 12-10 검색 노출 5칸 건2: 끝 / 붙은 옛 골프 주소(/golf/<지역>/<옛slug>/)가 / 떼기 308 → .html 308 두 번 이동하던 것을 한 번에.
  // Vercel trailingSlash:false는 우리 redirects보다 먼저 돌아(build-utils getTransformedRoutes) / 붙은 규칙이 안 걸린다 →
  // trailingSlash 설정을 빼고, 같은 일(^/(.*)/$ → /$1, 308 — Vercel convertTrailingSlash(false)와 같은 모양)을 옛 호스트 규칙 2개 바로 뒤에 직접 둔다.
  redirects.splice(2, 0,
    ...legacyGolfPaths.map((entry) => ({ source: `/golf/${entry.from}/`, destination: legacyGolfDestination(entry), permanent: true })),
    { source: "/:path(.*)/", destination: "/:path", permanent: true },
  );
  if (redirects.length > 1024) throw new Error(`Vercel redirects 한도 1024개 초과: ${redirects.length}개`);
  const headers = [
    { source: "/assets/(.*)", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    { source: "/(.*)", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      // 12-03 총괄 SEO 진단 10번: http://www → https://www → https://(308 두 번) 중 첫 단계는 Vercel이 설정보다 먼저 하는 자동 https라 코드로 못 없앰.
      // 브라우저 쪽만 줄인다: includeSubDomains 로 한 번 들른 브라우저는 www도 처음부터 https로 가서 넘김 1번.
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ] },
  ];
  const vercelConfig = {
    "$schema": "https://openapi.vercel.sh/vercel.json",
    // 빌드 뒤 IndexNow 제출(운영 배포에서만, 실패해도 배포는 성공): scripts/indexnow.mjs
    buildCommand: "npm run build && (node scripts/indexnow.mjs --build || true)",
    outputDirectory: "dist",
    cleanUrls: false,
    redirects,
    // /go/<코드> 상담 링크(00_운영본부/상담링크/make_go_pages.py가 public/go/<코드>.html 생성)
    // /zh/price: 위챗으로 보내는 중국어 가격 안내(public/zh/price.html, noindex·사이트맵 제외, 생성기 사업부/신짜오/사이트/도구/make_zh_price.py)
    // /go/<채널>-<월일><번호>(.html): 영상별 코드(SNS 업로드 지침 v1 4절). 숫자로 시작해 기존 채널 코드(yt-golf 등)와 겹치지 않고, 처음 보는 코드도 public/go/_video.html로 받는다(2026-12-04).
    rewrites: [{ source: VIDEO_GO + "\\.html", destination: "/go/_video.html" }, { source: "/go/:code", destination: "/go/:code.html" }, { source: "/zh/price", destination: "/zh/price.html" }],
    headers,
  };
  await writeFile(path.join(root, "vercel.json"), `${JSON.stringify(vercelConfig, null, 2)}\n`);
  const clientDirectory = path.join(dist, "client");
  await mkdir(clientDirectory, { recursive: true });
  for (const entry of await readdir(dist, { withFileTypes: true })) {
    if (["client", "server", ".openai"].includes(entry.name)) continue;
    await cp(path.join(dist, entry.name), path.join(clientDirectory, entry.name), { recursive: entry.isDirectory() });
  }
  await mkdir(path.join(dist, ".openai"), { recursive: true });
  await cp(path.join(root, ".openai", "hosting.json"), path.join(dist, ".openai", "hosting.json"));
  await mkdir(path.join(dist, "server"), { recursive: true });
  await writeFile(path.join(dist, "server", "index.js"), `const app = {\n  async fetch(request, env) {\n    if (!env?.ASSETS || typeof env.ASSETS.fetch !== "function") {\n      return new Response("Static asset binding is unavailable.", { status: 503 });\n    }\n    let response = await env.ASSETS.fetch(request);\n    if (response.status === 404) {\n      const fallbackUrl = new URL(request.url);\n      fallbackUrl.pathname = \`/client\${fallbackUrl.pathname}\`;\n      response = await env.ASSETS.fetch(new Request(fallbackUrl, request));\n    }\n    return response;\n  },\n};\n\nexport default app;\n`);
}

await build();
