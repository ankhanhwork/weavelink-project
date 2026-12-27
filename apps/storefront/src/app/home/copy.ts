import type { Lang } from "@weavelink/auth/language";

// Interface wording for the homepage and the contact page. The Vietnamese is written for Vietnamese readers, not
// translated word for word, and kept close to the English length so layouts hold in both languages.
const en = {
  hero: {
    line1: "One thread.", line2a: "Every ", line2b: "uniform.",
    lead: "From a workshop in Bình Chánh, Dony sews uniforms for gyms, taxis, resorts and factories. Turn the garment, pick a colour, then design your own team's uniform in WeaveLink.",
    design: "Design your uniform", talk: "Contact us",
    stats: [["100+", "garment workers"], ["4", "production lines"], ["10", "pieces minimum"]],
  },
  outfit: {
    garments: ["T-shirt", "Polo", "Office shirt", "Work jacket", "Safety vest", "Cap"],
    colours: ["Navy", "White", "Black"],
    chips: ["Bến Thành Restaurant", "Gold laurel crest", "Vietcombank", "Chivago"],
    embroidery: "Embroidery sewn at Dony", turn: (g: string) => `Turn the ${g.toLowerCase()}: drag or use the arrow keys`,
    hint: "⟲ Drag to turn 360°", garment: "Garment", colour: "Colour",
  },
  chapter: "Chapter",
  tears: [
    { title: "What we believe", line: "Four ideas that decide how every Dony order is cut, sewn and delivered.", alt: "A Dony worker in a yellow company shirt folding finished red tees in the workshop" },
    { title: "Inside the factory", line: "Cut, sewn and printed under one roof in Bình Chánh.", alt: "The Dony factory floor with workers packing blue uniforms" },
    { title: "Who we sew for", line: "Gyms, taxis, resorts, restaurants and factories wear Dony.", alt: "A rack of blue sports jerseys made by Dony" },
  ],
  scenes: {
    alts: ["Red and navy sports tees sewn by Dony laid out on a table", "Stacks of finished blue workwear jackets in the Dony workshop", "Black hoodies with embroidered logos hanging on a rack, made by Dony for a client in France", "Dony's stand at the VIDEX Cambodia 2026 trade fair"],
    chips: [["La Petite École", "Gas Năng Lượng Xanh"], ["Steel company workwear", "Hoodies for France"], ["Gold laurel crest", "Chivago"], ["Vietcombank", "Bến Thành Restaurant"]],
  },
  factory: {
    title: "Your order never leaves Dony's hands.",
    lead: "Our own workshops handle every step, from the first cut to the final check, so one team answers for the whole order.",
    source: "Source",
    order: "Example order: 120 navy polos, our logo embroidered on the chest.",
    badges: ["12 embroidery machines", "100+ garment workers", "4 production lines", "From 10 pieces"],
  },
  work: {
    name: "Who we sew for", title: "One thread, many teams.",
    lead: (n: number) => `${n} projects from Dony's own posts.`, turn: "Drag or use the arrows to turn.",
    partner: "Partner today", past: "Past client", prev: "Previous project", next: "Next project",
  },
  awards: { name: "Recognition", title: "Thanked for standing with the community." },
  voices: { name: "What customers say", title: "Heard on the factory floor.", outOf: " out of 5", reviews: (n: number) => `${n} reviews`, on: "on Google Maps", original: "Original", stars: "{n} out of 5 stars", field: "Customer reviews" },
  make: {
    name: "Make yours", title: "Your team is next on the thread.",
    lead: "Try it here: pick a Dony garment, choose a fabric colour and see the DONY logo on the 3D model. In WeaveLink you add your real logo and colours, approve the digital mockup and a physical sample, and Dony sews the rest, from 10 pieces.",
    start: "Start designing in WeaveLink", ask: "Ask Dony to design it",
  },
  end: {
    name: "Your next step", title: "The thread is ready. Where do we start?",
    lead: "Choose a garment from the catalogue and design it in WeaveLink, or tell Dony what your team needs and the uniform team will get back to you.",
    catalog: { kicker: "Design it yourself", title: "Choose from the catalogue", text: "Browse Dony's garments, pick one and add your logo and colours in WeaveLink.", cta: "Browse the catalogue" },
    contact: { kicker: "Let Dony help", title: "Talk to the uniform team", text: "Call the hotline, message us on Zalo or send an email.", cta: "Contact us", hotline: "Hotline · Zalo" },
  },
  studio: {
    garments: ["T-shirt", "Polo", "Office shirt", "Work shirt", "Work jacket", "Windbreaker", "Safety vest", "Apron", "Cap"],
    colours: ["Navy", "White", "Black"],
    spots: { Chest: "Chest", Centre: "Centre chest", Pocket: "Pocket", Bib: "Bib", Front: "Front" } as Record<string, string>,
    garment: "1 · Garment", colour: "2 · Fabric colour", logo: "3 · Logo",
    dony: "DONY logo (demo)", tryOwn: "Design a uniform with your logo", position: "Logo position",
    preview: "Preview", summary: (g: string, c: string, spot: string) => g + " in " + c.toLowerCase() + " with the DONY logo · " + spot,
  },
  contact: {
    meta: "WeaveLink | Contact Dony",
    kicker: "Contact Dony",
    title: "Have a uniform question?\nWe have answers.",
    lead: "Call, message on Zalo or email Dony's uniform team about your team, the garments and the quantity you need.",
    callNow: "Call the uniform team", website: "Website",
    workshop: "Workshop", follow: "Follow Dony", email: "Email", phone: "Phone",
    zalo: "Message us on Zalo",
    visit: "Visit the workshop", visitLead: "See fabrics, samples and the sewing lines before you order.",
    place: "Dony Garment Manufacturing", newTab: "opens in a new tab",
    addressLabel: "Address", hoursLabel: "Opening hours", call: "Call us",
    mapTitle: "Dony's workshop on Google Maps",
    prepTitle: "What helps us quote faster",
    prep: [["Product", "T-shirts, polos, shirts, jackets, caps or aprons, or a garment you have in mind."], ["Quantity", "A rough number of pieces and sizes. Orders start from 10 pieces."], ["Logo & colours", "Your logo file, brand colours and where the logo should go."]],
  },
};

