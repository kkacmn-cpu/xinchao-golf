// 영어 골프장 5쪽(12-24 총괄 ADS24-1224 7번). 사실은 한국어 골프장 쪽과 같은 것만 쓴다(site-data·course-info·google-ratings·course-guides·12-21 탄손넛 표). 금액 없음.
// 홀 수·공항 시간·거리·평점은 한국어 자료에서 그대로 읽어 온다: 한국어 쪽을 고치면 영어 쪽도 같이 바뀐다.
import { readFileSync } from "node:fs";
import { courses, site } from "../site-data.mjs";
import { enPage } from "./template.mjs";

const ratings = JSON.parse(readFileSync(new URL("../google-ratings.json", import.meta.url), "utf8"));
const IMG = "/assets/images/";

const pages = {
  "tan-son-nhat-golf-course": {
    name: "Tan Son Nhat Golf Course", place: "Next to Tan Son Nhat airport, Ho Chi Minh City", airport: "Tan Son Nhat airport (SGN)",
    lead: "Four nine-hole loops beside the city airport, with floodlights for evening golf.",
    hero: { file: "courses/golf-tan-son-nhat-golf-course-2.webp", w: 1024, h: 682, alt: "Tan Son Nhat Golf Course with a plane passing over the fairways" },
    photos: [["courses/golf-tan-son-nhat-golf-course-1.webp", "Lake and green at Tan Son Nhat Golf Course at sunset"], ["courses/golf-tan-son-nhat-golf-course-3.webp", "Tan Son Nhat Golf Course under floodlights"], ["course-tan-son-nhat.webp", "Clubhouse at Tan Son Nhat Golf Course"]],
    third: ["Par", "36 on each nine"], line: "36 holes, Ho Chi Minh City",
    main: {
      title: "Round times on each nine",
      table: { caption: "Times are the maximum set by course rules. Lengths come from the official course guide.", head: ["Nine", "Max time", "Par and length"], rows: [["A", "2h\u00a015m", "Par 36, 3,678 yards, large lake"], ["B", "2h\u00a015m", "Par 36, 3,618 yards, trees and lakes"], ["C", "2h\u00a015m", "Par 36, 3,749 yards, the longest nine"], ["D", "2h\u00a015m", "Par 36, 3,619 yards, closest to nature"], ["18 holes", "4h\u00a030m", "Two nines, assigned when you book"]] },
      note: "First tee time 05:30. Last tee time 17:15, for 18 holes at night.",
      sources: [["Official course guide and rules", "https://tansonnhatgolf.vn/san-golf"], ["Official FAQ", "https://tansonnhatgolf.vn/lien-he"]], checked: "21 December 2026",
    },
    info: [["Opened", "2015"], ["Designer", "Nelson & Haworth Golf Course Architects"], ["Carts", "Caddie and shared electric cart are part of the course fee. Carts stay on the cart paths."], ["Facilities", "Driving range, night golf, restaurant, pro shop"], ["Getting there", "Easy to reach from the airport and District 1"]],
    qa: [["Does an 18-hole booking cover all four nines?", "No. The course has four nines, A to D, for 36 holes in total. An 18-hole round uses two of them. Ask which two you have when you check the tee time."], ["Can I play at night on the day I fly?", "The course has floodlights, but night tee times are not guaranteed every day. Check your flight time, the last tee time and how many holes you can finish before you plan it."]],
  },
  "the-bluffs-grand-ho-tram": {
    name: "The Bluffs Grand Ho Tram", place: "Ho Tram, Ba Ria–Vung Tau", airport: "Tan Son Nhat airport (SGN)",
    lead: "A Greg Norman links-style course laid over the coastal dunes of Ho Tram.",
    hero: { file: "courses/golf-the-bluffs-grand-ho-tram-1.webp", w: 1200, h: 800, alt: "Green at The Bluffs Grand Ho Tram with the sea behind the dunes" },
    photos: [["courses/golf-the-bluffs-grand-ho-tram-2.webp", "Raised green and bunkers at The Bluffs"], ["courses/golf-the-bluffs-grand-ho-tram-3.webp", "Tee shot towards the dunes at The Bluffs"], ["course-the-bluffs.webp", "Clubhouse at The Bluffs Grand Ho Tram"]],
    third: ["Designer", "Greg Norman"], line: "18 holes, Ho Tram coast",
    main: { title: "Course facts", dl: [["Holes", "18"], ["Designer", "Greg Norman"], ["Style", "Links-style, on coastal sand dunes"], ["Facilities", "Driving range, restaurant, lockers and showers, pro shop, places to stay"]], sources: [["The Bluffs Grand Ho Tram", "https://thebluffshotram.com/"], ["Greg Norman Golf Course Design", "https://gngcd.com/courses/the-bluffs/"]], checked: "23 November 2026" },
    qa: [["Is it better to stay in Ho Tram?", "The drive from Ho Chi Minh City is long, so this course fits well with a night in Ho Tram."], ["Can golf and a room go in one quote?", "Tell us your golf date and number of holes, and your hotel, room and nights. Ask for golf, room, meals and car separately if you want to compare it with golf only."], ["Will I see the sea on every hole?", "We do not promise that. Wind, turf and views change by day and by hole."]],
  },
  "hoiana-shores-golf-club": {
    name: "Hoiana Shores Golf Club", place: "On the coast south of Hoi An", airport: "Da Nang airport (DAD)",
    lead: "A Robert Trent Jones II course on the dunes south of Hoi An.",
    hero: { file: "courses/golf-hoiana-shores-golf-club.webp", w: 1200, h: 800, alt: "Sunrise over the seaside holes at Hoiana Shores Golf Club" },
    photos: [["courses/golf-hoiana-shores-golf-club-1.webp", "Green among sand dunes at Hoiana Shores"], ["courses/golf-hoiana-shores-golf-club-2.webp", "Hoiana Shores from above"], ["courses/golf-hoiana-shores-golf-club-3.webp", "Flag on a green at Hoiana Shores"]],
    third: ["Par and length", "71, 7,004 yards"], line: "18 holes, near Hoi An",
    main: { title: "Course facts", dl: [["Opened", "2020"], ["Designer", "Robert Trent Jones II"], ["Par and length", "Par 71, 7,004 yards"], ["Location", "Inside the Hoiana resort complex"], ["Facilities", "Restaurant, pro shop, places to stay"]], sources: [["Robert Trent Jones II", "https://www.rtj2.com/portfolio/hoiana-shores-golf-club"], ["Hoiana", "https://www.hoiana.com/golf"]], checked: "23 November 2026" },
    qa: [["How many players can one booking hold?", "The course limits how many players can go in one online request. Larger groups need to ask separately. Send us the number of groups and the gap you want between tee times."], ["Is it close to Da Nang city?", "The course says 45 minutes by car from Da Nang airport. If you stay in the city, allow for the drive both ways, or compare a night in Hoi An or at the Hoiana resort."]],
  },
  "kn-golf-links-cam-ranh": {
    name: "KN Golf Links Cam Ranh", place: "Long Beach, Cam Ranh, Khanh Hoa", airport: "Cam Ranh airport (CXR)",
    lead: "Greg Norman’s 27 holes on the Cam Ranh coast, a short drive from the airport.",
    hero: { file: "courses/golf-kn-golf-links-cam-ranh.webp", w: 1200, h: 800, alt: "Island green at KN Golf Links Cam Ranh" },
    photos: [["courses/golf-kn-golf-links-cam-ranh-1.webp", "Fairways at KN Golf Links from above"], ["courses/golf-kn-golf-links-cam-ranh-2.webp", "Bunkers at KN Golf Links with the sea beyond"], ["courses/golf-kn-golf-links-cam-ranh-3.webp", "Sand and fairway at KN Golf Links"]],
    third: ["Designer", "Greg Norman"], line: "27 holes, near Nha Trang",
    main: { title: "Course facts", dl: [["Layout", "Links course, 18 holes, and Oasis course, 9 holes"], ["Length", "7,152 yards on the Links"], ["Designer", "Greg Norman"], ["Facilities", "Driving range"], ["Location", "On the coast next to Cam Ranh airport"]], sources: [["KN Golf Links", "https://kngolflinks.com"], ["KN Golf Links courses", "https://kngolflinks.com/golf-courses"]], checked: "23 November 2026" },
    qa: [["How are the 27 holes split?", "There are 18 holes on the Links and 9 on the Oasis. Decide whether you want 18 or 27 holes, so the quotes you compare are for the same round."], ["Can I play on the day I land?", "The drive is short, but add time for immigration and for your golf bags. Flights can run late, so keep a later tee time or the next day as a second choice."]],
  },
  "brg-kings-island": {
    name: "BRG Kings Island Golf Resort", place: "Dong Mo lake, Son Tay, Hanoi", airport: "Noi Bai airport (HAN)",
    lead: "Three courses around Dong Mo lake, with a boat ride to the holes across the water.",
    hero: { file: "courses/golf-brg-kings-island-hq1.webp", w: 1600, h: 1066, alt: "Greens and bunkers by the water at BRG Kings Island, seen from above" },
    photos: [["courses/golf-brg-kings-island-1.webp", "Lake and Kings Island sign at BRG Kings Island"], ["courses/golf-brg-kings-island-2.webp", "Green ringed by trees at BRG Kings Island"], ["courses/golf-brg-kings-island-3.webp", "Fairway at BRG Kings Island"]],
    third: ["Courses", "Lakeside, Mountain View, Kings"], line: "55 holes, Son Tay, Hanoi",
    main: { title: "Course facts", dl: [["Courses", "Lakeside, Mountain View and Kings"], ["Opened", "1993 (Lakeside)"], ["Designer", "Jack Nicklaus II (Kings)"], ["Getting to the holes", "By boat for the courses across the lake"]], sources: [["BRG Group, 30 years of Kings Island", "https://www.brggroup.vn/vi/to-hop-san-gon-kings-island-golf-resort-chao-don-tuoi-30-voi-su-kien-30th-anniversary-championship-d449"], ["BRG Group, Kings Course", "https://www.brggroup.vn/vi/tap-doan-brg-mo-rong-san-gon-brg-kings-island-len-54-ho-voi-san-kings-course-mang-dau-an-thiet-ke-dinh-cao-cua-jack-nicklaus-ii-d74"]], checked: "23 November 2026" },
    qa: [["Which of the three courses should I pick?", "Some courses are across the lake and need a boat, so the time from check-in to your first tee depends on the course you get. Tell us which one you want, and check which one is assigned."], ["How early should I book?", "The course sets how far ahead you can book and how many can play in one group. The more groups you have, the harder it is to get tee times close together, so settle the date, number of players and a second-choice time first."]],
  },
};
export const enGolfSlugs = Object.keys(pages);
export const enGolfPath = (slug) => `/en/golf/${slug}.html`;

