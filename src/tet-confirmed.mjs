// 설 연휴 골프 글(guide/lunar-new-year-golf-booking)의 "확인된 골프장" 칸.
// 한 줄: { slug: "골프장 slug", text: "2월 7일부터 확인" }. 비어 있으면 제목도 칸도 나오지 않는다.
export const tetConfirmed = [];

export const tetConfirmedMark = "<!--tet-confirmed-->";

export function tetConfirmedHtml(rows, courses) {
  if (!rows.length) return "";
  const items = rows.map(({ slug, text }) => {
    const course = courses.find((item) => item.slug === slug);
    if (!course || !text) throw new Error(`설 확인 골프장 자료 오류: ${slug}`);
    return `<li><a href="/golf/${slug}.html">${course.name}</a>: ${text}</li>`;
  });
  return `<h2>설 기간에 확인된 골프장</h2><ul>${items.join("")}</ul>`;
}
