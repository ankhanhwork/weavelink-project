// Homepage facts. Every item comes from the Step 1 fact table (accessed 18 Dec 2026); sources are in
// docs/build/homepage-storytelling/SOURCES.md. PENDING marks a fact Dony has not confirmed yet.
export const PENDING = "[CHỜ XÁC MINH]";

export const belief = {
  vision: "To become Vietnam's number one garment company in customer satisfaction, employee welfare, revenue and taxes paid for the national good.",
  mission: "To create and give the greatest benefit to customers, employees, shareholders and society.",
  promise: ["Right price", "On time", "Right quality"],
  values: ["Worthy", "Always growing"],
  direction: ["Modern production technology", "Highly skilled people", "Wider export markets", "Research and new products"],
  source: "https://dony.vn/tam-nhin-su-menh-gia-tri-cot-loi/",
  directionSource: "https://dony.vn/bang-khen-chong-dich-tu-tu-lenh-quan-khu-7/",
};

export const floors = [
  { id: "print", name: "Print & embroidery", facts: ["12 embroidery machines", "4 silk-screen tables", "3 heat-transfer printers"] },
  { id: "sew", name: "Sewing lines", facts: ["4 production lines", "100+ garment workers", "3 sewing and printing workshops"] },
  { id: "cut", name: "Design, cutting & QC", facts: ["40 design and QC staff", "Orders from 30 pieces"] },
] as const;
export const factorySource = "https://dongphuc.dony.vn/";

export type Brand = { name: string; work: string; source: string; note?: string };
export const partners: Brand[] = [
  { name: "California Fitness & Yoga", work: "Staff uniforms since 2019", source: "https://dony.vn/dony-hop-tac-phong-tap-california-fitness/" },
  { name: "GS Battery Vietnam", work: "Embroidered caps", source: "https://dony.vn/nhan-may-mon-cong-ty-ac-quy-gs-nhat-ban-o-quan-2/", note: "Evidence from 2021: still a partner? " + PENDING },
  { name: "Taxi Dầu Khí", work: "Driver uniforms", source: "https://dony.vn/cam-nhan-khach-hang-cong-ty-taxi-va-cong-ty-xay-dung/", note: "Evidence from 2021: still a partner? " + PENDING },
];
export const clients: Brand[] = [
  { name: "PNJ", work: "Logo-printed fabric masks", source: "https://dony.vn/may-khau-trang-vai-khang-khuan-in-logo-pnj/" },
  { name: "TANABATA", work: "Corporate gifts", source: "https://dony.vn/cam-nhan-cua-khach-hang-sau-su-dung-dich-vu-cua-dony/" },
  { name: "Karaoke iBox Q7", work: "Kitchen uniforms", source: "https://dony.vn/cam-nhan-cua-khach-hang-sau-su-dung-dich-vu-cua-dony/" },
  { name: "FIPERHOUSE", work: "Full staff uniform set", source: "https://dony.vn/cam-nhan-khach-hang-cong-ty-taxi-va-cong-ty-xay-dung/" },
  { name: "Đông Nam Co.", work: "Company uniforms", source: "https://dony.vn/cam-nhan-khach-hang-nhat-ban-va-cty-dong-nam/" },
  { name: "LION Championship 2022", work: "Event T-shirts", source: "https://garment.dony.vn/" },
  { name: "DaPa Hill, Đà Lạt", work: "Resort uniforms", source: "https://garment.dony.vn/" },
  { name: "The Island Lodge", work: "Hospitality uniforms", source: "https://garment.dony.vn/" },
  { name: "Truaire", work: "14,000 caps, Đồng Nai", source: "https://dony.vn/may-va-giao-14-000-non-truaire-tai-dong-nai/" },
];

// Who we sew for: one card per project, each photo taken from the Dony post that names the client
// (dony.vn / garment.dony.vn, used with Dony's permission). Names on the garment.dony.vn projects are read from the logo
// visible in Dony's own photo. Files live in public/images/dony/work/.
export type Work = { name: string; what: string; img: string; status: "Partner today" | "Past client"; source: string; pending?: boolean };
const g = "https://garment.dony.vn/";
export const work: Work[] = [
  { name: "California Fitness & Yoga", what: "Staff uniforms since 2019", img: "california", status: "Partner today", source: partners[0].source },
  { name: "La Petite Ecole HCMC", what: "Uniforms for a French international school", img: "la-petite-ecole", status: "Past client", source: g + "passing-an-extremely-rigorous-quality-inspection-to-produce-uniforms-for-a-french-international-school-system/" },
  { name: "PNJ", what: "Logo-printed fabric masks", img: "pnj", status: "Past client", source: clients[0].source },
  { name: "GS Battery Vietnam", what: "Embroidered caps, tech pack by Dony", img: "gs-battery", status: "Partner today", source: partners[1].source, pending: true },
  { name: "Vina Kyoei Steel", what: "Protective workwear jackets", img: "vina-kyoei", status: "Past client", source: g + "not-just-t-shirts-dony-delivers-top-quality-protective-workwear-as-always/" },
  { name: "Truaire", what: "14,000 caps for Đồng Nai", img: "truaire", status: "Past client", source: clients[8].source },
  { name: "Taxi Dầu Khí", what: "Driver uniforms · their letter to Dony", img: "taxi-dau-khi", status: "Partner today", source: partners[2].source, pending: true },
  { name: "GOINTOLIFE", what: "Embroidered hoodies for France", img: "gointolife", status: "Past client", source: g + "completing-the-hoodie-order-for-clients-in-france/" },
  { name: "LION Championship 2022", what: "Event T-shirts", img: "lion", status: "Past client", source: clients[5].source },
  { name: "FIPERHOUSE", what: "Full staff uniform set · their letter", img: "fiperhouse", status: "Past client", source: clients[3].source },
  { name: "Sportswear client, France", what: "Export sports tees", img: "sport-france", status: "Past client", source: g + "continuing-export-sportswear-t-shirts-to-client-in-france/" },
  { name: "Đông Nam Co.", what: "Company uniforms · their letter", img: "dong-nam", status: "Past client", source: clients[4].source },
];
/** Clients named by Dony with no project photo yet. */
export const alsoFor = [clients[1], clients[2], clients[6], clients[7]];