const minutes = (value) => value.replace(/(\d)시간/g, "$1 h").replace(/(\d+)분/g, "$1 min").replace(/~/g, " to ");
const km = (value = "") => value.replace(/^약\s*/, "about ").replace(/~/g, " to ").replace("km", " km");
const holesOf = (course) => course.holes.match(/\d+/)[0];
const enDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const booking = {
  title: "How booking works", ordered: true,
  items: ["Send your dates, number of players and the tee time you want.", "We ask the course about tee times and send one quote for golf, stay and car. The quote is free.", "Give us the name of the lead guest. We send payment details, and book with the course once your payment arrives.", "When the booking is confirmed, we send your voucher. After you land, you can talk to your driver in a group chat."],
};
// 앞의 두 줄(그린피·수수료)과 결제 줄은 한국어 결제 칸 src/pricing-guide.mjs 7~11행과 같은 뜻이다.
const quote = {
  title: "What the quote shows",
  items: ["Green fees change by course, day and tee time, so we quote for your date.", "There is a booking service fee. It has its own line.", "For courses we collect payment for, you pay the green fee in advance through us. At the others, you pay the green fee at the course.", "Anything you pay on site is listed in the quote.", "Tips go straight to your caddie and are not in the total. The quote gives a rough guide.", "Once confirmed, your amount does not change with the exchange rate."],
};
const cancel = {
  title: "Changes and cancellation",
  table: { caption: "Days before the day you play, check in or use the car.", head: ["When you cancel", "Refund"], rows: [["31 days or more", "Full refund"], ["21 to 30 days", "10% deducted"], ["11 to 20 days", "30% deducted"], ["6 to 10 days", "50% deducted"], ["5 days or less, including the day itself", "No refund"]] },
};
const before = {
  title: "Before you play",
  qa: [["Two or three players", "A full group is four. The course may add other players to your group, and decides who on the day. If you want to play as two only, say so in your first message."], ["What to wear", "A shirt with a collar is a safe choice. Rules on shorts, belts and spikes differ by course, so we check them with you once the booking is set."], ["Rain", "Rain does not cancel a round by itself. The course decides. If play stops, note the time and how many holes you finished."], ["Tee time changes", "The course may move a tee time. If it does, we tell you right away."]],
};