const vi: typeof en = {
  hero: {
    line1: "Một\nđường chỉ.", line2a: "Mọi bộ\n", line2b: "đồng phục.",
    lead: "Từ xưởng may ở Bình Chánh, Dony may đồng phục cho phòng gym, hãng taxi, khu nghỉ dưỡng và nhà máy. Xoay thử chiếc áo, chọn màu, rồi tự thiết kế đồng phục cho đội của bạn trên WeaveLink.",
    design: "Thiết kế đồng phục", talk: "Liên hệ",
    stats: [["100+", "công nhân may"], ["4", "chuyền sản xuất"], ["10", "sản phẩm tối thiểu"]],
  },
  outfit: {
    garments: ["Áo thun", "Áo polo", "Sơ mi", "Áo khoác", "Áo phản quang", "Mũ lưỡi trai"],
    colours: ["Xanh navy", "Trắng", "Đen"],
    chips: ["Nhà hàng Bến Thành", "Huy hiệu nguyệt quế", "Vietcombank", "Chivago"],
    embroidery: "Mẫu thêu tại Dony", turn: (g: string) => `Xoay ${g.toLowerCase()}: kéo chuột hoặc dùng phím mũi tên`,
    hint: "⟲ Kéo để xoay 360°", garment: "Sản phẩm", colour: "Màu",
  },
  chapter: "Chương",
  tears: [
    { title: "Điều chúng tôi tin", line: "Bốn điều quyết định cách mỗi đơn hàng của Dony được cắt, may và giao đi.", alt: "Công nhân Dony mặc áo đồng phục vàng đang gấp áo thun đỏ trong xưởng" },
    { title: "Bên trong xưởng", line: "Cắt, may và in ấn dưới cùng một mái nhà tại Bình Chánh.", alt: "Xưởng may Dony với công nhân đang đóng gói đồng phục xanh" },
    { title: "Khách hàng của Dony", line: "Phòng gym, hãng taxi, khu nghỉ dưỡng, nhà hàng và nhà máy đều chọn Dony.", alt: "Giá treo áo thi đấu màu xanh do Dony may" },
  ],
  scenes: {
    alts: ["Áo thể thao đỏ và xanh navy do Dony may bày trên bàn", "Chồng áo khoác bảo hộ màu xanh đã hoàn thiện trong xưởng Dony", "Áo hoodie đen thêu logo treo trên giá, Dony may cho khách hàng tại Pháp", "Gian hàng của Dony tại hội chợ VIDEX Campuchia 2026"],
    chips: [["La Petite École", "Gas Năng Lượng Xanh"], ["Đồng phục ngành thép", "Hoodie xuất sang Pháp"], ["Huy hiệu nguyệt quế", "Chivago"], ["Vietcombank", "Nhà hàng Bến Thành"]],
  },
  factory: {
    title: "Đơn hàng của bạn luôn nằm trong tay Dony.",
    lead: "Mọi công đoạn, từ nhát cắt đầu tiên đến khâu kiểm hàng cuối cùng, đều do xưởng của chúng tôi đảm nhận. Một đội chịu trách nhiệm cho cả đơn hàng.",
    source: "Nguồn",
    order: "Ví dụ: 120 áo polo xanh navy, thêu logo công ty trên ngực trái.",
    badges: ["12 máy thêu", "Hơn 100 công nhân", "4 chuyền sản xuất", "Từ 10 sản phẩm"],
  },
  work: {
    name: "Khách hàng của Dony", title: "Một đường chỉ, nhiều đội ngũ.",
    lead: (n: number) => `${n} dự án từ chính các bài viết của Dony.`, turn: "Kéo hoặc bấm mũi tên để xoay.",
    partner: "Đối tác hiện tại", past: "Đã hợp tác", prev: "Dự án trước", next: "Dự án tiếp theo",
  },
  awards: { name: "Ghi nhận", title: "Được ghi nhận vì đồng hành cùng cộng đồng." },
  voices: { name: "Khách hàng nói gì", title: "Lời khen từ chính khách hàng.", outOf: " trên 5", reviews: (n: number) => `${n} đánh giá`, on: "trên Google Maps", original: "Nguyên văn", stars: "{n} trên 5 sao", field: "Đánh giá của khách hàng" },
  make: {
    name: "Tự thiết kế", title: "Đến lượt đồng phục của đội bạn.",
    lead: "Thử ngay tại đây: chọn một sản phẩm của Dony, đổi màu vải và xem logo DONY trên mẫu 3D. Trên WeaveLink, bạn dùng logo và màu thật của mình, duyệt mockup và mẫu may thực tế, rồi Dony may phần còn lại, từ 10 sản phẩm.",
    start: "Thiết kế trên WeaveLink", ask: "Nhờ Dony thiết kế",
  },
  end: {
    name: "Bước tiếp theo", title: "Đường chỉ đã sẵn sàng. Bắt đầu từ đâu?",
    lead: "Chọn một sản phẩm trong danh mục để thiết kế trên WeaveLink, hoặc cho Dony biết đội của bạn cần gì, bộ phận đồng phục sẽ liên hệ lại.",
    catalog: { kicker: "Tự thiết kế", title: "Chọn sản phẩm trong danh mục", text: "Xem các mẫu đồng phục của Dony, chọn một mẫu rồi thêm logo và màu sắc trên WeaveLink.", cta: "Xem danh mục sản phẩm" },
    contact: { kicker: "Để Dony hỗ trợ", title: "Trao đổi với bộ phận đồng phục", text: "Gọi hotline, nhắn Zalo hoặc gửi email cho Dony.", cta: "Liên hệ", hotline: "Hotline · Zalo" },
  },
  studio: {
    garments: ["Áo thun", "Áo polo", "Sơ mi", "Sơ mi bảo hộ", "Áo khoác", "Áo gió", "Áo phản quang", "Tạp dề", "Mũ"],
    colours: ["Xanh navy", "Trắng", "Đen"],
    spots: { Chest: "Ngực trái", Centre: "Giữa ngực", Pocket: "Túi áo", Bib: "Yếm", Front: "Mặt trước" },
    garment: "1 · Sản phẩm", colour: "2 · Màu vải", logo: "3 · Logo",
    dony: "Logo DONY (demo)", tryOwn: "Thiết kế đồng phục với logo của bạn", position: "Vị trí logo",
    preview: "Xem trước", summary: (g: string, c: string, spot: string) => g + " màu " + c.toLowerCase() + " với logo DONY · " + spot,
  },
  contact: {
    meta: "WeaveLink | Liên hệ Dony",
    kicker: "Liên hệ Dony",
    title: "Cần may đồng phục?\nDony sẵn sàng tư vấn.",
    lead: "Gọi điện, nhắn Zalo hoặc gửi email cho bộ phận đồng phục của Dony về đội ngũ, loại sản phẩm và số lượng bạn cần.",
    callNow: "Gọi bộ phận đồng phục", website: "Website",
    workshop: "Xưởng may", follow: "Theo dõi Dony", email: "Email", phone: "Điện thoại",
    zalo: "Nhắn Zalo cho Dony",
    visit: "Ghé thăm xưởng may", visitLead: "Xem vải, hàng mẫu và chuyền may trước khi đặt hàng.",
    place: "Xưởng may đồng phục Dony", newTab: "mở trong tab mới",
    addressLabel: "Địa chỉ", hoursLabel: "Giờ làm việc", call: "Gọi xưởng",
    mapTitle: "Xưởng may Dony trên Google Maps",
    prepTitle: "Thông tin giúp báo giá nhanh hơn",
    prep: [["Sản phẩm", "Áo thun, polo, sơ mi, áo khoác, mũ, tạp dề hoặc mẫu bạn đang hình dung."], ["Số lượng", "Số lượng và size ước tính. Dony nhận đơn từ 10 sản phẩm."], ["Logo & màu sắc", "File logo, màu thương hiệu và vị trí muốn đặt logo."]],
  },
};

export const copy = (lang: Lang) => (lang === "vi" ? vi : en);
export type Copy = typeof en;
