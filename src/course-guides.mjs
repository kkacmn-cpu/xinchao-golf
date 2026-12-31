// Official-source facts and consultation questions, not live inventory or prices.
import { golfAreas } from "./site-data.mjs";

// 골프장마다 공통으로 붙는 공항 이동시간 질문(2026-11-14). 시간은 평소 교통 기준 안내값.
export function courseFaqs(course) {
  const area = golfAreas.find((item) => item.key === course.area);
  const airport = course.airport || area.airport;
  const distance = course.driveKm ? ` 거리는 ${course.driveKm.replace(/^약 /, "약 ")}입니다.` : "";
  const extra = course.driveNote ? ` ${course.driveNote}` : "";
  return [
    ...courseGuides[course.slug].faqs,
    [`${airport}에서 ${course.shortName}까지 얼마나 걸리나요?`, `평소 교통 기준 차량으로 약 ${course.drive} 걸립니다.${distance}${extra} 출퇴근 시간·주말·비 오는 날에는 더 걸릴 수 있으니, 도착일 라운드라면 입국 심사와 짐 찾기 시간까지 더해 티오프를 잡으세요.`],
  ];
}
export const courseGuides = {
  "thu-duc-country-club": {
    checkedAt: "2026-09-26",
    sources: [["Vietnam Golf & Country Club 공식 소개", "https://www.vietnamgolfcc.com/vn/"], ["동코스 공식 소개", "https://vietnamgolfcc.com/en/east-course"], ["공식 이용 예절", "https://vietnamgolfcc.com/en/club-etiquette.html"]],
    faqs: [
      ["투득CC 예약서에서 어떤 골프장 이름을 확인하나요?", "Vietnam Golf & Country Club을 확인하세요. 한국에서는 투득CC나 베트남CC 투득이라고도 부르는데 모두 같은 골프장입니다. 공식 소개의 전체 규모는 36홀입니다. ‘투득’이라는 지역명만 전달하지 말고 영문 상호와 이용할 홀 수를 함께 적어야 다른 코스와 혼동을 줄일 수 있습니다."],
      ["동코스와 서코스는 무엇이 다른가요?", "공식 안내는 동코스(East)가 서코스(West)보다 페어웨이가 넓다고 적고 있습니다. 동코스에는 자리를 잘 잡은 벙커와 물, 굴곡 있는 그린이 곳곳에 있습니다. 원하는 코스가 있으면 견적을 받을 때 함께 적어 주세요."],
      ["티타임 몇 분 전에 도착해야 하나요?", "공식 이용 예절은 티타임 20분 전까지 도착하라고 하고, 30~40분 전이면 여유 있다고 안내합니다. 바깥 음식과 음료는 클럽하우스와 코스에 가져갈 수 없습니다."],
      ["투득CC 안에서 숙박도 할 수 있나요?", "공식 사이트는 골프와 Lakeviews Villas를 따로 안내합니다. 골프 예약에 숙박이 자동 포함되는 것은 아닙니다. 라운드 날짜·인원·홀 수와 숙박 날짜·객실 수를 따로 적어 주세요."]
    ],
    related: ["hochiminh-thu-duc-golf-booking.html", "hochiminh-golf-36-hole-guide.html"]
  },
  "tan-son-nhat-golf-course": {
    checkedAt: "2026-09-26",
    sources: [["탄손넛 공식 코스·조명 시설 안내", "https://tansonnhatgolf.vn/en"]],
    faqs: [
      ["탄손넛 18홀 예약은 A·B·C·D를 모두 도나요?", "아닙니다. 공식 구성은 A·B·C·D 각 9홀, 총 36홀입니다. 시설 전체 규모와 예약한 라운드는 다릅니다. 18홀 견적을 받을 때 실제 배정할 두 코스와 티오프 시간을 함께 확인하세요."],
      ["탄손넛 야간 골프를 비행 당일에 넣어도 되나요?", "공식 안내에 코스 조명이 있지만 모든 날짜의 야간 티타임을 보장하지는 않습니다. 항공편 시간, 마지막 출발 시간, 완료 가능한 홀 수와 공항 이동을 함께 확인하세요. 공항 인근이라는 이유만으로 탑승 가능 일정을 확정하지 않습니다."]
    ],
    related: ["tan-son-nhat-golf-course-a-b-c-d-selection.html", "hochiminh-airport-fasttrack-golfbag-guide.html", "tan-son-nhat-night-golf-last-tee-time.html"]
  },
  "twin-doves-golf-club": {
    checkedAt: "2026-09-26",
    sources: [["Twin Doves 공식 코스·회원 안내", "https://twindovesgolf.vn/"]],
    faqs: [
      ["트윈도브의 루나·스텔라·솔레는 각각 몇 홀인가요?", "공식 안내는 Luna·Stella·Sole를 각 9홀, 전체 27홀로 구분합니다. 18홀을 원한다면 희망하는 코스 조합을 적고, 배정 가능 여부는 확정서에서 확인하세요."],
      ["트윈도브 회원 요금을 여행객 견적으로 사용해도 되나요?", "회원과 비회원 조건을 구분해야 합니다. 공식 사이트도 회원 예약과 방문객 예약을 나눕니다. 방문객 여부·날짜·인원·홀 수를 먼저 맞추고 캐디·공동 카트·식사·팁의 포함 범위를 대조하세요."]
    ],
    related: ["hochiminh-golf-course-price-guide.html", "hochiminh-golf-weekend-booking.html", "twin-doves-guest-tee-time-request-confirmation.html"]
  },
  "leman-golf-club": {
    checkedAt: "2026-09-26",
    sources: [["Vinpearl Golf Léman 공식 소개", "https://vinpearl.com/en/vinpearl-golf-leman"], ["빈펄 남코스 9홀 개장 공지 (2026-03-09)", "https://vinpearl.com/en/vinpearl-golf-leman-officially-launches-the-9-holes-of-the-south-course"]],
    faqs: [
      ["레만 골프장의 36홀 소개가 예약 당일 36홀 운영을 뜻하나요?", "아닙니다. 공식 소개의 36홀 전체 규모와 단계별 개장은 구분해야 합니다. 북코스 18홀 소개 외에 2026년 3월 8일 남코스 9홀 개장 공지가 있습니다. 예약일에 모든 코스가 열려 있는지는 날짜별로 확인해 드립니다."],
      ["레만 북코스와 남코스를 어떻게 요청하나요?", "Vinpearl Golf Léman이라는 상호, 희망 날짜와 이용 홀 수, 북·남코스 선호를 함께 전달하세요. 꾸찌 방면의 정확한 집결지와 배정 코스·티타임을 확인한 뒤 차량을 맞추는 순서가 좋습니다."]
    ],
    related: ["hochiminh-golf-36-hole-guide.html", "hochiminh-golf-rental-car-guide.html", "vinpearl-leman-south-nine-waste-bunker-course-check.html"]
  },
  "vung-tau-paradise-golf": {
    checkedAt: "2026-09-26",
    sources: [["Vung Tau Paradise 공식 코스 소개", "https://golfparadise.com.vn/en/about-us/"]],
    faqs: [
      // 12-27: 손님이 닫힌 날에 가지 않도록 날짜 확인 한 줄(맨 앞 질문).
      ["가려는 날 골프장이 여나요?", "날짜를 주시면 그날 여는지 먼저 확인해 드려요. 쉬는 날이 있을 수 있어, 예약을 잡기 전에 그날 열리는 코스와 티오프를 골프장에 물어본 뒤 안내합니다."],
      ["붕따우 파라다이스 27홀을 전부 예약해야 하나요?", "27홀은 공식 소개에 나온 시설 규모입니다. 실제 예약할 홀 수와 코스 조합은 별도 조건입니다. 18홀과 27홀 견적을 섞지 말고 같은 이용일·인원·포함 항목으로 비교하세요."],
      ["파라다이스와 호짬 골프를 같은 픽업 목적지로 적어도 되나요?", "아니요. 파라다이스는 붕따우의 코스이고, 더 블러프스는 호짬의 골프장입니다. 같은 여행권으로 묶더라도 숙소 주소·정확한 골프장·왕복 또는 편도 조건을 각각 적어야 차량 동선을 확인할 수 있습니다."]
    ],
    related: ["hochiminh-golf-rental-car-guide.html", "hochiminh-golf-travel-guide.html"]
  },
  "the-bluffs-grand-ho-tram": {
    checkedAt: "2026-09-26",
    sources: [["The Bluffs Grand Ho Tram 공식 소개", "https://thebluffshotram.com/"]],
    faqs: [
      ["더 블러프스는 어떤 골프장인가요?", "공식 소개 기준 Greg Norman이 설계한 18홀 코스입니다. 호짬 해안의 모래언덕을 활용한 링크스 스타일로 소개됩니다. 이 특징을 당일 바람·잔디 상태나 모든 홀의 전망 보장으로 해석하지 않습니다."],
      ["호짬 숙박과 더 블러프스 라운드는 한 견적인가요?", "골프와 숙박이 함께 확정된 상품인지 먼저 확인하세요. 라운드 날짜·홀 수, 호텔·객실·숙박일, 식사와 차량을 구분해야 골프만 예약한 경우와 비교할 수 있습니다. 소개 페이지는 객실이나 티타임 확보를 뜻하지 않습니다."]
    ],
    related: ["the-bluffs-grand-ho-tram-golf-booking-guide.html", "hochiminh-golf-clothing-guide.html"]
  },
  "taekwang-jeongsan-country-club": {
    checkedAt: "2026-09-26",
    sources: [["Emerald 공식 소개·구 Jeongsan 명칭", "https://www.emeraldcc.com.vn/club"], ["Emerald 공식 SUN·MOON 코스도", "https://www.emeraldcc.com.vn/course"]],
    faqs: [
      ["태광정산과 에메랄드는 서로 다른 골프장인가요?", "공식 Emerald Country Club 소개는 이전 이름이 Jeongsan이었다고 명시합니다. 구 태광정산과 에메랄드를 서로 다른 두 골프장으로 예약하지 마세요. 예전 일정표를 사용할 때는 현재 상호와 동나이 목적지를 함께 대조하세요."],
      ["에메랄드 코스와 이동 조건은 무엇을 확인하나요?", "공식 코스도는 SUN 9홀과 MOON 9홀, 총 18홀·파72입니다. 섬에 있는 코스이므로 이용일의 실제 진입 경로·집결지·차량 포함 여부를 확인해야 합니다. 구 자료의 보트 이동편이나 요금을 현재 조건으로 그대로 사용하지 않습니다."]
    ],
    related: ["hochiminh-golf-voucher-final-check.html", "hochiminh-golf-rental-car-guide.html", "emerald-country-club-jeongsan-name-access-confirmation.html"]
  },
  "long-thanh-golf-club": {
    checkedAt: "2026-09-26",
    sourceNote: "공식 코스 안내를 기준으로 힐·레이크 구성을 정리했습니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    sources: [["롱탄 공식 코스 안내", "https://www.longthanhgolfresort.com/choi-golf.html"]],
    faqs: [
      ["롱탄 힐과 레이크는 각각 몇 홀인가요?", "공식 코스 소개는 Hill 18홀과 Lake 18홀을 구분합니다. 전체 36홀 시설이라는 설명과 한 번 예약하는 라운드는 다릅니다. 희망 코스와 이용 홀 수를 지정해 견적을 요청하세요."],
      ["롱탄 18홀과 36홀 일정을 어떻게 비교하나요?", "같은 날짜·인원을 기준으로 배정 코스, 두 번째 티타임, 라운드 사이 휴식과 차량 대기 조건을 나눠 확인하세요. 첫 18홀 예약이 가능하다고 해서 당일 연속 36홀이 자동 확정되는 것은 아닙니다."]
    ],
    related: ["long-thanh-golf-booking-tee-time-transfer.html", "long-thanh-golf-practice-range-locker-guide.html", "long-thanh-weekend-booking-open-thursday.html"]
  },
  "song-be-golf-resort": {
    checkedAt: "2026-09-26",
    sources: [["송베 공식 27홀 코스 안내", "https://songbegolf.com.vn/san-golf.html"]],
    faqs: [
      ["송베 로터스·팜·데저트는 어떤 구분인가요?", "공식 코스 안내는 Lotus·Palm·Desert의 세 코스, 총 27홀을 소개합니다. 골프장 이름만 같다고 같은 라운드는 아니므로, 원하는 코스 조합과 이용 홀 수를 함께 확인하세요."],
      ["송베 코스를 지정하면 그대로 확정되나요?", "희망 코스 요청과 배정 확정은 다릅니다. 이용 날짜·인원·티타임과 코스 조합을 확정서에서 대조하고, 변경될 경우 안내받을 연락 방법도 정하세요. 이 홈페이지에서는 코스 재고를 실시간 조회하지 않습니다."]
    ],
    related: ["hochiminh-golf-voucher-final-check.html", "hochiminh-golf-tee-time-change-request.html", "song-be-golf-18-hole-course-selection.html"]
  },
  "dong-nai-golf-resort": {
    checkedAt: "2026-09-26",
    sources: [["Dong Nai Golf Resort 공식 소개", "https://dongnaigolf.com.vn/vi"]],
    faqs: [
      ["동나이 골프 예약이라고만 전달하면 충분한가요?", "Dong Nai Golf Resort라는 정확한 상호를 함께 적으세요. 동나이는 지역명이기도 해서 롱탄이나 에메랄드 등 다른 코스를 가리킬 수 있습니다. 공식 코스 구성은 A·B·C, 총 27홀입니다."],
      ["동나이CC 왕복 차량 문의에 무엇이 필요한가요?", "숙소 주소, 이용할 골프장과 홀 수, 희망 티타임, 인원·골프백 수, 라운드 뒤 목적지를 보내세요. 여러 코스가 있는 지역이므로 골프장 이름 없이 ‘동나이 왕복’만으로 시간과 차량 조건을 확정하지 않습니다."]
    ],
    related: ["hochiminh-dongnai-golf-booking.html", "hochiminh-golf-rental-car-guide.html"]
  },
  "harmony-golf-park": {
    checkedAt: "2026-09-26",
    sources: [["Harmonie Golf Park 공식 소개", "https://harmoniegolfpark.com/en/"]],
    faqs: [
      ["하모니 골프장의 공식 영문 이름과 규모는?", "Harmonie Golf Park입니다. 공식 소개는 Jim Engh가 설계한 18홀 코스를 설명합니다. 예약서·지도·차량 목적지에 이 이름을 함께 사용하면 비슷한 표기로 생기는 혼동을 줄일 수 있습니다."],
      ["하모니의 홈페이지 소개가 오늘의 예약 가능 여부인가요?", "아닙니다. 공식 소개에는 2018년 개장 당시 문구도 남아 있습니다. 코스의 설계·규모와 오늘의 운영 상태를 구분하고, 희망일의 티타임과 대여 장비·차량 조건은 따로 확인해야 합니다."]
    ],
    related: ["hochiminh-golf-booking-guide.html", "hochiminh-golf-club-rental-checklist.html"]
  },
  "west-lakes-golf-villas": {
    checkedAt: "2026-09-26",
    sources: [["West Lakes Golf & Villas 공식 소개", "https://www.westlakesgolf.com/"]],
    faqs: [
      ["웨스트레이크는 지금 27홀이 확정되어 있나요?", "공식 소개에는 2018년 18홀 완공과 2019년 9홀 추가 예정 문구가 함께 남아 있습니다. 예정 문구를 현재 운영 완료로 읽으면 안 됩니다. 예약일의 실제 운영 코스와 이용 가능한 홀 수를 확인해야 합니다."],
      ["웨스트레이크를 선택할 때 어떤 동선을 비교하나요?", "공식 소개는 호치민 서부의 Thomson Perrett 설계 코스로 안내합니다. 동부·동나이 방면 코스와 같은 방향으로 취급하지 말고, 출발 숙소와 다음 목적지를 기준으로 왕복·편도 차량 조건을 비교하세요."]
    ],
    related: ["hochiminh-golf-rental-car-guide.html", "hochiminh-golf-departure-time-checklist.html"]
  },
  // 2026-11-14 베트남 전역 확장: 기존 가이드 글의 공식 출처와 골프장 공식 사이트 기준.
  "royal-long-an-golf": {
    checkedAt: "2026-11-14",
    sources: [["Royal Long An 공식 사이트", "https://royallongangolfandcountryclub.com/en/home/"], ["Royal Long An 공식 셔틀 안내", "https://royallongangolfandcountryclub.com/en/tien-ich/shuttle-bus/"]],
    faqs: [
      ["로얄롱안은 27홀을 모두 칠 수 있나요?", "로얄롱안은 2023년 18홀을 먼저 열고, 2024년 말 세 번째 9홀을 더해 지금은 27홀로 소개됩니다. 예약일에 실제로 운영하는 코스와 이용할 홀 수를 확정서에서 따로 확인하고, 18홀과 27홀 견적을 섞어 비교하지 마세요."],
      ["로얄롱안 무료 셔틀만 믿고 일정을 짜도 되나요?", "공식 사이트에 호치민 왕복 셔틀 안내가 있지만 출발 시각·탑승 위치·좌석은 날짜마다 다를 수 있습니다. 셔틀 예약이 확정되지 않았다면 티오프에 맞춘 개별 차량을 함께 비교해 두는 편이 안전합니다."]
    ],
    related: ["royal-long-an-golf-shuttle-booking-check.html", "guide/royal-long-an-27-hole-hochiminh-day-trip-plan.html"]
  },
  "long-bien-golf-course": {
    checkedAt: "2026-11-14",
    sources: [["Long Bien Golf Course 공식 사이트", "https://www.longbiengolf.vn"]],
    faqs: [
      ["롱비엔 골프장은 하노이 시내에서 가깝나요?", "롱비엔은 하노이 시내 안에 있는 27홀 골프장이라 시내 호텔에서 이동 부담이 적은 편입니다. 다만 출퇴근 시간 다리 구간이 막힐 수 있으니 숙소 주소와 티오프를 함께 보내 차량 시간을 맞추세요."],
      ["롱비엔 야간 라운드는 아무 날이나 되나요?", "공식 소개에 조명 시설이 있지만 모든 날짜·시간의 야간 티오프를 보장하지는 않습니다. 희망일의 마지막 출발 시간, A·B·C 코스 배정과 귀가 차량을 같은 확정서에서 확인하세요."]
    ],
    related: ["guide/long-bien-golf-course-night-round-booking.html", "guide/hanoi-business-trip-golf-course.html"]
  },
  "sky-lake-golf": {
    checkedAt: "2026-11-14",
    sources: [["스카이레이크CC 공식 한국어 예약 안내", "https://skylakegolfclub.vn/Kor/Reservation/ReservationGuide.aspx"]],
    faqs: [
      ["스카이레이크 Sky 코스와 Lake 코스는 어떻게 다른가요?", "스카이레이크는 Sky 18홀과 Lake 18홀, 두 코스로 운영됩니다. 같은 골프장이라도 배정 코스에 따라 라운드 느낌이 달라지므로 희망 코스를 적고 실제 배정 코스를 확정서에서 확인하세요."],
      ["스카이레이크 예약은 언제까지 해야 하나요?", "공식 한국어 예약 안내는 마감 시한과 확인 전화 절차를 따로 안내합니다. 출발이 가까울수록 원하는 시간이 없을 수 있으니 날짜·인원·희망 티오프를 미리 정해 문의하세요."]
    ],
    related: ["guide/sky-lake-online-booking-48-hour-confirmation-call.html", "guide/multi-course-consecutive-round-transfer-plan.html"]
  },
  "brg-kings-island": {
    checkedAt: "2026-11-14",
    sources: [["킹스아일랜드 공식 플레이 규정", "https://kingsislandgolf.vn/1/277/B-REGULATIONS-OF-GOLF-PLAY"], ["킹스아일랜드 공식 위치·문의", "https://kingsislandgolf.vn/1/34/Lien-he"]],
    faqs: [
      ["킹스아일랜드의 세 코스는 어떻게 고르나요?", "킹스아일랜드는 레이크사이드·마운틴뷰·킹스 세 코스, 총 55홀입니다. 호수 건너 코스는 보트로 이동하므로 배정 코스에 따라 체크인 후 출발까지 걸리는 시간이 달라집니다. 희망 코스와 실제 배정을 함께 확인하세요."],
      ["킹스아일랜드 예약은 며칠 전까지 해야 하나요?", "공식 규정에 예약 가능 기간과 한 조 인원 기준이 있습니다. 단체는 조 수가 늘수록 같은 시간대 확보가 어려우니 날짜·인원·대체 시간을 먼저 정해 문의하세요."]
    ],
    related: ["guide/kings-island-booking-window-player-limit-check.html", "guide/multi-course-consecutive-round-transfer-plan.html"]
  },
  "tam-dao-golf": {
    checkedAt: "2026-11-14",
    sources: [["설계사 IMG 소개", "https://www.imgprestige.com/tam-dao-golf-resort"], ["땀다오 골프장 공식 안내(예약 규정, 골프장 소개)"]],
    faqs: [
      ["땀다오 골프장은 노이바이 공항에서 바로 갈 수 있나요?", "땀다오는 하노이 시내보다 노이바이 공항 쪽에 가까워 도착일이나 출국일에 라운드를 넣는 일정이 많습니다. 항공 도착 뒤 입국·짐 찾기 시간을 더해 티오프를 잡고, 골프백을 실을 차량을 미리 정하세요."],
      ["땀다오 여름에는 티오프 시간이 바뀌나요?", "땀다오는 계절에 따라 티오프 시간 변경을 공지한 적이 있습니다. 예전 일정표를 그대로 쓰지 말고 예약일 기준 운영 시간과 확정 티오프를 다시 확인하세요."]
    ],
    related: ["tam-dao-golf-booking-rules-tee-time.html", "guide/tam-dao-noi-bai-airport-tee-time-transfer-plan.html"]
  },
  "thanh-lanh-valley-golf": {
    checkedAt: "2026-11-14",
    sources: [["탄라잉 공식 코스 소개", "https://thanhlanhgolf.com/vi/ve-chung-toi"], ["탄라잉 공식 연락처", "https://thanhlanhgolf.com/vi/lien-he"]],
    faqs: [
      ["탄라잉 골프장은 어떤 곳인가요?", "탄라잉 밸리는 하노이 북서쪽 탄라잉 호수 계곡에 있는 18홀 골프장으로, 닉 팔도 설계로 소개됩니다. 산과 호수가 둘러싼 지형이라 하노이 시내 코스와 다른 풍경을 원하는 분들이 많이 찾습니다."],
      ["탄라잉 차량은 무엇을 기사에게 보내야 하나요?", "비슷한 이름의 장소가 있어 골프장 공식 주소와 지도 핀을 함께 보내야 합니다. 숙소 주소, 인원·골프백 수, 확정 티오프와 라운드 뒤 목적지까지 한 번에 전달하세요."]
    ],
    related: ["guide/thanh-lanh-hanoi-day-trip-address-route-check.html", "guide/multi-course-consecutive-round-transfer-plan.html"]
  },
  "dai-lai-golf": {
    checkedAt: "2026-11-14",
    sources: [["다이라이 골프클럽 공식 코스 설명", "https://dailaigolf.com.vn/mo-ta-18-ho-gon.html"], ["다이라이 골프클럽 공식 사이트", "https://dailaigolf.com.vn/"]],
    faqs: [
      ["다이라이 골프장은 몇 홀인가요?", "다이라이 골프클럽 공식 코스 설명은 A·B·C 세 구간, 27홀을 안내합니다. 18홀을 칠 때 어느 두 구간이 배정되는지는 예약일에 따라 다르니 확정서에서 확인하세요."],
      ["다이라이 호수에 골프장이 여러 곳인가요?", "다이라이 호수 주변에는 이름이 비슷한 다른 골프장도 있습니다. 예약서와 차량 목적지에 Dai Lai Golf Club이라는 정확한 이름과 공식 주소를 함께 적어야 엉뚱한 곳으로 가는 일을 막을 수 있습니다."]
    ],
    related: ["dai-lai-golf-booking-27-holes.html", "guide/multi-course-consecutive-round-transfer-plan.html"]
  },
  "montana-golf-course": {
    checkedAt: "2026-11-14",
    sources: [["Montaña Golf Course 공식 사이트", "https://montana.grandline.com.vn/"]],
    faqs: [
      ["몬타냐 골프장은 지금 몇 홀을 칠 수 있나요?", "몬타냐는 전체 36홀로 계획된 새 골프장이고, 2026년 East 코스 18홀부터 운영을 시작했습니다. 전체 개발 규모와 예약일에 실제로 열리는 코스를 구분해 확인하세요."],
      ["몬타냐 골프장 위치는 어디인가요?", "공식 예약 안내는 푸토성 틴민을 위치로 표시합니다. 행정구역 통합 전 지명과 섞여 혼동이 생길 수 있으니 차량에는 공식 지도 위치를 보내고, 산길 이동 시간을 넉넉하게 잡으세요."]
    ],
    related: ["montana-golf-course-october-booking-check.html", "guide/multi-course-consecutive-round-transfer-plan.html"]
  },
  "vinpearl-golf-hai-phong": {
    checkedAt: "2026-11-14",
    sources: [["Vinpearl Golf Hai Phong 공식 소개", "https://vinpearl.com/en/vinpearl-golf-hai-phong"]],
    faqs: [
      ["빈펄 골프 하이퐁은 하노이에서 당일로 갈 수 있나요?", "하노이에서 고속도로로 약 2시간 거리라 당일 왕복도 가능하지만, 이른 티오프라면 하이퐁에서 1박하는 편이 여유롭습니다. 하롱베이 일정과 묶으면 이동을 한 번에 줄일 수 있습니다."],
      ["빈펄 하이퐁 36홀은 어떻게 나뉘나요?", "빈펄 골프 하이퐁은 두 개의 18홀 코스, 총 36홀로 소개됩니다. 희망 코스를 적어도 배정은 날짜마다 달라질 수 있으니 확정서의 코스명과 티오프를 함께 확인하세요."]
    ],
    related: ["guide/vinpearl-golf-hai-phong-2026-price-check.html", "guide/vinpearl-golf-online-request-confirmation-check.html"]
  },
  "montgomerie-links-vietnam": {
    checkedAt: "2026-11-14",
    sources: [["몽고메리 링크스 공식 오시는 길", "https://www.montgomerielinks.com/how-to-get-here"], ["몽고메리 링크스 공식 클럽 규정", "https://www.montgomerielinks.com/news/club-regulations"]],
    faqs: [
      ["몽고메리 링크스는 다낭 도착일에 칠 수 있나요?", "공식 안내는 다낭 공항에서 20분이라고 적고 있지만, 이것은 차량 이동만의 시간입니다. 착륙 뒤 입국 심사, 짐·골프백 찾기, 체크인 시간까지 더해 티오프를 잡아야 도착일 라운드가 무리 없이 진행됩니다."],
      ["몽고메리 링크스 복장 규정이 있나요?", "공식 클럽 규정에 복장과 플레이 규칙이 안내돼 있습니다. 깃 있는 상의와 골프화 등 기본 규정을 출발 전에 확인하고, 대여 장비가 필요하면 예약할 때 함께 요청하세요."]
    ],
    related: ["guide/montgomerie-links-vietnam-tee-time-dress-code-booking.html", "guide/danang-airport-montgomerie-links-arrival-day-plan.html"]
  },
  "legend-danang-golf-resort": {
    checkedAt: "2026-11-14",
    sources: [["Legend Danang Golf Resort 공식 사이트", "https://dananggolfclub.com"]],
    faqs: [
      ["레전드 다낭과 BRG 다낭은 같은 골프장인가요?", "네. 예전 BRG 다낭 골프 리조트가 지금 Legend Danang Golf Resort라는 이름을 쓰고 있습니다. 예전 일정표나 기사 안내에 BRG라는 이름이 남아 있다면 현재 이름과 같은 곳인지 함께 확인하세요."],
      ["레전드 다낭 노먼 코스와 니클라우스 코스 중 어디를 고르나요?", "그렉 노먼 코스와 잭 니클라우스 코스, 두 개의 18홀이 있습니다. 풍경과 경기 부담을 같은 질문으로 비교해 고르고, 희망 시간에 자리가 없을 때 다른 코스도 괜찮은지 미리 정해 두세요."]
    ],
    related: ["guide/danang-legend-norman-nicklaus-course-differences.html", "guide/danang-airport-montgomerie-links-arrival-day-plan.html"]
  },
  "ba-na-hills-golf-club": {
    checkedAt: "2026-11-14",
    sources: [["바나힐스 골프클럽 공식 코스 안내", "https://banahillsgolf.com/the-course/"], ["바나힐스 공식 야간 골프 안내", "https://banahillsgolf.com/floodlit-golf/"]],
    faqs: [
      ["바나힐스 골프클럽은 야간에도 칠 수 있나요?", "공식 안내에 조명 시설을 갖춘 야간 골프가 소개돼 있습니다. 다만 날짜마다 야간 티오프 운영이 다를 수 있으니 희망일의 마지막 출발 시간과 다낭 시내로 돌아오는 차량을 함께 확인하세요."],
      ["바나힐스 골프장과 바나힐 관광지는 같은 곳인가요?", "이름은 비슷하지만 골프장과 케이블카를 타는 관광지는 따로 있는 시설입니다. 기사에게 Ba Na Hills Golf Club이라는 정확한 이름과 주소를 보내세요."]
    ],
    related: ["guide/ba-na-hills-golf-club-night-tee-time-booking.html", "guide/ba-na-hills-october-night-golf-return-transfer-plan.html"]
  },
  "hoiana-shores-golf-club": {
    checkedAt: "2026-11-14",
    sources: [["호이아나 쇼어스 공식 골프 안내", "https://hoiana.com/golf/"], ["호이아나 쇼어스 공식 예약 페이지", "https://golf.hoiana.com/golf"]],
    faqs: [
      ["호이아나 쇼어스 단체 예약은 몇 명까지 온라인으로 되나요?", "공식 온라인 예약에는 한 번에 신청할 수 있는 인원 제한이 있어, 그보다 많은 단체는 따로 문의해야 합니다. 조 수와 희망 티오프 간격을 정해 한 번에 요청하세요."],
      ["호이아나 쇼어스는 다낭 시내에서 멀지 않나요?", "공식 안내는 다낭 공항에서 차로 45분이라고 적고 있습니다. 다낭 시내 숙소라면 왕복 이동 시간이 길어지므로, 호이안이나 호이아나 리조트 숙박과 묶는 일정도 함께 비교해 보세요."]
    ],
    related: ["hoiana-shores-golf-club-booking-guide.html", "guide/hoiana-shores-golf-group-over-eight-booking.html"]
  },
  "vinpearl-golf-nam-hoi-an": {
    checkedAt: "2026-11-14",
    sources: [["Vinpearl Golf Nam Hoi An 공식 소개", "https://vinpearl.com/en/nam-hoi-an/discovery-and-activies/vinpearl-golf-nam-hoi-an"]],
    faqs: [
      ["빈펄 남호이안은 다낭 공항에서 얼마나 먼가요?", "빈펄 공식 안내는 약 30km로 적지만, 다낭 공항에서 도로로는 약 50km·차량 1시간 안팎입니다. 숙소 위치에 따라 차량 시간이 달라집니다. 다낭 시내보다 호이안 남쪽에 가까워 리조트 숙박과 묶는 일정이 편합니다."],
      ["빈펄 남호이안 티오프는 어떻게 확정하나요?", "온라인 요청을 보낸 것과 확정은 다릅니다. 날짜·인원·홀 수·희망 시간을 보낸 뒤 예약번호와 확정 티오프가 적힌 회신을 받아야 일정표에 넣을 수 있습니다."]
    ],
    related: ["guide/vinpearl-nam-hoi-an-tee-time-arrival-check.html", "guide/hoi-an-golf-old-town-itinerary.html"]
  },
  "laguna-golf-lang-co": {
    checkedAt: "2026-11-14",
    sources: [["라구나 골프 랑꼬 공식 소개", "https://www.lagunalangco.com/golf/"], ["라구나 골프 랑꼬 공식 예약", "https://www.lagunalangco.com/golf/booking/"]],
    faqs: [
      ["라구나 랑꼬는 다낭에서 어떻게 가나요?", "다낭에서 하이반 터널을 지나 북쪽으로 약 1시간 거리입니다. 후에 푸바이 공항에서도 비슷한 거리라 다낭과 후에 일정을 잇는 중간 지점으로 많이 씁니다."],
      ["라구나 랑꼬 예약을 취소하면 언제부터 비용이 생기나요?", "골프장 기준으로 1~11명은 14일 전부터 50%, 7일 전부터 100%입니다(2026년 12월 28일 골프장 공식 예약 쪽 확인). 인원이 많으면 기한이 길어집니다. 저희를 통한 예약은 이 쪽의 취소·환불 규정을 봐 주세요."]
    ],
    related: ["guide/laguna-lang-co-1-to-8-player-cancellation-deadline.html", "guide/laguna-lang-co-golf-airport-hue-route-plan.html"]
  },
  "kn-golf-links-cam-ranh": {
    checkedAt: "2026-11-14",
    sources: [["KN 골프링크스 공식 코스 안내", "https://www.kngolflinks.com/golf-courses"]],
    faqs: [
      ["KN 골프링크스 27홀은 어떻게 나뉘나요?", "KN 골프링크스는 그렉 노먼이 설계한 링크스 18홀과 오아시스 9홀, 총 27홀로 소개됩니다. 18홀만 칠지, 9홀을 더할지 정해 같은 조건으로 견적을 받으세요."],
      ["KN 골프링크스는 깜란 공항 도착일에 칠 수 있나요?", "공항에서 가까워 차량 이동은 20~25분 안팎이지만, 입국 심사와 골프백 수령 시간을 더해야 합니다. 항공 지연을 생각해 대체 티오프나 다음 날 라운드도 함께 정해 두세요."]
    ],
    related: ["guide/kn-golf-links-cam-ranh-18-27-hole-booking-check.html", "guide/cam-ranh-airport-kn-golf-nha-trang-route-plan.html"]
  },
  "vinpearl-golf-nha-trang": {
    checkedAt: "2026-11-14",
    sources: [["Vinpearl Golf Nha Trang 공식 코스 안내", "https://vinpearl.com/en/vinpearl-golf-nha-trang"], ["Vinpearl Nha Trang 공식 섬 이동 안내", "https://vinpearl.com/en/how-to-get-to-vinpearl-nha-trang"]],
    faqs: [
      ["빈펄 골프 나트랑은 섬으로 어떻게 들어가나요?", "골프장은 나트랑 앞바다 혼쩨섬에 있어 선착장에서 케이블카나 배로 건너갑니다. 케이블카 점검이나 날씨가 나쁜 날에는 배로 바뀔 수 있으니 섬 이동 수단과 첫 출발 시간을 미리 확인하세요."],
      ["빈펄 나트랑 단체는 이동을 어떻게 맞추나요?", "단체는 본토 차량, 섬 이동, 섬 안 셔틀을 한 번에 맞춰야 합니다. 조별 티오프 간격과 귀가 시간을 정한 뒤 선착장 집결 시간을 역산해 일행 모두에게 같은 안내를 보내세요."]
    ],
    related: ["vinpearl-golf-nha-trang-booking-guide.html", "guide/nha-trang-island-golf-group-transfer-plan.html"]
  },
  "dalat-palace-golf-club": {
    checkedAt: "2026-11-14",
    sources: [["Dalat Palace Golf Club 공식 사이트", "https://www.dalatpalacegolf.com"]],
    faqs: [
      ["달랏 팰리스 골프장은 시내에서 가깝나요?", "달랏 팰리스는 달랏 시내 쑤언흐엉 호수 북쪽 언덕에 있어 시내 숙소에서 차로 5분 안팎입니다. 공항에서는 약 30km 떨어져 있으니 도착일보다 둘째 날 라운드가 여유롭습니다."],
      ["달랏 팰리스 단체는 조 편성을 어떻게 하나요?", "8명이 넘으면 조가 나뉘어 출발 시간이 달라집니다. 조별 명단과 티오프 간격을 먼저 확정하고, 차량은 첫 조 출발 시간에 맞춰 배차하세요."]
    ],
    related: ["guide/dalat-golf-palace-tuyen-lam-sightseeing.html", "guide/dalat-golf-2-night-3-day-two-course-schedule.html"]
  },
  "sam-tuyen-lam-golf": {
    checkedAt: "2026-11-14",
    sources: [["SAM 뚜옌럼 골프클럽 공식 소개"]],
    faqs: [
      ["SAM 뚜옌럼은 공항과 시내 중 어디에 가깝나요?", "달랏 시내에 더 가깝습니다. 리엔크엉 공항에서 골프장까지는 도로로 약 25~28km(차로 30~40분), 달랏 시내에서는 출발하는 곳에 따라 약 15~19km입니다. 공항과 시내 사이에 있어 도착일이나 출국일 동선에 넣기 좋습니다."],
      ["SAM 뚜옌럼을 기사에게 어떻게 알려주나요?", "뚜옌럼 호수 관광지구 안에 여러 시설이 있어 달랏 골프장이라고만 하면 혼동될 수 있습니다. SAM Tuyen Lam Golf라는 정확한 이름과 지도 위치를 함께 보내세요."]
    ],
    related: ["guide/lien-khuong-airport-sam-tuyen-lam-golf-route-plan.html", "guide/dalat-golf-2-night-3-day-two-course-schedule.html"]
  },
  "dalat-at-1200": {
    checkedAt: "2026-11-14",
    sources: [["The Dalat at 1200 공식 예약 안내", "https://www.dalat1200.com/vi/booking/"]],
    faqs: [
      ["달랏 1200은 공항에서 얼마나 가깝나요?", "달랏 1200은 리엔크엉 공항에서 가장 가까운 달랏 골프장으로, 평소 교통 기준 차량 약 30~40분(약 15~17km)입니다. 달랏 시내 숙소에서는 오히려 더 멀 수 있으니 숙소 위치와 함께 동선을 정하세요."],
      ["달랏 1200 예약 신청에는 무엇을 적나요?", "공식 예약 안내에는 플레이 날짜와 시간, 인원, 홀 수와 연락처를 적는 신청 양식이 있습니다. 신청과 확정은 다르니 확정 회신에서 티오프와 포함 항목을 다시 확인하세요."]
    ],
    related: ["dalat-1200-invitation-booking-guide.html", "guide/dalat-golf-2-night-3-day-two-course-schedule.html"]
  },
  "vinpearl-golf-phu-quoc": {
    checkedAt: "2026-12-26",
    sources: [["빈펄 골프 푸꾸옥 공식 소개", "https://vinpearl.com/en/vinpearl-golf-phu-quoc"]],
    faqs: [
      ["푸꾸옥 도착 당일에 빈펄 골프를 칠 수 있나요?", "공항에서 섬 북쪽 골프장까지 차량 35~50분이 걸립니다. 오전 도착 항공이라면 오후 티오프를 검토할 수 있지만, 항공 지연과 체크인 시간을 생각해 대체 시간도 함께 정해 두세요."],
      ["빈펄 푸꾸옥은 몇 홀인가요?", "빈펄 공식 안내로 18홀 파72 코스입니다. 예약할 때 이용 홀 수와 티오프를 확정서에서 함께 확인하세요."]
    ],
    related: ["vinpearl-golf-phu-quoc-booking-checklist.html", "guide/vinpearl-phu-quoc-arrival-day-3pm-tee-window.html"]
  },
  "novaworld-phan-thiet-golf": {
    "checkedAt": "2026-11-14",
    "sources": [
      [
        "노바월드 판티엣 공식 사이트",
        "https://novaworldphanthiet.com.vn/"
      ]
    ],
    "faqs": [
      [
        "노바월드 판티엣 오션 코스와 가든 코스는 어떻게 다른가요?",
        "두 코스 모두 그렉 노먼 설계의 18홀 파72입니다. 오션 코스가 먼저 2021년에 열렸고 뒤쪽 티 기준 약 7,400야드로 더 길며, 가든 코스는 2022년에 열렸고 약 7,200야드입니다. 오션 코스는 2022년 베트남 최우수 신규 골프장 상을 받았습니다."
      ],
      [
        "노바월드 판티엣 판티엣 공항으로 바로 갈 수 있나요?",
        "아직은 안 됩니다. 판티엣 공항 민간 터미널은 2026년 4월에 착공했고 여객 운항 개시일은 정해지지 않았습니다. 현재는 호치민 떤선녓 공항에 내려 고속도로로 이동하는 방법이 일반적입니다."
      ]
    ],
    "related": [
      "hochiminh-golf-rental-car-guide.html",
      "guide/multi-city-transfer-day-plan.html"
    ]
  },
  "sea-links-golf": {
    "checkedAt": "2026-11-14",
    "sources": [
      [
        "Sea Links 공식 골프 안내",
        "https://www.sealinkscity.com/golf/"
      ],
      [
        "Sea Links 공식 코스 정보(설계·홀 수)",
        "https://www.sealinkscity.com/golf/san-gon-120.html"
      ]
    ],
    "faqs": [
      [
        "씨링크스 골프는 어떤 코스인가요?",
        "골프플랜의 로널드 프림이 설계한 18홀 파72 코스로, 바다를 내려다보는 언덕 위에 있어 대부분 홀에서 바다가 보입니다. 바람의 영향을 많이 받는 링크스 스타일 코스로 소개됩니다."
      ],
      [
        "씨링크스 골프장 안에 숙소가 있나요?",
        "같은 씨링크스 시티 단지 안에 씨링크스 비치 호텔, 씨링크스 빌라, 오션 비스타 아파트 등이 있어 숙박과 라운드를 한곳에서 해결할 수 있습니다. 판티엣 시내와 무이네 사이에 있습니다."
      ]
    ],
    "related": [
      "hochiminh-golf-rental-car-guide.html",
      "guide/multi-city-transfer-day-plan.html"
    ]
  },
  "sonadezi-chau-duc-golf": {
    "checkedAt": "2026-11-14",
    "sources": [
      [
        "Chau Duc Golf Course 공식 사이트",
        "https://chauducgolfcourse.com.vn/"
      ]
    ],
    "faqs": [
      [
        "쩌우득CC 36홀 골프장인가요?",
        "계획은 리조트 코스와 토너먼트 코스를 합한 36홀이지만, 공식 사이트에는 현재 A·B 9홀씩 18홀로 안내돼 있습니다. 2023년 11월 18일 정식 개장했고 그 전에 시범 운영을 했습니다."
      ],
      [
        "쩌우득CC 붕따우 시내에서 가까운가요?",
        "붕따우 해변이 아니라 내륙 쩌우득 지역의 산업·도시 단지 안에 있습니다. 호치민에서 붕따우로 가는 길 중간쯤이라 호치민 출발 당일 라운드로도 다녀올 수 있습니다."
      ]
    ],
    "related": [
      "hochiminh-golf-rental-car-guide.html",
      "hochiminh-golf-departure-time-checklist.html"
    ]
  },
  "anara-binh-tien-golf": {
    "checkedAt": "2026-11-14",
    "sources": [
      [
        "ANARA Golf Club 공식 안내",
        "https://anarabinhtien.com/anara-golf-club/"
      ]
    ],
    "faqs": [
      [
        "나라 빈띠엔과 아나라 빈띠엔은 같은 곳인가요?",
        "같은 곳입니다. 2022년 Nara Binh Tien이라는 이름으로 문을 열었고 2023년 10월 ANARA Binh Tien Golf Club으로 이름을 바꿨습니다. 예약 사이트에 옛 이름이 남아 있는 경우가 있으니 주의하세요."
      ],
      [
        "아나라 빈띠엔 나트랑 시내에서 가깝나요?",
        "아닙니다. 골프장은 나트랑이 아니라 깜란 공항 남쪽 옛 닌투언 지역 해안에 있습니다. 깜란 공항에서 약 45km라 공항에서 바로 가기 좋고, 나트랑 시내에서는 이동 시간이 더 걸립니다."
      ]
    ],
    "related": [
      "guide/nha-trang-golf-stay-area-cam-ranh-city-island.html",
      "guide/cam-ranh-airport-kn-golf-nha-trang-route-plan.html"
    ]
  },
  "diamond-bay-golf": {
    "checkedAt": "2026-11-14",
    "sources": [
      [
        "Diamond Bay Golf & Villas 공식 사이트",
        "https://diamondbaygolfvillas.com/"
      ]
    ],
    "faqs": [
      [
        "다이아몬드베이 골프는 누가 설계했나요?",
        "공식 사이트에 미국 설계가 앤디 다이(Andy Dye)의 작품으로 나와 있습니다. 바다를 끼고 있는 18홀 챔피언십 코스이며, 닉 팔도 설계로 잘못 소개되는 경우가 있으니 주의하세요."
      ],
      [
        "다이아몬드베이 공항에서 가까운가요?",
        "나트랑 시내보다 남쪽, 깜란 공항 방향에 있어 공항에서 차로 30분 안팎이면 닿는 편입니다. 시내 호텔보다 공항에서 바로 가기 좋은 위치입니다."
      ]
    ],
    "related": [
      "guide/nha-trang-golf-stay-area-cam-ranh-city-island.html",
      "guide/cam-ranh-airport-kn-golf-nha-trang-route-plan.html"
    ]
  },
  "eschuri-vung-bau-golf": {
    "checkedAt": "2026-11-14",
    "sources": [
      [
        "Eschuri Vung Bau 공식 사이트",
        "https://eschurivungbau.com.vn/en"
      ]
    ],
    "faqs": [
      [
        "에스츄리 붕바우 야간 라운드가 가능한가요?",
        "가능합니다. 공식 사이트는 조명 시설을 갖춘 야간 골프를 이 골프장의 특징으로 소개합니다. 바닷가 코스라 해 질 녘 일몰을 보며 치는 라운드도 인기입니다."
      ],
      [
        "에스츄리 붕바우 썬그룹 리조트 숙박객 혜택이 있나요?",
        "공식 사이트에 푸꾸옥의 썬그룹 계열 리조트에 묵는 손님을 위한 Stay & Play(숙박 포함 골프 요금)가 안내돼 있습니다. 조건은 시기마다 바뀌니 예약 전에 확인하세요."
      ]
    ],
    "related": [
      "guide/phu-quoc-parents-golf-stay.html",
      "guide/vinpearl-phu-quoc-arrival-day-3pm-tee-window.html"
    ]
  },
  "dragon-golf-links": {
    "checkedAt": "2026-11-14",
    "sources": [
      [
        "Dragon Golf Links 공식 사이트",
        "https://dragongolflinks.vn/"
      ]
    ],
    "faqs": [
      [
        "드래곤 골프링크스 27홀이 모두 열려 있나요?",
        "그렇습니다. 2023년 1단계로 문을 연 뒤 2단계 공사를 마치고 2025년 8월 23일 27홀 완공 행사를 열었습니다. 9홀씩 세 코스를 조합해 18홀을 칩니다."
      ],
      [
        "드래곤 골프링크스 공항과 하롱에서 얼마나 먼가요?",
        "공식 사이트에 깟비 국제공항에서 27km, 하롱 시내에서 60km, 하노이에서 123km로 나와 있습니다. 하이퐁 도착 당일 라운드나 하롱 일정과 묶기에 좋은 위치입니다."
      ]
    ],
    "related": [
      "guide/vinpearl-golf-hai-phong-2026-price-check.html",
      "guide/multi-city-transfer-day-plan.html"
    ]
  },
  "ruby-tree-golf": {
    "checkedAt": "2026-11-14",
    "sources": [
      [
        "Ruby Tree Golf Resort 공식 사이트",
        "https://rubytreegolf.vn/"
      ]
    ],
    "faqs": [
      [
        "루비트리 도선 시사이드 골프와 같은 곳인가요?",
        "같은 곳입니다. 예전에는 Do Son Seaside Golf Resort라는 이름이었고 BRG 그룹이 인수한 뒤 Ruby Tree Golf Resort로 바뀌었습니다. 같은 도선 지역의 드래곤 골프 링크스와는 다른 골프장입니다."
      ],
      [
        "루비트리 코스는 어떤가요?",
        "공식 사이트 기준 18홀 파72, 전장 6,836m입니다. 바다를 앞에 두고 산을 등진 해변 코스로, 홀을 따라 자연 워터해저드가 이어집니다. 하이퐁 시내에서 약 15분 거리입니다."
      ]
    ],
    "related": [
      "guide/vinpearl-golf-hai-phong-2026-price-check.html",
      "guide/multi-city-transfer-day-plan.html"
    ]
  },
  "sono-felice-country-club": {
    "checkedAt": "2026-11-14",
    "sources": [
      [
        "Sono Felice CC 공식 위치 안내",
        "https://www.sonofelicecchp.com/content/about_location"
      ]
    ],
    "faqs": [
      [
        "소노펠리체 송지아, 소노벨과 같은 골프장인가요?",
        "같은 곳입니다. 송지아 골프 리조트로 알려졌다가 한국 소노 계열이 맡으며 소노벨 하이퐁, 지금은 소노펠리체 CC 하이퐁이라는 이름을 씁니다. 위치는 하롱이 아니라 하이퐁 투이응우옌입니다."
      ],
      [
        "소노펠리체 공항에서 얼마나 걸리나요?",
        "공식 안내에 깟비 공항에서 15km, 차로 약 35분으로 나와 있습니다. 하노이에서는 약 100km로 고속도로 이용 시 1시간 40분 정도 걸립니다. 하롱베이 관광과 함께 묶기 좋습니다."
      ]
    ],
    "related": [
      "guide/vinpearl-golf-hai-phong-2026-price-check.html",
      "guide/multi-city-transfer-day-plan.html"
    ]
  },
  "tuan-chau-golf": {
    "checkedAt": "2026-11-14",
    "sources": [
      [
        "Tuan Chau Golf Resort 공식 사이트",
        "https://tuanchaugolfresort.vn/"
      ]
    ],
    "faqs": [
      [
        "뚜언쩌우 야간 골프가 되나요?",
        "됩니다. 모든 홀에 조명이 설치돼 있어 늦은 오후 티오프나 야간 라운드가 가능합니다. 하롱베이 일정 중 낮 관광을 하고 저녁에 치는 방식도 가능합니다."
      ],
      [
        "뚜언쩌우 코스 규모는 어떤가요?",
        "공식 사이트 기준 145ha가 넘는 부지에 18홀 파72, 7,338야드입니다. 퍼시픽 코스트 디자인이 하롱베이 바다 풍경을 살려 설계했고 국내외 대회를 열 수 있는 규모라고 소개합니다."
      ]
    ],
    "related": [
      "guide/vinpearl-golf-hai-phong-2026-price-check.html",
      "guide/multi-city-transfer-day-plan.html"
    ]
  },
  "flc-ha-long-golf": {
    "checkedAt": "2026-11-14",
    "sourceNote": "운영사 FLC 그룹의 프로젝트 안내를 기준으로 정리했습니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    "sources": [
      [
        "FLC 그룹 하롱 프로젝트 안내",
        "https://www.flc.vn/du-an/quan-the-du-lich-nghi-duong-sinh-thai-flc-ha-long-quang-ninh/"
      ]
    ],
    "faqs": [
      [
        "FLC 하롱 골프는 지금도 운영하나요?",
        "운영 중입니다. 2026년에도 FLC Ha Long 이름을 그대로 쓰고 있으며, 2026년 8월에는 세계 아마추어 골프 선수권(WAGC) 측과 협약식을 이곳에서 열었습니다. 이름이 바뀌었다는 공식 발표는 없습니다."
      ],
      [
        "FLC 하롱 코스 특징은 무엇인가요?",
        "하롱 시내 언덕에 있어 많은 홀에서 하롱베이 바다가 보입니다. 슈미트-컬리가 설계한 18홀로, 같은 단지에 FLC 그랜드 호텔 하롱과 빌라가 있어 숙박과 묶기 쉽습니다."
      ]
    ],
    "related": [
      "guide/vinpearl-golf-hai-phong-2026-price-check.html",
      "guide/multi-city-transfer-day-plan.html"
    ]
  },
  "chi-linh-golf": {
    "checkedAt": "2026-11-14",
    "sourceNote": "골프장 정보 사이트를 기준으로 코스 구성과 위치를 정리했습니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    "sources": [
      [
        "Chi Linh Star Golf 골프장 정보(where2golf)",
        "https://www.where2golf.com/vietnam/chi-linh-star-golf-country-club"
      ]
    ],
    "faqs": [
      [
        "찌린 스타 몇 홀인가요?",
        "힐(A)·밸리(B)·레이크(C) 9홀 세 코스, 모두 27홀로 운영됩니다. 2003년 11월에 18홀로 열고 2008년에 9홀을 더했습니다. 36홀로 적은 자료도 있지만 확인된 운영 홀 수는 27홀입니다."
      ],
      [
        "찌린 스타 하노이와 하롱 중 어디서 가기 좋나요?",
        "하노이에서 하롱으로 가는 길 중간의 찌린에 있어 하노이·하이퐁·하롱 어디서든 1~2시간대로 닿습니다. 하롱 이동 일정 중간에 들르는 라운드로 많이 씁니다."
      ]
    ],
    "related": [
      "guide/multi-course-consecutive-round-transfer-plan.html",
      "guide/multi-city-transfer-day-plan.html"
    ]
  },
  "hanoi-golf-club": {
    "checkedAt": "2026-11-14",
    "sources": [
      [
        "Hanoi Golf Club 공식 사이트",
        "https://hanoigolfclub.com/"
      ]
    ],
    "faqs": [
      [
        "하노이GC 공항에서 얼마나 가깝나요?",
        "공식 사이트에 노이바이 공항에서 약 15분, 하노이 시내에서 차로 약 40분으로 나와 있습니다. 하노이 도착일이나 출국일에 라운드를 넣기 좋은 위치입니다."
      ],
      [
        "하노이GC 어떤 점이 특별한가요?",
        "일본인이 건설하고 관리하는 골프장으로 소개되며, 108ha 산자락에 27홀을 갖춰 하노이에서 드문 27홀 코스입니다. 설계는 일본의 후지와라 스스무로 알려져 있습니다."
      ]
    ],
    "related": [
      "guide/multi-course-consecutive-round-transfer-plan.html",
      "guide/first-day-flight-tee-time-buffer.html"
    ]
  },
  "legend-hill-country-club": {
    "checkedAt": "2026-11-14",
    "sourceNote": "베트남 골프 매체의 소개를 기준으로 설계와 규모를 정리했습니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    "sources": [
      [
        "Vietnam Golf Magazine 레전드힐 소개",
        "https://vietnamgolfmagazine.net/en/brg-legend-hills-golf-resort-18-holes"
      ]
    ],
    "faqs": [
      [
        "BRG 레전드힐과 같은 곳인가요?",
        "같은 곳입니다. 2015년 BRG Legend Hill Golf Resort로 문을 열었고, 최근에는 Legend Hill Country Club 이름을 씁니다. 닌빈에 있는 레전드 밸리와는 다른 골프장입니다."
      ],
      [
        "레전드힐 코스 특징은 무엇인가요?",
        "니클라우스 디자인의 베트남 첫 작품으로, 한 홀에 그린을 두 개 둔 트윈 그린 방식을 처음 도입한 코스입니다. 속선 언덕 지대에 있어 노이바이 공항과 가깝습니다."
      ]
    ],
    "related": [
      "guide/multi-course-consecutive-round-transfer-plan.html",
      "guide/first-day-flight-tee-time-buffer.html"
    ]
  },
  "heron-lake-golf": {
    "checkedAt": "2026-11-14",
    "sourceNote": "골프장 정보 사이트를 기준으로 코스 구성과 위치를 정리했습니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    "sources": [
      [
        "Heron Lake 골프장 정보(where2golf)",
        "https://where2golf.com/vietnam/heron-lake-golf-course-resort"
      ]
    ],
    "faqs": [
      [
        "헤론레이크 담박 골프장과 같은 곳인가요?",
        "같은 곳입니다. 베트남어로는 담박(Đầm Vạc) 호수 이름을 따 Sân golf Đầm Vạc으로도 부릅니다. 호수와 작은 연못이 많은 평지형 18홀 파72 코스입니다."
      ],
      [
        "헤론레이크 하노이에서 당일로 다녀올 수 있나요?",
        "하노이 시내에서 약 45km, 노이바이 공항에서는 30km 안팎이라 당일 라운드가 충분히 가능합니다. 2025년 행정 통합 뒤 주소는 푸토성으로 바뀌었습니다."
      ]
    ],
    "related": [
      "guide/multi-course-consecutive-round-transfer-plan.html",
      "guide/first-day-flight-tee-time-buffer.html"
    ]
  },
  "hilltop-valley-golf": {
    "checkedAt": "2026-11-14",
    "sources": [
      [
        "Hilltop Valley Golf Club 공식 사이트",
        "https://hilltopvalleygolf.com/"
      ]
    ],
    "faqs": [
      [
        "힐탑밸리 코스 난도는 어떤가요?",
        "설계사 IMG가 매우 언덕이 많은 부지라고 설명할 만큼 고저차가 큰 산악 코스입니다. 공식 사이트도 베트남에서 가장 도전적이고 재미있는 코스로 소개합니다."
      ],
      [
        "힐탑밸리 몇 홀인가요?",
        "모두 27홀입니다. 첫 18홀은 2019년 9월에 문을 열었고, 세 번째 9홀은 2020년 10월 공사를 마치고 추가로 열었습니다. 운영사는 드래곤 골프 링크스와 같은 Geleximco 계열입니다."
      ]
    ],
    "related": [
      "guide/multi-course-consecutive-round-transfer-plan.html",
      "guide/multi-city-transfer-day-plan.html"
    ]
  },
  "phoenix-golf-resort": {
    "checkedAt": "2026-11-14",
    "sourceNote": "2026년 보도자료와 언론 기사를 기준으로 규모·소유·재단장 내용을 정리했습니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    "sources": [
      [
        "피닉스 CV 골프 리조트 2026 보도자료(IAGTO)",
        "https://iagto.com/press-releases/c53bd1fa-1f3d-4260-97b1-4af1868142a7"
      ],
      [
        "VnEconomy 피닉스 CV 재단장 기사",
        "https://vneconomy.vn/phoenix-cv-golf-resort-dau-an-tai-dinh-vi-trong-chien-luoc-phat-trien-he-sinh-thai-toan-dien-cua-cv-resort.htm"
      ],
      [
        "피닉스 공식 한국어 홈페이지 그린 코스 안내",
        "https://phoenixgolf.kr/course/green"
      ]
    ],
    "faqs": [
      [
        "피닉스 코스가 몇 개인가요?",
        "피닉스(그린), 드래곤(리본), 챔피언(루멘) 세 코스로 각 18홀, 모두 54홀입니다. 골프장 한국어 홈페이지에는 그린, 리본, 루멘으로 적혀 있습니다. 코스마다 설계자가 다르며 피닉스 코스는 로널드 프림이 설계했습니다."
      ],
      [
        "피닉스 최근에 바뀐 점이 있나요?",
        "지금 이름은 Phoenix CV Golf & Resort입니다. 새 클럽하우스를 열었고 코스 전체를 개보수했습니다. 2026년 2월 27일부터 3월 1일까지 Phoenix Reborn Golf Tournament 대회를 열었습니다."
      ]
    ],
    "related": [
      "guide/multi-course-consecutive-round-transfer-plan.html",
      "guide/multi-city-transfer-day-plan.html"
    ]
  },
  // 2026-11-20 새 상세 5곳. 홀 수·개장 시기는 아래 출처에 있는 것만, 공항 시간은 site-data.mjs driveNote(도로 경로 추정)를 따른다.
  "legend-valley-country-club": {
    checkedAt: "2026-11-22",
    sourceNote: "운영사 BRG 그룹의 개장 소식, 닌빈성 신문의 18홀 개장 기사, 골프 설계 매체 기사를 기준으로 코스 구성을 정리했습니다. 공항 이동시간은 공식 안내가 없어 지도 경로로 잰 추정치입니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    sources: [
      ["BRG 그룹 캐니언 코스 개장 소식 (2026-05-17)", "https://www.brggroup.vn/legend-valley-country-club-unveils-canyon-course-elevating-ninh-binhs-golf-landscape-d604"],
      ["닌빈성 신문(Báo Ninh Bình) 캐니언 코스 18홀 개장 대회 기사 (2026-10-10)", "https://baoninhbinh.org.vn/khai-mac-giai-golf-khai-truong-18-ho-san-canyon-course-phuong-nguyen-uy-261010150151132.html"],
      ["Golf Course Architecture 레전드 밸리 첫 코스 개장 기사", "https://www.golfcoursearchitecture.net/content/south-course-opens-at-legend-valley-in-vietnam"],
    ],
    faqs: [
      ["레전드 밸리와 레전드힐은 같은 골프장인가요?", "아닙니다. 둘 다 BRG 계열이지만 레전드힐은 하노이 북쪽 속선, 레전드 밸리는 하노이 남쪽 닌빈성(구 하남성) 낌방 지역에 있습니다. 이동 방향이 반대라 예약서와 차량 요청에 Legend Valley Country Club이라는 영문 이름을 꼭 적으세요."],
      ["레전드 밸리는 몇 홀인가요?", "BRG 그룹 발표에 따르면 2026년 5월 16일 캐니언 코스를 처음 열었고, 닌빈성 신문 기사대로 10월 10일 캐니언 코스 18홀을 모두 열어 먼저 운영하던 로즈 코스와 합쳐 36홀이 됐습니다. 두 코스 모두 니클라우스 디자인 설계입니다. 어느 코스로 배정되는지는 날짜마다 달라 예약 때 함께 확인합니다."],
    ],
    related: ["guide/multi-course-consecutive-round-transfer-plan.html", "guide/multi-city-transfer-day-plan.html"]
  },
  "stone-valley-golf-resort": {
    checkedAt: "2026-11-20",
    sourceNote: "골프 설계 매체 기사와 골프 여행 안내 사이트를 기준으로 코스 구성을 정리했습니다. 공항 이동시간은 공식 안내가 없어 지도 경로로 잰 추정치입니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    sources: [
      ["Golf Course Architecture 스톤 밸리 세 번째 9홀 개장 기사 (2022-08)", "https://www.golfcoursearchitecture.net/content/stone-valley-opens-third-nine-from-brian-curley"],
      ["Stone Valley 골프장 정보(Golfasian)", "https://www.golfasian.com/golf-courses/vietnam-golf-courses/hanoi/stone-valley-golf-resort/"],
    ],
    faqs: [
      ["스톤 밸리는 몇 홀인가요?", "2018년 브라이언 컬리 설계 18홀로 문을 열었고, 2022년 8월 같은 설계가의 9홀을 더해 27홀이 됐습니다. 36홀로 소개하는 자료도 있지만 개장이 확인된 것은 27홀이라, 예약 때 어느 두 코스를 도는지 함께 확인합니다."],
      ["스톤 밸리와 레전드 밸리를 한 번에 묶을 수 있나요?", "두 골프장 모두 닌빈성(구 하남성) 낌방 지역에 있어 차로 약 15~20분 거리입니다(지도 경로 추정). 하노이에서 하루씩 따로 다녀오거나, 근처에 묵으며 이틀 연속 라운드로 묶는 일정을 숙소·차량과 함께 상담합니다."],
    ],
    related: ["guide/multi-course-consecutive-round-transfer-plan.html", "guide/multi-city-transfer-day-plan.html"]
  },
  "trang-an-golf-resort": {
    checkedAt: "2026-11-20",
    sourceNote: "베트남 신문 인민일보(난단) 소개와 닌빈성 관광 안내를 기준으로 코스 구성과 위치를 정리했습니다. 공항 이동시간은 공식 안내가 없어 지도 경로로 잰 추정치입니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    sources: [
      ["난단(Nhân Dân) 짱안 골프 앤 리조트 소개 기사", "https://nhandan.vn/trang-an-golf-resort-tinh-hoa-hoi-tu-cua-golf-van-hoa-va-thien-nhien-ninh-binh-post932207.html"],
      ["닌빈성 관광 안내 짱안 골프장", "https://dulichninhbinh.com.vn/en/item/1838"],
    ],
    faqs: [
      ["짱안 골프장은 몇 홀인가요?", "18홀 코스가 두 개입니다. 챔피언 코스는 파72 정규 코스이고, 파인 코스는 18홀이 모두 파3인 파54 코스입니다. 일반 라운드는 챔피언 코스를 기준으로 견적을 받고, 파인 코스는 따로 요청하세요."],
      ["짱안 골프장은 짱안 보트 투어 하는 곳과 같은 곳인가요?", "이름은 같지만 골프장은 닌빈성 뇨꽌 지역 끼푸에 있고, 보트 투어로 알려진 짱안 경관지구와는 차로 약 30분 떨어져 있습니다(지도 경로 추정). 라운드와 짱안·땀꼭 관광을 묶으려면 차량 동선을 함께 상담하세요."],
    ],
    related: ["guide/multi-course-consecutive-round-transfer-plan.html", "guide/multi-city-transfer-day-plan.html"]
  },
  "amber-hills-golf-resort": {
    checkedAt: "2026-11-20",
    sourceNote: "베트남 골프 매체와 골프 여행 안내 사이트, 골프 설계 매체 기사를 기준으로 이름 변경과 코스 구성을 정리했습니다. 공항 이동시간은 공식 안내가 없어 지도 경로로 잰 추정치입니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    sources: [
      ["Vietnam Golf Magazine 앰버 힐스 이름 변경 기사 (2022-04)", "https://vietnamgolfmagazine.net/en/amber-hills-golf-resort-diem-den-cua-cac-golfer-dam-me-thu-thach"],
      ["Amber Hills 골프장 정보(Golfasian)", "https://www.golfasian.com/golf-courses/vietnam-golf-courses/hanoi/amber-hills-golf-resort/"],
      ["Golf Course Architecture 2단계 코스 설계 기사", "https://www.golfcoursearchitecture.net/content/PgrID/573/PageID/904/artmid/574/articleid/14311"],
    ],
    faqs: [
      ["앰버 힐스와 옌중 골프장은 같은 곳인가요?", "같은 곳입니다. 예전 이름은 옌중(Yen Dung) 골프장이고, 2022년 4월 앰버 힐스 골프 앤 리조트로 이름을 바꿨습니다. 예전 이름으로 안내를 받았다면 같은 골프장이니, 예약서에는 지금 이름인 Amber Hills를 적으세요."],
      ["앰버 힐스에 최경주 프로가 설계한 코스가 있나요?", "골프 설계 매체에 설계가 폴 알바네즈와 최경주 프로가 함께 2단계 새 코스를 설계한다는 기사가 있지만, 그 코스의 개장 소식은 아직 확인되지 않았습니다. 지금 예약은 운영 중인 18홀 기준으로 상담합니다."],
    ],
    related: ["guide/multi-course-consecutive-round-transfer-plan.html", "guide/first-day-flight-tee-time-buffer.html"]
  },
  "golden-sands-golf-resort": {
    checkedAt: "2026-11-20",
    sourceNote: "운영사 BRG 그룹 소식과 후에 지역 신문, 미국 골프 설계가 협회 소식지를 기준으로 개장 시기와 코스 구성을 정리했습니다. 공항 이동시간은 공식 안내가 없어 지도 경로로 잰 추정치입니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    sources: [
      ["BRG 그룹 골든 샌즈 골프 리조트 소식 (2025-06)", "https://www.brggroup.vn/golden-sands-golf-resort-master-plan-wins-gold-at-the-4th-national-urban-planning-awards-d543"],
      ["후에 지역 신문 개장 기사 (2024-09-29)", "https://news.huengaynay.vn/travel/opening-of-world-class-golf-course-in-hue-136673.html"],
      ["미국 골프 설계가 협회(ASGCA) 소식지: 노스 코스 개장 예정", "https://www.tudor-rose.co.uk/asgca/bydesign/2024/fall/6/index.html"],
    ],
    faqs: [
      ["골든 샌즈는 몇 홀인가요?", "BRG 그룹은 전체 36홀 골프장으로 소개하지만, 2024년 9월 28일 먼저 연 것은 니클라우스 디자인의 노스 코스 18홀입니다. 두 번째 코스의 개장 소식은 아직 확인되지 않아 18홀 기준으로 상담합니다."],
      ["골든 샌즈는 호이안의 골든 샌즈 리조트와 같은 곳인가요?", "아닙니다. 골든 샌즈 골프 리조트는 후에 시내에서 동쪽으로 약 20km 떨어진 바닷가 골프장이고, 이름이 비슷한 호이안의 호텔과는 다른 곳입니다. 숙소와 골프장 주소를 따로 적어 주시면 차량 동선을 맞춰 드립니다."],
    ],
    related: ["guide/laguna-lang-co-golf-airport-hue-route-plan.html", "guide/first-day-flight-tee-time-buffer.html"]
  },
  // 2026-11-21 새 상세 3곳. 홀 수·개장 시기는 아래 출처에 있는 것만, 공항 시간은 site-data.mjs driveNote(도로 경로 추정)를 따른다.
  "silk-path-dong-trieu-golf": {
    checkedAt: "2026-11-21",
    sourceNote: "꽝닌성 신문의 개장 기사와 골프 설계 매체 기사를 기준으로 개장 시기와 코스 구성을 정리했습니다. 공항 이동시간은 공식 안내가 없어 지도 경로로 잰 추정치입니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    sources: [
      ["꽝닌성 신문(Báo Quảng Ninh) 실크패스 골프장 개장 기사 (2025-01)", "https://english.baoquangninh.vn/silk-path-golf-course-inaugurated-in-dong-trieu-city-3339300.html"],
      ["Golf Course Architecture 팔도 디자인 코스 개장 기사 (2025-04)", "https://www.golfcoursearchitecture.net/content/new-faldo-design-course-opens-at-silk-path-club-in-vietnam"],
    ],
    faqs: [
      ["실크패스 동찌에우는 몇 홀인가요?", "2025년 1월 11일 문을 열 때 대회 기준의 챔피언십 18홀과, 처음 치는 분도 돌기 쉬운 9홀 코스를 함께 열어 모두 27홀입니다. 일반 라운드는 18홀 코스를 기준으로 견적을 받고, 9홀 코스는 따로 요청하세요."],
      ["하노이와 하롱 중 어디서 가는 게 편한가요?", "골프장은 하노이와 하롱 사이 꽝닌성 동찌에우에 있어, 하노이 시내에서 약 95km, 하이퐁 깟비 공항에서 약 65km입니다(지도 경로 추정). 하노이에서 하롱으로 넘어가는 날 중간에 라운드를 넣는 동선도 숙소·차량과 함께 상담합니다."],
    ],
    related: ["guide/multi-course-consecutive-round-transfer-plan.html", "guide/multi-city-transfer-day-plan.html"]
  },
  "stone-highland-golf-resort": {
    checkedAt: "2026-12-31",
    sourceNote: "골프장 공식 사이트의 소개와 C·D 코스 개장 소식, 박장성(지금 박닌성) 신문의 1단계 개장 기사, 골프 설계 매체 기사를 기준으로 코스 구성을 정리했습니다. 그날 여는 코스는 예약 때 확인합니다. 공항 이동시간은 공식 안내가 없어 지도 경로로 잰 추정치입니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    sources: [
      ["박닌성 신문 비엣옌(스톤 하이랜드) 골프장 1단계 개장 기사 (2023-10)", "https://en.baobacninhtv.vn/first-phase-of-viet-yen-golf-course-inaugurated.bbg"],
      ["Golf Course Architecture 스톤 하이랜드 브라이언 컬리 코스 개장 기사 (2023-12)", "https://www.golfcoursearchitecture.net/content/new-brian-curley-course-opens-at-stone-highland-in-vietnam"],
      ["스톤 하이랜드 공식 소식: C·D 코스 새 18홀 개장 (2026-08-12)", "https://truongangolfvietyen.vn/chinh-thuc-ra-mat-18-ho-moi-san-c-d-tai-stone-highland.html"],
      ["스톤 하이랜드 공식 소개(1단계 18홀, 2단계 18홀)", "https://truongangolfvietyen.vn/gioi-thieu"],
    ],
    faqs: [
      ["스톤 하이랜드와 스톤 밸리는 같은 골프장인가요?", "아닙니다. 같은 회사(쯔엉안 골프)가 만들고 둘 다 브라이언 컬리가 설계했지만, 스톤 하이랜드는 하노이 북동쪽 박닌성(구 박장성) 비엣옌, 스톤 밸리는 하노이 남쪽 닌빈성(구 하남성)에 있어 방향이 반대입니다. 예약서와 차량 요청에 Stone Highland라는 영문 이름을 꼭 적으세요."],
      ["스톤 하이랜드는 몇 홀인가요?", "모두 36홀입니다. 2023년 10월 1단계 18홀을 열었고, 2026년 8월 두 번째 18홀(C·D 코스)을 열었습니다. 그날 여는 코스는 예약 때 확인해 드립니다."],
    ],
    related: ["guide/multi-course-consecutive-round-transfer-plan.html", "guide/first-day-flight-tee-time-buffer.html"]
  },
  "van-lang-empire-golf-club": {
    checkedAt: "2026-11-21",
    sourceNote: "베트남 신문 인민일보(난단) 기사와 골프 설계 매체 기사, 골프 여행 안내 사이트를 기준으로 개장 단계와 코스 구성을 정리했습니다. 공항 이동시간은 공식 안내가 없어 지도 경로로 잰 추정치입니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    sources: [
      ["난단(Nhân Dân) 18홀 운영 준비 기사 (2025-04)", "https://nhandan.vn/chuan-bi-van-hanh-18-ho-san-golf-tt-van-lang-empire-post870980.html"],
      ["난단(Nhân Dân) 반랑 레거시 골프 대회 기사 (2026-06)", "https://nhandan.vn/ocop/an-tuong-giai-golf-thuong-nien-van-lang-legacy-golf-journey-2026-post966265.html"],
      ["Golf Course Architecture 반랑 엠파이어 개장 예정 기사", "https://www.golfcoursearchitecture.net/content/PgrID/573/PageID/3/artmid/574/articleid/16226"],
      ["Văn Lang Empire T&T 골프장 정보(Golfasian)", "https://www.golfasian.com/golf-courses/vietnam-golf-courses/hanoi/van-lang-empire-tt-golf-club/"],
    ],
    faqs: [
      ["반랑 엠파이어는 몇 홀인가요?", "2024년 10월 첫 9홀을 열었고, 2026년 6월 난단 기사 기준으로 18홀을 운영하고 있습니다. 전체는 36홀 계획이라 나머지 코스가 열렸는지는 예약 때 함께 확인합니다."],
      ["하노이에서 하루에 다녀올 수 있나요?", "하노이 시내에서 약 80km, 노이바이 공항에서 약 75km라 차로 1시간 반 안팎입니다(지도 경로 추정). 이른 티오프면 하노이에서 당일 왕복도 가능하고, 숙소·차량 동선은 날짜에 맞춰 함께 상담합니다."],
    ],
    related: ["guide/multi-course-consecutive-round-transfer-plan.html", "guide/multi-city-transfer-day-plan.html"]
  },
  // 2026-11-21 새 상세 4곳(2차). 홀 수·개장 시기는 아래 출처에 있는 것만, 공항 시간은 site-data.mjs driveNote를 따른다.
  "corn-hill-golf-resort": {
    checkedAt: "2026-11-21",
    sourceNote: "골프장 공식 사이트와 인민일보(난단)·띠엔퐁 신문의 2026년 박닌성 골프 대회 기사를 기준으로 코스 구성과 운영을 정리했습니다. 거리는 공식 안내, 시간은 지도 경로로 잰 추정치입니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    sources: [
      ["Corn Hill Golf & Resort 공식 사이트(36홀 계획·설계·거리)", "https://cornhillgolfclub.vn/"],
      ["난단(Nhân Dân) 제1회 박닌성 골프클럽 대항전 기사 (2026)", "https://nhandan.vn/ocop/giai-vo-dich-cac-cau-lac-bo-golf-tinh-bac-ninh-lan-thu-i-thanh-cong-tot-dep-post977992.html"],
      ["띠엔퐁(Tiền Phong) 박닌성 골프 대회 발표 기사 (2026-05)", "https://tienphong.vn/cong-bo-giai-vo-dich-cac-cau-lac-bo-golf-tinh-bac-ninh-lan-thu-nhat-post1843834.tpo"],
    ],
    faqs: [
      ["콘힐은 몇 홀인가요?", "전체 36홀(동쪽 18홀·서쪽 18홀)로 계획된 골프장이고, 지금은 먼저 연 동쪽 18홀을 운영합니다. 서쪽 코스가 열렸는지는 예약 때 함께 확인합니다."],
      ["앰버 힐스(옌중)와 가까운가요?", "둘 다 하노이 북동쪽 옛 박장성 지역이라 방향이 같습니다. 콘힐은 루크남 쪽으로 조금 더 동쪽에 있어, 두 곳을 이틀에 나눠 치는 일정도 숙소·차량과 함께 상담합니다."],
    ],
    related: ["guide/multi-course-consecutive-round-transfer-plan.html", "guide/first-day-flight-tee-time-buffer.html"]
  },
  "royal-golf-club-ninh-binh": {
    checkedAt: "2026-12-30",
    sourceNote: "골프장 공식 사이트의 코스 소개·점수표와 닌빈성 관광 안내, 2025년 대회 기사를 기준으로 정리했습니다. 홀 수는 공식 점수표와 소개 글을 따랐고, 그날 운영 코스는 예약 때 확인합니다. 공항 시간은 지도 경로로 잰 추정치입니다.",
    sources: [
      ["Royal Golf Club 공식 소개(킹 18홀·퀸 18홀, 모두 36홀)", "https://royalgolf.com.vn/gioi-thieu/"],
      ["닌빈성 관광 안내 로얄 골프클럽 소개", "https://dulichninhbinh.com.vn/en/item/1840"],
      ["The Investor 2025년 골프 대회 기사(로얄 골프클럽 개최)", "https://theinvestor.vn/140-players-compete-at-investors-golden-heart-golf-tournament-d17562.html"],
    ],
    faqs: [
      ["로얄 닌빈은 몇 홀인가요?", "골프장 공식 점수표 기준으로 킹 코스 18홀과 퀸 코스 18홀, 모두 36홀입니다. 퀸 코스는 2023년 4월에 문을 열었습니다. 견적을 받으실 때 원하시는 코스를 알려 주세요. 그날 치실 수 있는 코스는 예약 때 확인해 드립니다."],
      ["짱안·스톤 밸리와 같은 날 묶을 수 있나요?", "세 곳 모두 하노이 남쪽 방향이라, 닌빈에서 하루 묵으면서 이틀에 나눠 치는 일정이 편합니다. 하루 두 곳은 이동 시간이 길어 권하지 않습니다."],
    ],
    related: ["guide/multi-course-consecutive-round-transfer-plan.html", "guide/multi-city-transfer-day-plan.html"]
  },
  "flc-samson-golf-links": {
    checkedAt: "2026-11-21",
    sourceNote: "띠엔퐁 신문의 FLC 삼선 개장 10주년 기사(2025-07)와 골프 여행 안내 사이트를 기준으로 홀 수·설계·개장 시기를 정리했습니다. 공항·시내 시간은 공식 안내가 없어 지도 경로로 잰 추정치입니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    sources: [
      ["띠엔퐁(Tiền Phong) FLC 삼선 10주년 기사 (2025-07, 18홀)", "https://tienphong.vn/mot-thap-ky-flc-sam-son-dau-an-tien-phong-tren-ban-do-nghi-duong-thanh-hoa-post1759305.tpo"],
      ["FLC Samson Golf Links 정보(Golfasian, 니클라우스 디자인·2015년)", "https://golfasian.com/golf-courses/vietnam-golf-courses/hanoi/flc-samson-golf-links"],
    ],
    faqs: [
      ["하노이에서 당일로 다녀올 수 있나요?", "하노이 시내에서 약 175km, 차로 2시간 40분~3시간 20분이라 당일 왕복은 힘듭니다. 삼선 해변 리조트에서 하루 이상 묵는 일정을 권하고, 숙소·차량을 함께 상담합니다."],
      ["가까운 공항은 어디인가요?", "탄호아 토쑤언 공항(국내선)이 약 60km로 가장 가깝습니다. 호치민·다낭에서 국내선으로 오시면 하노이를 거치지 않아도 되고, 하노이 노이바이 공항에서는 약 200km입니다."],
    ],
    related: ["guide/multi-city-transfer-day-plan.html", "guide/multi-course-consecutive-round-transfer-plan.html"]
  },
  "royal-island-golf-villas": {
    checkedAt: "2026-11-21",
    sourceNote: "골프장 공식 사이트와 빈즈엉 세계무역센터(WTC) 안내, 여행 정보 사이트를 기준으로 위치와 코스 구성을 정리했습니다. 공항 시간은 공식 안내가 없어 지도 경로로 잰 추정치입니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    sources: [
      ["Royal Island Mekong Golf 공식 사이트(18홀 운영·54홀 계획)", "https://www.mekonggolf.com"],
      ["WTC 빈즈엉 로얄 아일랜드 골프 소개", "https://wtcbinhduong.vn/en/?p=4230"],
      ["mia.vn 로얄 아일랜드 골프 안내 (2026)", "https://mia.vn/cam-nang-du-lich/royal-island-golf-villas-21096"],
    ],
    faqs: [
      ["회원제 골프장인가요?", "회원·동반 손님 요금과 일반 손님 요금이 따로 안내돼 있어 비회원도 라운드할 수 있습니다. 날짜·시간에 따라 일반 손님 예약이 막히는 때가 있어, 원하시는 날짜를 알려 주시면 가능 여부를 먼저 확인해 드립니다."],
      ["메콩 골프와 같은 곳인가요?", "네. 공식 사이트 이름이 Royal Island Mekong Golf로, 메콩 골프로도 불립니다. 차량 기사님께는 떤우옌 박당 섬의 Royal Island Golf로 말씀해 주시면 됩니다."],
    ],
    related: ["hochiminh-golf-rental-car-guide.html", "guide/hochiminh-golf-heat-tee-time-plan.html"]
  },
  // 2026-11-21 중부 구역 4곳.
  "flc-quy-nhon-golf-links": {
    checkedAt: "2026-11-21",
    sourceNote: "띠엔퐁 신문의 FLC 꾸이년 10주년 기사(2026-07), 라오동 신문의 2025년 국가 골프선수권 기사, 개장 당시 기사를 기준으로 코스 구성을 정리했습니다. 공항 시간은 공식 안내가 없어 지도 경로로 잰 추정치입니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    sources: [
      ["띠엔퐁(Tiền Phong) FLC 꾸이년 10년 기사 (2026-07, 36홀)", "https://tienphong.vn/10-nam-flc-quy-nhon-tien-phong-kien-tao-dien-mao-moi-cho-du-lich-quy-nhon-post1863896.tpo"],
      ["라오동(Lao Động) 2025 국가 골프선수권 자라이 기사", "https://news.laodong.vn/the-thao/125-golfer-tranh-tai-giai-vo-dich-golf-quoc-gia-gia-lai-2025-1559586.ldo"],
      ["VietnamPlus FLC 꾸이년 골프장 개장 기사 (2016)", "https://en.vietnamplus.vn/flc-quy-nhon-golf-course-opens-for-play-post88435.vnp"],
      ["Planet Golf 슈미트-컬리 바닷가 코스 개장 기사 (2017)", "https://www.planetgolf.com/news/schmidt-curley-design-opens-new-seaside-course-in-vietnam"],
    ],
    faqs: [
      ["바다 코스와 산 코스는 어떻게 다른가요?", "바다 코스는 2016년 니클라우스 디자인이 해변을 따라 설계한 18홀이고, 산 코스는 2017년 슈미트-컬리가 뒤쪽 언덕에 설계한 18홀입니다. 하루 18홀이면 원하시는 코스를 먼저 말씀해 주시고, 이틀이면 두 코스를 나눠 치는 일정을 권합니다."],
      ["한국에서 어떻게 가나요?", "꾸이년 푸깟 공항이 가장 가깝고, 호치민·하노이에서 국내선으로 갈아타는 일정이 일반적입니다. 직항·전세기는 시기마다 달라 상담 때 날짜에 맞는 항공편과 공항 차량을 함께 확인해 드립니다."],
    ],
    related: ["guide/multi-city-transfer-day-plan.html", "guide/first-day-flight-tee-time-buffer.html"]
  },
  "flc-quang-tri-golf-links": {
    checkedAt: "2026-11-21",
    sourceNote: "TheLEADER(2026-09)와 디엔단도안응이엡(2026-04) 기사를 기준으로 코스 구성과 운영을 정리했습니다. 예전 이름 FLC 꽝빈 골프 링크스와 같은 곳입니다. 공항 시간은 공식 안내가 없어 지도 경로로 잰 추정치입니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    sources: [
      ["TheLEADER 동허이 해안도로·FLC 꽝찌 36홀 기사 (2026-09)", "https://theleader.vn/10-phut-tu-dong-hoi-cung-duong-ven-bien-cuc-dep-dan-toi-quan-the-nghi-duong-gan-2000ha-d47654.html"],
      ["디엔단도안응이엡 FLC 꽝찌 단지 현장 기사 (2026-04)", "https://diendandoanhnghiep.vn/chu-tich-flc-thi-sat-quan-the-hon-23-000-ty-tai-quang-tri-khach-san-5-sao-chay-nuoc-rut-truoc-them-nam-du-lich-quoc-gia-2027-10177379.html"],
    ],
    faqs: [
      ["FLC 꽝빈 골프장과 같은 곳인가요?", "네. 예전 꽝빈성의 FLC 꽝빈 골프 링크스가 2025년 성 통합 뒤 꽝찌성에 속하게 되어 FLC 꽝찌로도 부릅니다. 예약서와 차량 요청에는 두 이름을 함께 적어 드립니다."],
      ["36홀이 모두 열려 있나요?", "포레스트 듄스와 오션 듄스 두 코스로 36홀 단지라고 소개돼 있습니다. 날짜에 따라 운영 코스가 달라질 수 있어, 예약 전에 그날 열리는 코스를 확인해 드립니다."],
    ],
    related: ["guide/multi-city-transfer-day-plan.html", "guide/first-day-flight-tee-time-buffer.html"]
  },
  "muong-thanh-dien-lam-golf": {
    checkedAt: "2026-11-21",
    sourceNote: "VIR·바오다우뜨의 개장 5주년 대회 기사(2025-10)를 기준으로 개장 시기와 코스 규모를 정리했습니다. 공항 시간은 공식 안내가 없어 지도 경로로 잰 추정치입니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    sources: [
      ["VIR 므엉탄 골프클럽 개장 5주년 대회 기사 (2025-10)", "https://vir.com.vn/muong-thanh-golf-club-marks-five-years-with-flagship-golf-tournament-137744.html"],
      ["바오다우뜨(Báo Đầu tư) 므엉탄 골프 대회 2025 기사", "https://baodautu.vn/muong-thanh-golf-tournament-2025---hanh-trinh-chinh-phuc-dinh-cao-d399164.html"],
    ],
    faqs: [
      ["빈 공항에서 디엔럼까지 얼마나 걸리나요?", "빈 국제공항에서 약 60km, 차로 1시간~1시간 20분입니다(지도 경로 추정). 빈 시내 숙박이면 아침 일찍 출발하는 일정을 권합니다."],
      ["쑤언탄 골프장과 함께 칠 수 있나요?", "네. 두 곳 모두 므엉탄 그룹 골프장이고 빈 공항을 사이에 두고 북쪽(디엔럼)과 남쪽(쑤언탄)에 있어, 이틀에 나눠 치는 일정을 숙소·차량과 함께 상담합니다."],
    ],
    related: ["guide/multi-city-transfer-day-plan.html", "guide/first-day-flight-tee-time-buffer.html"]
  },
  "muong-thanh-xuan-thanh-golf": {
    checkedAt: "2026-11-21",
    sourceNote: "바오다우뜨의 개장 무렵 기사(2021)와 바오반호아의 2026년 하띤 기업인 골프 대회 기사를 기준으로 정리했습니다. 공항 시간은 공식 안내가 없어 지도 경로로 잰 추정치입니다. 요금·티타임과 당일 운영은 상담 때 그날 기준으로 확인해 드립니다.",
    sources: [
      ["바오다우뜨(Báo Đầu tư) 므엉탄 쑤언탄 골프장 기사 (2021)", "https://baodautu.vn/san-golf-muong-thanh-golf-club-xuan-thanh-tao-suc-hut-cho-du-lich-ha-tinh-d138815.html"],
      ["바오반호아(Báo Văn hóa) 하띤 기업인 골프 대회 기사 (2026-09)", "https://baovanhoa.vn/the-thao/giai-golf-ha-tinh-ket-noi-doanh-nghiep-quang-ba-diem-den-du-lich-269782.html"],
    ],
    faqs: [
      ["빈 공항에서 쑤언탄까지 얼마나 걸리나요?", "빈 국제공항에서 약 28km, 차로 35~50분입니다(지도 경로 추정). 람강 다리를 건너 하띤성 쪽 쑤언탄 해변 관광지 안에 있습니다."],
      ["골프장 근처에 묵을 곳이 있나요?", "쑤언탄 해변 관광지 안과 빈 시내에 숙소가 있습니다. 라운드 일정과 인원을 알려 주시면 숙소·차량을 함께 상담해 드립니다."],
    ],
    related: ["guide/multi-city-transfer-day-plan.html", "guide/first-day-flight-tee-time-buffer.html"]
  }
};