export function enGolfPage(slug, tracker) {
  const p = pages[slug];
  const course = courses.find((item) => item.slug === slug);
  const rating = ratings.items.find((item) => item.slug === slug);
  const drive = minutes(course.drive);
  const holes = holesOf(course);
  const stayText = course.area === "hcm" ? "We can add a pool villa or apartment in Ho Chi Minh City, a car for the airport and the course, and rental clubs (men’s sets, four available, balls and tees included)." : "We can add a place to stay and a car for the airport and the course.";
  const airportQa = [`How long is the drive from ${p.airport.replace(/ \(.*/, "")}?`, `About ${drive} by car in normal traffic (${km(course.driveKm)}). Rush hour, weekends and rain can add time. If you play on the day you land, allow for immigration and baggage too.`];
  return enPage({
    siteUrl: site.siteUrl, path: enGolfPath(slug), koPath: `/golf/${slug}.html`, logo: `${IMG}xinchao-golf-logo-192.webp`, accent: "#0f5138", tracker,
    title: `${p.name}: Booking, Airport Time and Course Facts`,
    description: `${p.name}, ${holes} holes. ${p.place}. About ${drive} by car from ${p.airport}. Course facts, how booking works and the cancellation rules.`,
    h1: p.name, where: p.place, lead: p.lead,
    hero: { ...p.hero, src: IMG + p.hero.file },
    facts: [["Holes", holes], [`From ${p.airport}`, `About ${drive} by car`], p.third, ["Google rating", `${rating.rating.toFixed(1)} (${rating.reviews.toLocaleString("en-US")} reviews)`]],
    factsNote: `Drive time is for normal traffic. Google rating checked on ${enDate(ratings.checkedAt)}.`,
    rows: [
      p.info ? [p.main, { title: "Course facts", dl: p.info }] : [p.main, { title: "Good to know", qa: [...p.qa, airportQa] }],
      [{ title: "Photos", photos: p.photos.map(([file, alt]) => ({ src: IMG + file, alt })) }],
      ...(p.info ? [[{ title: "Good to know", qa: [...p.qa, airportQa] }, before], [booking, quote], [cancel]] : [[booking, quote], [before, cancel]]),
    ],
    ask: { title: `Ask about ${p.name}`, text: `Tell us your dates, number of players and the tee time you want. ${stayText}` },
    others: { title: "Other courses in Vietnam", items: enGolfSlugs.filter((s) => s !== slug).map((s) => ({ href: enGolfPath(s), img: IMG + pages[s].hero.file, name: pages[s].name, line: pages[s].line })) },
    schema: { "@context": "https://schema.org", "@type": "GolfCourse", name: p.name, description: p.lead, url: site.siteUrl + enGolfPath(slug), image: site.siteUrl + IMG + p.hero.file, address: { "@type": "PostalAddress", addressCountry: "VN" } },
  });
}
