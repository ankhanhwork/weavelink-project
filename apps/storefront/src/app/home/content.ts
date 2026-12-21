import type { Lang } from "@weavelink/auth/language";

// Homepage and contact-page facts and wording, in English and Vietnamese. Sources are in
// docs/build/homepage-storytelling/SOURCES.md. The Vietnamese belief texts are Dony's own words from dony.vn.
export type { Lang };

export type Scene = { tag: string; text: string; keys: string[]; values?: string };
export type Floor = { id: string; name: string; facts: string[] };
export type Work = { name: string; what: string; img: string; partner: boolean };
export type Award = { title: string; by: string; when?: string; reason: string; image: string; alt: string; width: number; height: number };
// stars: only where the source shows them. Google Maps lists Dony at 5.0 from 6 reviews, so each of those reviews is
// 5 stars (one 4-star review would make 4.8). The dony.vn testimonials carry no stars, so they show none.
export type Review = { name: string; role?: string; quote: string; original?: string; originalLang?: Lang; where: string; when: string; stars?: number };

export const factorySource = "https://dongphuc.dony.vn/";
export const rating = { score: "5.0", count: 6 };

const en = {
  belief: [
    { tag: "Mission", text: "To create and give the greatest benefit to customers, employees, shareholders and society.", keys: ["greatest benefit", "customers", "employees", "society"] },
    { tag: "Our promise", text: "Right\u00a0price. On\u00a0time. Right\u00a0quality.", keys: ["price", "time", "quality"] },
    { tag: "Vision", text: "To become Vietnam's number one garment company in customer satisfaction, employee welfare, revenue and taxes paid for the national good.", keys: ["number one", "customer satisfaction", "employee welfare"], values: "Core values: |Worthy · Always growing" },
    { tag: "Where we are heading", text: "Modern production technology, highly skilled people, wider export markets, research and new products.", keys: ["Modern production technology", "highly skilled people", "wider export markets", "research and new products"] },
  ] as Scene[],
  floors: [
    { id: "print", name: "Print & embroidery", facts: ["12 embroidery machines", "4 silk-screen tables", "3 heat-transfer printers"] },
    { id: "sew", name: "Sewing lines", facts: ["4 production lines", "100+ garment workers", "3 sewing and printing workshops"] },
    { id: "cut", name: "Design, cutting & QC", facts: ["40 design and QC staff", "Orders from 30 pieces"] },
  ] as Floor[],
  work: [
    { name: "California Fitness & Yoga", what: "Staff uniforms since 2019", img: "california", partner: true },
    { name: "La Petite Ecole HCMC", what: "Uniforms for a French international school", img: "la-petite-ecole", partner: false },
    { name: "PNJ", what: "Logo-printed fabric masks", img: "pnj", partner: false },
    { name: "GS Battery Vietnam", what: "Embroidered caps, tech pack by Dony", img: "gs-battery", partner: true },
    { name: "Vina Kyoei Steel", what: "Protective workwear jackets", img: "vina-kyoei", partner: false },
    { name: "Truaire", what: "14,000 caps for Đồng Nai", img: "truaire", partner: false },
    { name: "Taxi Dầu Khí", what: "Driver uniforms · their letter to Dony", img: "taxi-dau-khi", partner: true },
    { name: "GOINTOLIFE", what: "Embroidered hoodies for France", img: "gointolife", partner: false },
    { name: "LION Championship 2022", what: "Event T-shirts", img: "lion", partner: false },
    { name: "FIPERHOUSE", what: "Full staff uniform set · their letter", img: "fiperhouse", partner: false },
    { name: "Sportswear client, France", what: "Export sports tees", img: "sport-france", partner: false },
    { name: "Đông Nam Co.", what: "Company uniforms · their letter", img: "dong-nam", partner: false },
  ] as Work[],
  awards: [
    { title: "Certificate of Merit, Military Region 7 Command", by: "Major General Nguyễn Trường Thắng, Commander of Military Region 7", when: "2 Nov 2021 (Decision 1062/QĐ-BTL)", reason: "For outstanding support to people facing hardship during the COVID-19 pandemic.", image: "https://dony.vn/wp-content/uploads/2024/04/bang-khen-1.jpg", alt: "Framed Certificate of Merit from the Military Region 7 Commander to the director of Dony", width: 800, height: 586 },
    { title: "Certificate of Appreciation, U.S. Consulate General", by: "Presented by Ambassador Daniel Kritenbrink", reason: "For donating DONY MASK antibacterial fabric masks.", image: "https://dony.vn/wp-content/uploads/2021/07/dony-nhan-bang-khan-tong-lanh-su-quan-my-1.jpg", alt: "Ambassador Daniel Kritenbrink presenting a certificate of appreciation to a Dony representative on stage", width: 700, height: 933 },
  ] as Award[],
  reviews: [
    { name: "Dhiraj Malhotra", role: "Google Local Guide", quote: "Excellent factory, professional staff", where: "Google Maps", when: "Jul 2026", stars: 5 },
    { name: "Cong Tam Pham", quote: "Very professional", where: "Google Maps", when: "Jun 2026", stars: 5 },
    { name: "Lương Mạnh Tiến", role: "Director, FIPERHOUSE", quote: "Good quality, fair price, professional work and always delivered on the agreed date.", original: "Chất lượng… tốt, giá hợp lý, làm việc chuyên nghiệp và luôn giao hàng đúng hẹn đã báo.", originalLang: "vi", where: "dony.vn", when: "9 Aug 2021" },
    { name: "Trần Thị Huyền Châu", role: "Taxi Dầu Khí", quote: "We still use Dony's driver uniforms. Quality, good design and always on time are why we trust them.", original: "Hiện tại chúng tôi vẫn đang tin dùng sản phẩm đồng phục nhân viên lái xe của DONY… Chất lượng, mẫu mã đẹp và luôn đúng thời gian hẹn.", originalLang: "vi", where: "dony.vn", when: "9 Aug 2021" },
    { name: "Phùng Thị Cẩm Vân", role: "Marketing, GS Battery", quote: "They understand and patiently listen to customers, then improve the product and service for the next order.", original: "Hiểu rõ và chịu khó lắng nghe ý kiến khách hàng và cải thiện chất lượng hàng hóa và dịch vụ cho lần tiếp theo.", originalLang: "vi", where: "dony.vn", when: "9 Aug 2021" },
  ] as Review[],
};