export const awards = [
  {
    title: "Certificate of Merit, Military Region 7 Command",
    by: "Major General Nguyễn Trường Thắng, Commander of Military Region 7",
    reason: "For outstanding support to people facing hardship during the COVID-19 pandemic.",
    year: "2 Nov 2021 (Decision 1062/QĐ-BTL)",
    image: "https://dony.vn/wp-content/uploads/2024/04/bang-khen-1.jpg",
    alt: "Framed Certificate of Merit from the Military Region 7 Commander to the director of Dony",
    width: 800, height: 586,
    source: "https://dony.vn/bang-khen-chong-dich-tu-tu-lenh-quan-khu-7/",
  },
  {
    title: "Certificate of Appreciation, U.S. Consulate General",
    by: "Presented by Ambassador Daniel Kritenbrink",
    reason: "For donating DONY MASK antibacterial fabric masks.",
    year: PENDING,
    image: "https://dony.vn/wp-content/uploads/2021/07/dony-nhan-bang-khan-tong-lanh-su-quan-my-1.jpg",
    alt: "Ambassador Daniel Kritenbrink presenting a certificate of appreciation to a Dony representative on stage",
    width: 700, height: 933,
    source: "https://dony.vn/tong-lanh-su-quan-hoa-ky-trao-tang-bang-khen-cho-dony/",
  },
];

export const rating = { score: "5.0", count: 6, source: "https://maps.app.goo.gl/2NzhLwSha6f2FrBo6" };
export type Review = { name: string; role?: string; quote: string; original?: string; where: string; when: string; source: string };
export const reviews: Review[] = [
  { name: "Dhiraj Malhotra", role: "Google Local Guide", quote: "Excellent factory, professional staff", where: "Google Maps", when: "Jul 2026", source: rating.source },
  { name: "Cong Tam Pham", quote: "Very professional", where: "Google Maps", when: "Jun 2026", source: rating.source },
  { name: "Lương Mạnh Tiến", role: "Director, FIPERHOUSE", quote: "Good quality, fair price, professional work and always delivered on the agreed date.", original: "Chất lượng… tốt, giá hợp lý, làm việc chuyên nghiệp và luôn giao hàng đúng hẹn đã báo.", where: "dony.vn", when: "9 Aug 2021", source: "https://dony.vn/cam-nhan-khach-hang-cong-ty-taxi-va-cong-ty-xay-dung/" },
  { name: "Trần Thị Huyền Châu", role: "Taxi Dầu Khí", quote: "We still use Dony's driver uniforms. Quality, good design and always on time are why we trust them.", original: "Hiện tại chúng tôi vẫn đang tin dùng sản phẩm đồng phục nhân viên lái xe của DONY… Chất lượng, mẫu mã đẹp và luôn đúng thời gian hẹn.", where: "dony.vn", when: "9 Aug 2021", source: "https://dony.vn/cam-nhan-khach-hang-cong-ty-taxi-va-cong-ty-xay-dung/" },
  { name: "Phùng Thị Cẩm Vân", role: "Marketing, GS Battery", quote: "They understand and patiently listen to customers, then improve the product and service for the next order.", original: "Hiểu rõ và chịu khó lắng nghe ý kiến khách hàng và cải thiện chất lượng hàng hóa và dịch vụ cho lần tiếp theo.", where: "dony.vn", when: "9 Aug 2021", source: "https://dony.vn/cam-nhan-khach-hang-nhat-ban-va-cty-dong-nam/" },
];

export const contact = {
  address: "F5/2B Liên Ấp 2-6, Vĩnh Lộc, Bình Chánh, Ho Chi Minh City",
  map: "https://maps.app.goo.gl/2NzhLwSha6f2FrBo6",
  mapQuery: "F5/2B Liên Ấp 2-6, Vĩnh Lộc, Bình Chánh, Hồ Chí Minh",
  phones: [
    { label: "Uniform hotline / Zalo", number: "0902977756", display: "0902 977 756" },
    { label: "Hotline / Zalo", number: "0901893234", display: "0901 893 234" },
    { label: "Export sales (WhatsApp)", number: "0985310123", display: "098 531 0123" },
  ],
  emails: ["dongphuc@dony.vn", "info@dony.vn"],
  sites: ["dony.vn", "dongphuc.dony.vn", "garment.dony.vn"],
  hours: "Mon–Sat 8:00–18:00 " + PENDING,
  source: "https://dony.vn/lien-he/",
};
