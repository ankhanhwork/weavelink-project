import { enLabels } from "./en-labels.ts";
import type { Lang } from "./language";
import { viMessages } from "./vi-dictionary.ts";

const collapse = (s: string) => s.replace(/\s+/g, " ").trim();

// Dynamic wording that cannot be an exact key: counts, dates and sentences that embed values.
const patterns: [RegExp, (...m: string[]) => string][] = [
  [/^Low resolution for this print size: about (\d+) dpi\. The edges may look blurry when printed\. .+$/, n => `Độ phân giải thấp so với cỡ in này: khoảng ${n} dpi. Viền có thể bị mờ khi in. Hãy dùng ảnh lớn hơn hoặc logo vector (từ 150 dpi, tốt nhất là 300 dpi), hoặc thu nhỏ hình.`],
  [/^You have used today's (\d+) AI edits, or one is still running\. .+$/, n => `Bạn đã dùng hết ${n} lượt AI hôm nay, hoặc một lượt đang chạy. Hãy thử lại sau; các công cụ chạy trong trình duyệt vẫn dùng được.`],
  [/^Batch (\d+)$/, n => `Đợt may ${n}`],
  [/^(\d+) of (\d+) garments ready, floor (\d+)$/, (r, t, f) => `${r}/${t} áo sẵn sàng, mức tối thiểu ${f}`],
  [/^(\d+) more to reach the floor$/, n => `Còn thiếu ${n} áo để đạt mức tối thiểu`],
  [/^(\d+) awaiting sample$/, n => `${n} chờ duyệt mẫu`],
  [/^Join Batch (\d+)$/, n => `Tham gia đợt may ${n}`],
  [/^Start a new Batch (\d+)$/, n => `Mở đợt may ${n}`],
  [/^New batch · target (\d+)$/, n => `Đợt mới · mục tiêu ${n}`],
  [/^(\d+) ready · (\d+) waiting · target (\d+)$/, (a,b,n) => `${a} sẵn sàng · ${b} chờ mẫu · mục tiêu ${n}`],
  [/^Move to (.+)$/, s => `Chuyển sang ${s}`],
  [/^Move (.+) to Design & Spec Alignment$/, n => `Chuyển ${n} sang Design & Spec Alignment`],
  [/^Only a contact logged by the assigned Sales(?: \((.+)\))? counts for this move\. Ask them to log it, or reassign the lead\.$/, n => `Chỉ lần liên hệ do Sales được giao${n ? ` (${n})` : ""} ghi mới được tính cho bước chuyển này. Hãy nhờ họ ghi, hoặc giao lại lead.`],
  [/^Move (.+) to (Contacted|Proposal \/ Quotation)$/, (n, s) => `Chuyển ${n} sang ${s}`],
  [/^Products & Requests \((\d+) items?\)$/, n => `Sản phẩm & yêu cầu (${n} mục)`],
  [/^Customer's Request • (YC-[0-9A-F]+)$/, id => `Yêu cầu của khách • ${id}`],
  [/^Product: (.+)$/, name => `Sản phẩm: ${name}`],
  [/^Qty: (\d+)$/, n => `SL: ${n}`],
  [/^Show all (\d+) items$/, n => `Xem tất cả ${n} mục`],
  [/^\+(\d+) more$/, n => `+${n} thẻ nữa`],
  [/^(\d+) requests$/, n => `${n} yêu cầu`],
  [/^(\d+) design requests$/, n => `${n} yêu cầu thiết kế`],
  [/^(\d+) leads selected$/, n => `Đã chọn ${n} lead`],
  [/^Waiting (\d+)([mhd])$/, (n, u) => `Chờ ${n}${u === "d" ? " ngày" : u === "h" ? " giờ" : " phút"}`],
  [/^(\d+)([mhd]) ago$/, (n, u) => `${n}${u === "d" ? " ngày" : u === "h" ? " giờ" : " phút"} trước`],
  [/^(\d[\d.,]*) pcs?$/, n => `${n} sản phẩm`],
  [/^(.+) \((\d[\d.,]*) pcs?\)$/, (a, n) => `${a} (${n} sản phẩm)`],
  [/^Add (\d+) garments to pay (.+) each$/, (n, p) => `Thêm ${n} sản phẩm để còn ${p} mỗi sản phẩm`],
  [/^(?:up to (\d+)|unlimited) colours( · gradients)?( · light colours only)?$/, (n, g, l) => `${n ? `tối đa ${n}` : "không giới hạn"} màu${g ? " · chuyển sắc" : ""}${l ? " · chỉ vải sáng màu" : ""}`],
  [/^Placed on(?: (.+))?$/, d => (d ? `Đặt ngày ${d}` : "Đặt ngày")],
  [/^Created (.+)$/, d => `Tạo lúc ${d}`],
  [/^Submitted (.+)$/, d => `Gửi lúc ${d}`],
  [/^Showing (\d+) of (\d+) garment styles?$/, (a, b) => `Hiển thị ${a}/${b} mẫu sản phẩm`],
  [/^Showing (\d+)[–-](\d+) of (\d+)$/, (a, b, c) => `Hiển thị ${a}–${b} / ${c}`],
  [/^Page (\d+) of (\d+)$/, (a, b) => `Trang ${a}/${b}`],
  [/^(\d+) of (\d+) used$/, (a, b) => `Đã dùng ${a}/${b}`],
  [/^(\d+) of (\d+)$/, (a, b) => `${a}/${b}`],
  [/^Order #(.+)$/, n => `Đơn hàng #${n}`],
  [/^Artwork \((\d+) of (\d+)\)$/, (a, b) => `Hình in (${a}/${b})`],
  [/^Version (\d+)$/, v => `Phiên bản ${v}`],
  [/^Saved version (\d+)\.$/, v => `Đã lưu phiên bản ${v}.`],
  [/^Cancelled on (.+?) · Reason: (.+)$/, (d, r) => `Đã hủy lúc ${d} · Lý do: ${r}`],
  [/^Cancelled on (.+)$/, d => `Đã hủy lúc ${d}`],
  [/^Reason: (.+)$/, r => `Lý do: ${r}`],
  [/^(\d+) results?$/, n => `${n} kết quả`],
  [/^(\d+) items?$/, n => `${n} mục`],
  [/^(\d+) calendar days?$/, n => `${n} ngày theo lịch`],
  [/^(\d+) working days?$/, n => `${n} ngày làm việc`],
  [/^(\d+)% of (.+)$/, (n, w) => `${n}% ${translate(w)}`],
  [/^Qty (\d+)$/, n => `SL ${n}`],
  [/^Needs your decision · (\d+)$/, n => `Cần bạn quyết định · ${n}`],
  [/^(\d+) garments? ready$/, n => `${n} áo sẵn sàng`],
  [/^(\d+) live batch(?:es)?$/, n => `${n} đợt đang chạy`],
  [/^(\d+) batch(?:es)?$/, n => `${n} đợt`],
  [/^Closes in (\d+) days$/, n => `Đóng sau ${n} ngày`],
  [/^Sign by (.+)$/, d => `Hạn ký ${d}`],
  [/^Closed (.+)$/, d => `Đã đóng ${d}`],
  [/^(\d+) signed — at or above the floor of (\d+)\.$/, (a, b) => `${a} áo đã ký — đạt mức tối thiểu ${b}.`],
  [/^(\d+) of (\d+) ready, below the floor of (\d+)\.$/, (a, b, c) => `${a}/${b} sẵn sàng, dưới mức tối thiểu ${c}.`],
  [/^Make the contract for (.+)\. The batch waits for it\.$/, o => `Cần làm hợp đồng cho ${o}. Đợt đang chờ.`],
  [/^Make the contract first for (.+)\. The customer then has the full signing time\.$/, o => `Hãy làm hợp đồng cho ${o} trước. Sau đó khách có đủ thời gian ký.`],
  [/^The batch reached (\d+) garments, so you pay the lower Batch \d+ price\.$/, n => `Đợt đạt ${n} áo nên bạn được giá Batch ${n} thấp hơn.`],
  [/^Your place is held while your sample is approved\. The batch closes on ([\d/]+)( \(extended\))?; if your sample is not approved by then, you move to the next batch that can deliver by your date\.$/, (d, x) => `Dony giữ chỗ cho bạn trong lúc chờ duyệt mẫu. Đợt đóng ngày ${d}${x ? " (đã gia hạn)" : ""}; nếu lúc đó mẫu chưa duyệt, đơn chuyển sang đợt sau kịp ngày bạn cần.`],
  [/^You are ready\. The batch closes on ([\d/]+)( \(extended\))?, or earlier when it reaches (\d+) garments\.$/, (d, x, n) => `Đơn của bạn đã sẵn sàng. Đợt đóng ngày ${d}${x ? " (đã gia hạn)" : ""}, hoặc sớm hơn khi đủ ${n} áo.`],
  [/^The batch has closed\. Sign the contract and pay the deposit by ([\d/]+) to keep your place\.$/, d => `Đợt đã đóng. Hãy ký hợp đồng và trả cọc chậm nhất ngày ${d} để giữ chỗ.`],
  [/^The batch reached only (\d+) of (\d+) garments on its closing date\. You can wait while Dony extends it once, or order alone now\.$/, (a, b) => `Đến ngày đóng, đợt mới đạt ${a}/${b} áo. Bạn có thể chờ Dony gia hạn một lần, hoặc đặt riêng ngay.`],
  [/^Order alone\? Your merchandise price changes to (.+) \(\+(.+)\)\.$/, (p, m) => `Đặt riêng? Tiền hàng của bạn đổi thành ${p} (thêm ${m}).`],
  [/^(\d+) of (\d+) garments signed\.$/, (a, b) => `${a}/${b} áo đã ký.`],
  [/^(\d+) garments wait for a sample\.$/, n => `${n} áo chờ duyệt mẫu.`],
  [/^\+(\d+) waiting$/, n => `+${n} đang chờ mẫu`],
  [/^(.+) · extended$/, d => `${d} · đã gia hạn`],
  [/^Minimum to run: (.+)$/, r => `Mức tối thiểu để chạy: ${r}`],
  [/^(.+) \/ garment$/, a => `${a} / sản phẩm`],
  [/^(\d+) orders$/, n => `${n} đơn`],
  [/^(\d+) setups avoided$/, n => `Tránh ${n} lần chuẩn bị máy`],
  [/^(\d+) days late$/, n => `Trễ ${n} ngày`],
  [/^Added to this run · (\d+)$/, n => `Đã thêm vào đợt · ${n}`],
  [/^(\d+) of (\d+) orders signed and paid\. Every order signs by (.+); when you confirm, unsigned orders expire and are cancelled\.$/, (a, b, d) => `${a}/${b} đơn đã ký và cọc. Mọi đơn phải ký trước ${d}; khi bạn xác nhận, đơn chưa ký sẽ hết hiệu lực và bị hủy.`],
  [/^(\d+) can add$/, n => `${n} đơn ghép được`],
  [/^(\d+) designs?$/, n => `${n} thiết kế`],
  [/^(\d+) notifications?$/, n => `${n} thông báo`],
  [/^(\d+(?:\.\d+)?) days?$/, n => `${n} ngày`],
  [/^Quote expires (.+)$/, d => `Báo giá hết hạn lúc ${d}`],
  [/^(d+) pcs · Minimum order: (d+) pieces · Capacity: (d+)$/, (n, m, c) => `${n} sản phẩm · Tối thiểu: ${m} sản phẩm · Tối đa mỗi đơn: ${c}`],
  [/^(\d+) pcs$/, n => `${n} sản phẩm`],
  [/^Minimum (\d+) · Maximum (\d+)$/, (n, m) => `Tối thiểu ${n} · Tối đa ${m}`],
  [/^Add (\d+) more pieces to reach the minimum of (\d+)\.$/, (n, m) => `Cần thêm ${n} sản phẩm để đủ tối thiểu ${m}.`],
  [/^The maximum is (\d+) pieces per order\.$/, n => `Tối đa ${n} sản phẩm mỗi đơn.`],
  [/^Use at most (\d+) characters\.$/, n => `Tối đa ${n} ký tự.`],
  [/^Expected quantity from your design request: (\d+)\.$/, n => `Số lượng dự kiến trong yêu cầu thiết kế: ${n}.`],
  [/^Signed (.+)$/, d => `Đã ký lúc ${d}`],
  [/^Used by (\d+) contracts?$/, n => `Dùng trong ${n} hợp đồng`],
  [/^Active v(\d+)$/, v => `Đang dùng v${v}`],
  [/^Active v(\d+) · latest v(\d+) not published$/, (a, b) => `Đang dùng v${a} · bản mới nhất v${b} chưa phát hành`],
  [/^Not published · latest v(\d+) not published$/, b => `Chưa phát hành · bản mới nhất v${b} chưa phát hành`],
  [/^Save as v(\d+)$/, v => `Lưu thành v${v}`],
  [/^Publish v(\d+)$/, v => `Phát hành v${v}`],
  [/^Restore as v(\d+)$/, v => `Khôi phục thành v${v}`],
  [/^Back to latest v(\d+)$/, v => `Quay lại bản mới nhất v${v}`],
  [/^Viewing v(\d+) from (.+) \(read-only\)\.$/, (v, d) => `Đang xem v${v} lưu lúc ${d} (chỉ xem).`],
  [/^v(\d+) · read-only$/, v => `v${v} · chỉ xem`],
  [/^Saved · v(\d+)$/, v => `Đã lưu · v${v}`],
  [/^Restored from v(\d+)$/, v => `Khôi phục từ v${v}`],
  [/^Renamed: (.+)$/, n => `Đổi tên: ${n}`],
  [/^[Tt]emplate v(\d+)$/, v => `Mẫu v${v}`],
  [/^Contract v(\d+)$/, v => `Hợp đồng v${v}`],
  [/^Deposit \((\d+)%\)$/, n => `Tạm ứng (${n}%)`],
  [/^cycle (\d+)$/, n => `chu kỳ ${n}`],
  [/^This version is (\w+) and stays as an audit record\.$/, s => `Phiên bản này ở trạng thái ${translate(s)} và được giữ làm hồ sơ kiểm tra.`],
  [/^✓ (\d+) placeholders?, all allowlisted$/, n => `✓ ${n} trường dữ liệu, đều hợp lệ`],
  [/^Saving creates v(\d+)\. Publish it to use it for new contracts\.$/, v => `Lưu sẽ tạo v${v}. Hãy phát hành để dùng cho hợp đồng mới.`],
  [/^v(\d+) is saved but not published\. New contracts still use (v\d+|no version)\.$/, (a, b) => `v${a} đã lưu nhưng chưa phát hành. Hợp đồng mới vẫn dùng ${b === "no version" ? "chưa có phiên bản nào" : b}.`],
  [/^Archived (.+)$/, d => `Lưu trữ lúc ${d}`],
  [/^Published (.+)$/, d => `Phát hành lúc ${d}`],
  [/^○ (\d+) publish requirements? missing$/, n => `○ Thiếu ${n} yêu cầu phát hành`],
  [/^(Median open) (.+)$/, (_m, d) => `Trung vị đang mở ${d.replace(/days?/, "ngày")}`],
  [/^Saved: (\d+) working days? · version (\d+) · (.+)$/, (n, v, t) => `Đã lưu: ${n} ngày làm việc · phiên bản ${v} · ${t}`],
];

// The same for English: stored Vietnamese notices that embed values.
const enPatterns: [RegExp, (...m: string[]) => string][] = [
  [/^Số dư (.+) VND đã quá hạn thanh toán \(hạn (.+)\)\. .+$/, (n, d) => `The balance of ${n} VND is overdue (due ${d}). There is no late fee; the order can still be paid.`],
  [/^Đơn (\S+) sắp hết hạn chờ \(ngày chờ cuối (.+?)\) .+ chiết khấu (.+?) VND vẫn được giữ \(ước tính −(.+?) VND\)\. .+$/, (o, d, n, e) => `Order ${o} is about to reach the end of its waiting time (last waiting day ${d}) without an approved shared production plan. If it is produced alone, the discount of ${n} VND still applies (estimated −${e} VND). Review it in Production planning.`],
  [/^Đơn (\S+) đã hết hạn chờ \(ngày chờ cuối (.+?)\)\. .+ Chiết khấu giữ lại (.+?) VND \(ước tính −(.+?) VND\); hạn tối đa (.+) không đổi\.$/, (o, d, n, e, max) => `Order ${o} has reached the end of its waiting time (last waiting day ${d}). Sales Admin has to approve a shared or separate production plan; the order stays Confirmed and does not move by itself. Discount kept: ${n} VND (estimated −${e} VND); the latest date ${max} does not change.`],
  [/^Kế hoạch sản xuất (chung|riêng) \((.+)\) có nguy cơ trễ hạn: (.+)\. Hoàn (?:thiện|thành) sớm nhất (.+), hạn cam kết (.+?)\. .+$/, (kind, name, why, d, due) => `The ${kind === "chung" ? "shared" : "separate"} production plan (${name}) is at risk of being late: ${why.startsWith("đã quá") ? "its planned start date has passed" : "it may finish after the committed date"}. Earliest finish ${d}, committed date ${due}. Review it in Production planning; the system does not change the schedule or start production by itself.`],
];

const cache = new Map<string, string>();
let dict: Record<string, string> = viMessages;
let vietnamese = true;

function lookup(text: string): string | undefined {
  const exact = dict[text] ?? (text.endsWith(".") ? dict[text.slice(0, -1)] : undefined) ?? dict[`${text}.`];
  if (exact !== undefined) return exact;
  for (const [re, fn] of vietnamese ? patterns : enPatterns) {
    const m = re.exec(text);
    if (m) return fn(...m.slice(1));
  }
  return undefined;
}

// Splits on a separator and translates each part, keeping parts that are data (ids, money, names) as they are.
function parts(text: string, sep: string | RegExp, join: string): string | undefined {
  const pieces = text.split(sep);
  if (pieces.length < 2) return undefined;
  let hit = false;
  const out = pieces.map(p => { const t = lookup(p.trim()); if (t !== undefined) hit = true; return t ?? p; });
  return hit ? out.join(join) : undefined;
}

const MONTHS: Record<string, string> = { Jan: "thg 1", Feb: "thg 2", Mar: "thg 3", Apr: "thg 4", May: "thg 5", Jun: "thg 6", Jul: "thg 7", Aug: "thg 8", Sep: "thg 9", Oct: "thg 10", Nov: "thg 11", Dec: "thg 12" };
const dateLike = /^[\d:,–\-. ]*\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b[\d:,–\-. ]*(\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b[\d:,–\-. ]*)?$/;

function resolve(text: string): string | undefined {
  if (vietnamese && text.length < 40 && /\d/.test(text) && dateLike.test(text)) return text.replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, m => MONTHS[m]);
  const hit = lookup(text) ?? parts(text, " · ", " · ") ?? parts(text, " | ", " | ") ?? parts(text, " / ", " / ") ?? parts(text, /(?<=[.!?])\s+/, " ");
  if (hit !== undefined || !vietnamese) return hit;
  // ALL-CAPS labels ("ORDER", "STATUS"): look up the sentence-case wording and upper-case the result.
  if (text.length > 2 && text === text.toUpperCase() && /[A-Z]{2}/.test(text)) {
    const lower = text.charAt(0) + text.slice(1).toLowerCase();
    const sentence = lookup(lower) ?? lookup(text.toLowerCase());
    if (sentence !== undefined) return sentence.toLocaleUpperCase("vi");
  }
  return undefined;
}

export function translate(raw: string, lang: Lang = "vi", messages?: Readonly<Record<string, string>>): string {
  if ((lang === "vi") !== vietnamese) { vietnamese = lang === "vi"; dict = vietnamese ? viMessages : enLabels; cache.clear(); }
  const text = collapse(raw);
  if (!text || !/[A-Za-z]/.test(text)) return raw;
  const local = lang === "vi" && messages && Object.hasOwn(messages, text) ? messages[text] : undefined;
  let out = local ?? cache.get(text);
  if (out === undefined) {
    out = resolve(text) ?? text;
    cache.set(text, out);
  }
  if (out === text) return raw;
  const lead = raw.match(/^\s*/)![0], tail = raw.match(/\s*$/)![0];
  return lead + out + tail;
}