const vi: typeof en = {
  belief: [
    { tag: "Sứ mệnh", text: "Tạo ra và trao đi lợi ích tối đa cho khách hàng, nhân viên, cổ đông và xã hội.", keys: ["lợi ích tối đa", "khách hàng", "nhân viên", "xã hội"] },
    { tag: "Cam kết", text: "Đúng\u00a0giá. Đúng\u00a0hẹn. Đúng\u00a0chất\u00a0lượng.", keys: ["giá", "hẹn", "chất\u00a0lượng"] },
    { tag: "Tầm nhìn", text: "Trở thành công ty số 1 về may mặc tại Việt Nam về độ hài lòng của khách hàng, chế độ cho nhân viên, doanh thu và đóng thuế cho lợi ích quốc gia.", keys: ["số 1", "độ hài lòng của khách hàng", "chế độ cho nhân viên"], values: "Giá trị cốt lõi: |Xứng đáng · Liên tục phát triển" },
    { tag: "Định hướng phát triển", text: "Đầu tư công nghệ sản xuất hiện đại, phát triển nguồn nhân lực chất lượng cao, mở rộng thị trường xuất khẩu, nghiên cứu sản phẩm mới.", keys: ["công nghệ sản xuất hiện đại", "nguồn nhân lực chất lượng cao", "thị trường xuất khẩu", "sản phẩm mới"] },
  ],
  floors: [
    { id: "print", name: "In & thêu", facts: ["12 máy thêu", "4 bàn in lụa", "3 máy in chuyển nhiệt"] },
    { id: "sew", name: "Chuyền may", facts: ["4 chuyền sản xuất", "Hơn 100 công nhân may", "3 xưởng may và in"] },
    { id: "cut", name: "Thiết kế, cắt & kiểm hàng", facts: ["40 nhân sự thiết kế và QC", "Nhận đơn từ 30 sản phẩm"] },
  ],
  work: [
    { name: "California Fitness & Yoga", what: "Đồng phục nhân viên từ năm 2019", img: "california", partner: true },
    { name: "La Petite Ecole HCMC", what: "Đồng phục trường quốc tế Pháp", img: "la-petite-ecole", partner: false },
    { name: "PNJ", what: "Khẩu trang vải in logo", img: "pnj", partner: false },
    { name: "GS Battery Vietnam", what: "Nón thêu logo, Dony lên tech pack", img: "gs-battery", partner: true },
    { name: "Vina Kyoei Steel", what: "Áo khoác bảo hộ lao động", img: "vina-kyoei", partner: false },
    { name: "Truaire", what: "14.000 nón giao tại Đồng Nai", img: "truaire", partner: false },
    { name: "Taxi Dầu Khí", what: "Đồng phục tài xế · thư cảm nhận gửi Dony", img: "taxi-dau-khi", partner: true },
    { name: "GOINTOLIFE", what: "Áo hoodie thêu xuất sang Pháp", img: "gointolife", partner: false },
    { name: "LION Championship 2022", what: "Áo thun sự kiện", img: "lion", partner: false },
    { name: "FIPERHOUSE", what: "Trọn bộ đồng phục nhân viên · thư cảm nhận", img: "fiperhouse", partner: false },
    { name: "Khách hàng đồ thể thao, Pháp", what: "Áo thể thao xuất khẩu", img: "sport-france", partner: false },
    { name: "Công ty Đông Nam", what: "Đồng phục công ty · thư cảm nhận", img: "dong-nam", partner: false },
  ],
  awards: [
    { ...en.awards[0], title: "Bằng khen của Tư lệnh Quân khu 7", by: "Thiếu tướng Nguyễn Trường Thắng, Tư lệnh Quân khu 7", when: "Ngày 2/11/2021 (Quyết định số 1062/QĐ-BTL)", reason: "Vì đã có thành tích hỗ trợ người dân gặp khó khăn trong đại dịch COVID-19.", alt: "Bằng khen của Tư lệnh Quân khu 7 trao cho giám đốc Dony, đặt trong khung" },
    { ...en.awards[1], title: "Bằng khen của Tổng Lãnh sự quán Hoa Kỳ", by: "Đại sứ Daniel Kritenbrink trao tặng", reason: "Vì đã trao tặng khẩu trang vải kháng khuẩn DONY MASK.", alt: "Đại sứ Daniel Kritenbrink trao bằng khen cho đại diện Dony trên sân khấu" },
  ],
  reviews: [
    { name: "Dhiraj Malhotra", role: "Local Guide trên Google", quote: "Nhà máy tuyệt vời, nhân viên chuyên nghiệp", original: "Excellent factory, professional staff", originalLang: "en", where: "Google Maps", when: "7/2026" , stars: 5 },
    { name: "Cong Tam Pham", quote: "Rất chuyên nghiệp", original: "Very professional", originalLang: "en", where: "Google Maps", when: "6/2026", stars: 5 },
    { name: "Lương Mạnh Tiến", role: "Giám đốc, FIPERHOUSE", quote: en.reviews[2].original!, where: "dony.vn", when: "9/8/2021" },
    { name: "Trần Thị Huyền Châu", role: "Taxi Dầu Khí", quote: en.reviews[3].original!, where: "dony.vn", when: "9/8/2021" },
    { name: "Phùng Thị Cẩm Vân", role: "Marketing, GS Battery", quote: en.reviews[4].original!, where: "dony.vn", when: "9/8/2021" },
  ],
};

