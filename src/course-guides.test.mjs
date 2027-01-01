import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { courses, site } from "./site-data.mjs";
import { courseFaqs, courseGuides } from "./course-guides.mjs";
import { courseFacts } from "./course-facts.mjs";
const escaped = value => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");

test("every course has its own source-bound questions and existing article links", () => {
  assert.deepEqual(Object.keys(courseGuides).sort(), courses.map(c => c.slug).sort());
  const questions = courses.flatMap(c => courseFaqs(c).map(([q]) => q));
  assert.equal(new Set(questions).size, questions.length);
  // 출처에 주소가 없어도 되는 골프장(공식 사이트로 링크하지 않는 곳)
  const urlLess = new Set(["tam-dao-golf", "sam-tuyen-lam-golf"]);
  for (const [slug, g] of Object.entries(courseGuides)) {
    assert.match(g.checkedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(g.sources.length > 0 && g.faqs.length >= 2 && g.related.length >= 2);
    for (const [title, url] of g.sources) assert.ok(title && (url ? new URL(url).protocol === "https:" : urlLess.has(slug)), `${slug}: 출처 주소 없음`);
    for (const [q, a] of g.faqs) assert.ok(q && a.length > 50);
  }
});

for (const course of courses) test(`${course.slug}: HTML and FAQ agree; canonical and CTA preserved`, async () => {
  const g = courseGuides[course.slug];
  const html = await readFile(new URL(`../dist/golf/${course.slug}.html`, import.meta.url), "utf8");
  const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  const faq = schemas.find(s => s["@type"] === "FAQPage");
  assert.ok(faq, "FAQPage missing");
  // 대표 골프장 쪽(deep)은 그 골프장 질문을 앞에 두고, 이동 시간 질문은 본문 글로 옮긴다(build.mjs pageFaqs와 같은 규칙)
  const deep = courseFacts[course.slug]?.deep ? courseFacts[course.slug] : null;
  const shown = deep ? [...deep.asks, ...courseFaqs(course).filter(([q]) => !/까지 얼마나 걸리나요\?$/.test(q))] : courseFaqs(course);
  assert.deepEqual(faq.mainEntity.map(q => [q.name, q.acceptedAnswer.text]), shown);
  for (const [q, a] of shown) { assert.ok(visible.includes(escaped(q))); assert.ok(visible.includes(escaped(a))); }
  for (const [, url] of g.sources) assert.ok(!url || visible.includes(`href="${url}"`));
  for (const file of g.related) {
    const href = file.startsWith("guide/") ? `/${file}` : `/blog/${file}`;
    assert.ok(visible.includes(`href="${href}"`));
    assert.ok((await readFile(new URL(`../dist${href}`, import.meta.url), "utf8")).includes("<h1"));
  }
  assert.ok(course.drive && /분|시간/.test(course.drive), "airport drive time required");
  assert.ok(visible.includes("에서 차량 약"), "airport drive time must be visible");
  assert.ok(html.includes(`rel="canonical" href="${site.siteUrl}/golf/${course.slug}.html"`));
  assert.ok(visible.includes(`href="${site.kakaoUrl}" target="_blank" rel="noopener noreferrer"`));
  assert.ok(!visible.includes("_FXwxkG/chat"));
  assert.ok(visible.includes("예약 확정이나 최종 요금 안내가 아닙니다"));
});

test("설 연휴 글: 확인된 골프장이 없으면 그 칸이 보이지 않고, 있으면 제목과 함께 나온다", async () => {
  const { tetConfirmed, tetConfirmedHtml, tetConfirmedMark } = await import("./tet-confirmed.mjs");
  assert.equal(tetConfirmedHtml([], courses), "");
  assert.match(tetConfirmedHtml([{ slug: courses[0].slug, text: "2월 7일부터 확인" }], courses), /<h2>.*<\/h2><ul><li>.*2월 7일부터 확인<\/li><\/ul>/);
  const html = await readFile(new URL("../dist/guide/lunar-new-year-golf-booking.html", import.meta.url), "utf8");
  assert.ok(!html.includes(tetConfirmedMark));
  assert.equal(html.includes("설 기간에 확인된 골프장"), tetConfirmed.length > 0);
  const kakao = [...html.matchAll(/<a [^>]*href="https:\/\/pf\.kakao\.com\/[^>]*>/g)].map(m => m[0]);
  assert.ok(kakao.length >= 3 && kakao.every(tag => tag.includes('data-cta="go-tet-golf"')));
});
