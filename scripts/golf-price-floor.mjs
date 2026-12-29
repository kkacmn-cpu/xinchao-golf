// 골프장 1인 하한 '○○만 원~' 값을 만든다(2026-11-26).
// next = 12-01 0시(베트남, UTC+7)부터 보이는 12월 값(build.mjs가 날짜로 고르고, 그 전 빌드는 페이지 안 스크립트가 0시에 바꿈).
// 실행: node scripts/golf-price-floor.mjs [요금표 JSON] [자료 폴더]  → src/golf-price-floor.json
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const tableFile = process.argv[2] || "C:/Users/PC/Documents/사업부/신짜오/견적영업/골프가격_JSON/견적기_골프_2026-11판_본체.json";
const resDir = process.argv[3] || "C:/Users/PC/code/xinchao-reservation";
const table = JSON.parse(fs.readFileSync(tableFile, "utf8"));
const pub = JSON.parse(fs.readFileSync(path.join(resDir, "publicQuoteCatalog.json"), "utf8"));
const VND_PER_USD = 26960, KRW_PER_USD = 1450;
const NEXT = { validMonth: "2026-12", from: "2026-12-01T00:00:00+07:00", label: "12월 예상", addVnd: 300000 };
const EXCLUDE = /(nội địa|noi dia|거주증|\blady\b|레이디|\bsenior\b|시니어|\bjunior\b|어린이|\bchild\b|\bmember\b|회원|hội viên|hoi vien)/i;
// 사이트 골프장 slug → 요금표 id (호치민 쪽 12곳)
const MAP = {
  "thu-duc-country-club": "hochiminh-vietnam-golf-and-country-club",
  "tan-son-nhat-golf-course": "hochiminh-tan-son-nhat-golf-course",
  "twin-doves-golf-club": "hochiminh-twin-doves-golf-club",
  "leman-golf-club": "hochiminh-vinpearl-golf-leman",
  "taekwang-jeongsan-country-club": "hochiminh-emerald-country-club-taekwang-jeongsan-country-club",
  "long-thanh-golf-club": "hochiminh-long-thanh-golf-club",
  "song-be-golf-resort": "hochiminh-song-be-golf-resort",
  "dong-nai-golf-resort": "hochiminh-dong-nai-golf-resort",
  "harmony-golf-park": "hochiminh-harmonie-golf-park",
  "west-lakes-golf-villas": "longan-west-lakes-golf-and-villa",
  "royal-long-an-golf": "longan-royal-long-an-golf-and-country-club",
  "royal-island-golf-villas": "binhduong-royal-island-golf-and-villas",
};
const feeUsd = Number(pub.prices.extras.golfBookingFee.amountUsd);
const floorItem = (slug, id, vnd) => {
  const usd = vnd / VND_PER_USD + feeUsd;
  return { slug, catalogId: id, greenFeeVnd: vnd, bookingFeeUsd: feeUsd, man: Math.floor((usd * KRW_PER_USD) / 10000), usd: Math.floor(usd) };
};
const base = Object.entries(MAP).map(([slug, id]) => {
  const c = table.courses.find((x) => x.id === id);
  if (!c) throw new Error(`요금표에 없음: ${id}`);
  const vnds = c.rules
    .filter((r) => ["ACTIVE_AUTO", "ACTIVE_CONDITIONAL"].includes(r.ruleStatus) && !EXCLUDE.test(`${r.krCondition || ""} ${(r.audienceTags || []).join(" ")}`))
    .flatMap((r) => Object.entries(r.priceByIsoWeekday || {}).filter(([d, v]) => Number(d) <= 5 && v > 0).map(([, v]) => v));
  return vnds.length ? { slug, id, vnd: Math.min(...vnds) } : null;
}).filter(Boolean);
const out = {
  validMonth: table._meta.validMonth,
  rate: { vndPerUsd: VND_PER_USD, krwPerUsd: KRW_PER_USD },
  items: base.map((b) => floorItem(b.slug, b.id, b.vnd)),
  next: { validMonth: NEXT.validMonth, from: NEXT.from, label: NEXT.label, items: base.map((b) => floorItem(b.slug, b.id, b.vnd + NEXT.addVnd)) },
};
fs.writeFileSync(path.join(root, "src/golf-price-floor.json"), JSON.stringify(out, null, 2) + "\n");
console.log(out.items.map((i, n) => `${i.slug} ${i.greenFeeVnd} ${i.man}만 원~ ($${i.usd}) → 12월 ${out.next.items[n].greenFeeVnd} ${out.next.items[n].man}만 원~ ($${out.next.items[n].usd})`).join("\n"));