export const facts = (lang: Lang) => (lang === "vi" ? vi : en);

// Contact details, checked against dony.vn/lien-he, dongphuc.dony.vn, garment.dony.vn/contact and Google Maps.
export const contact = {
  address: { en: "F5/2B Liên Ấp 2-6, Vĩnh Lộc, Bình Chánh, Ho Chi Minh City", vi: "F5/2B Liên Ấp 2-6, Vĩnh Lộc, Bình Chánh, TP. Hồ Chí Minh" },
  hours: { en: "Monday–Saturday, 8:00–18:00", vi: "Thứ Hai – Thứ Bảy, 8:00–18:00" },
  map: "https://maps.app.goo.gl/2NzhLwSha6f2FrBo6",
  mapQuery: "F5/2B Liên Ấp 2-6, Vĩnh Lộc, Bình Chánh, Hồ Chí Minh",
  // Google place id (cid) of Dony's listing "CHI NHÁNH CÔNG TY TNHH DONY VIỆT NAM", 2B Liên ấp 2-6, Vĩnh Lộc A, Bình Chánh,
  // which the `map` link above opens (ftid 0x2e6955f144a44d41:0x25a6d1145cf083e1, checked 21 Dec 2026).
  placeCid: "2713085710926119905",
  phones: [
    { label: { en: "Uniform hotline · Zalo", vi: "Đồng phục · Zalo" }, number: "0902977756", display: "0902 977 756" },
    { label: { en: "Hotline · Zalo", vi: "Hotline · Zalo" }, number: "0901893234", display: "0901 893 234" },
    { label: { en: "Export · WhatsApp", vi: "Xuất khẩu · WhatsApp" }, number: "0985310123", display: "098 531 0123" },
  ],
  emails: [
    { label: { en: "Uniform orders", vi: "Đơn đồng phục" }, address: "dongphuc@dony.vn" },
    { label: { en: "Export", vi: "Xuất khẩu" }, address: "info@dony.vn" },
  ],
  zalo: "https://zalo.me/0902977756",
  website: { href: "https://dongphuc.dony.vn/", display: "dongphuc.dony.vn" },
  // Dony's own social accounts, as linked from https://dony.vn/lien-he/ (checked 19 Dec 2026).
  social: [
    { name: "Facebook", href: "https://www.facebook.com/dongphucdony/" },
    { name: "LinkedIn", href: "https://www.linkedin.com/company/dony-international-corporation" },
    { name: "YouTube", href: "https://www.youtube.com/channel/UC98jBV4EOIA_t31mdNjskFw" },
    { name: "TikTok", href: "https://www.tiktok.com/@donyvn" },
  ],
};
