// 요금 구성·결제·변경/취소·견적 받는 법 안내(2026-11-20 손님 점검 #2·#3).
// 문장은 회사 견적기 문장을 그대로 쓴다. 금액 숫자는 적지 않는다(총괄 11-20: 예약대행 수수료도 숫자 없이 견적서 표시로 안내).
// 답변 시간 숫자는 만들지 않는다. 취소 규정은 견적기 원문 그대로만 쓴다(12-03, 아래 change).
// (11-26 총괄 결정) 골프장 1인 하한 '○○만 원~'만 견적기 값으로 보여 준다(build.mjs priceFloor). 수수료 숫자를 따로 적지는 않는다.

export const pricing = {
  greenFee: "그린피는 골프장·요일·시간대마다 다르며, 견적 때 그날 기준으로 안내합니다.",
  fee: "예약대행 수수료가 있으며, 견적서에 함께 표시해 드립니다.",
  prepaid: "저희가 결제를 받는 골프장은 노쇼 방지와 사전 부킹을 위해 그린피까지 선입금하며, 현지 업체 입금 완료 후 부킹이 확정됩니다.",
  onsite: "현장결제 골프장은 그린피를 골프장에서 직접 결제하며, 예약대행 수수료 입금 후 부킹을 진행합니다.",
  split: "견적서에는 미리 입금할 금액과 현장에서 결제할 금액을 나눠 적어 드립니다.",
  // 12-03 21:4x 견적·영업 확인: 취소 규정은 견적기 CANCEL_POLICY_TEXT(xinchao-reservation a2d81a2, 11-23 대표님 결정) 하나 — 차량·픽업·패스트트랙도 같음. '각 업체 정책' 문구는 견적서와 어긋나 바꿈.
  // 견적기 원문 두 줄 그대로(줄바꿈만 " / "로). 끝 문장(환율)은 원래 사이트 문장.
  change: "골프·숙소 취소 규정(이용일 기준): 31일 전까지 전액 환불 · 21~30일 전 10% 공제 · 11~20일 전 30% 공제 · 6~10일 전 50% 공제 · 5일 이내 100% 공제 / 차량·공항 픽업·패스트트랙 등 그 밖의 변경·취소·환불도 위 규정을 따릅니다. 확정한 금액은 이후 환율이 바뀌어도 유지됩니다.",
  howTo: "카카오톡 버튼을 한 번 누르고 날짜·인원·지역(골프장)·희망 시간대를 보내 주세요.",
  reply: "카카오톡으로 문의 주시면 확인해서 답해 드려요.", // 11-26 총괄: 시간 숫자 없는 문구만. 12-27 관리자: "빠르게"는 답 시각 약속으로 읽혀 뺌(카톡 두 번 나오지 않게)
};

// 요금 구성 한 문단(주제 모음 /golf-price 안내 문구, llms.txt).
export const pricingSummary = `요금은 ① 그린피와 ② 예약대행 수수료로 구성됩니다. ${pricing.greenFee} ${pricing.fee}`;

// full: 홈·소개 페이지용 4칸(요금 구성·결제·변경/취소·견적 받는 법)
// compact: 골프장 상세 예약 단계 옆 요약(요금 구성·결제·변경/취소). 견적 받는 법은 상세의 예약 단계가 대신한다.
export function pricingGuideHtml({ variant = "full", kakaoUrl }) {
  const items = [
    ["요금 구성", `<p>① 그린피: ${pricing.greenFee.replace("그린피는 ", "")}</p><p>② ${pricing.fee}</p>`],
    ["결제", `<p>${pricing.prepaid}</p><p>${pricing.onsite}</p><p>${pricing.split}</p>`],
    ["변경·취소", `<p>${pricing.change}</p>`],
  ];
  if (variant === "compact") {
    const compact = [["그린피", `<p>${pricing.greenFee.replace("그린피는 ", "")}</p>`], ["예약대행 수수료", `<p>${pricing.fee}</p>`], ...items.slice(1)];
    return `<details class="pay-guide-compact"><summary><strong>요금</strong> 그린피 + 예약대행 수수료 <span>결제·변경/취소 보기</span></summary><dl class="pay-guide">${compact.map(([title, body]) => `<div><dt>${title}</dt><dd>${body}</dd></div>`).join("")}</dl></details>`;
  }
  items.push(["견적 받는 법", `<p>${pricing.howTo}</p><p>${pricing.reply}</p>${kakaoUrl ? `<a class="button button-kakao" href="${kakaoUrl}" target="_blank" rel="noopener noreferrer">카카오톡으로 견적 문의</a>` : ""}`]);
  return `<dl class="pay-guide">${items.map(([title, body]) => `<div><dt>${title}</dt><dd>${body}</dd></div>`).join("")}</dl>`;
}
