import { enLabels } from "./en-labels";
import type { Lang } from "./language";
import { viMessages } from "./vi-dictionary";

const collapse = (s: string) => s.replace(/\s+/g, " ").trim();

// Dynamic wording that cannot be an exact key: counts, dates and sentences that embed values.
const patterns: [RegExp, (...m: string[]) => string][] = [
  [/^(\d[\d.,]*) pcs?$/, n => `${n} sản phẩm`],
  [/^(.+) \((\d[\d.,]*) pcs?\)$/, (a, n) => `${a} (${n} sản phẩm)`],
  [/^Placed on(?: (.+))?$/, d => (d ? `Đặt ngày ${d}` : "Đặt ngày")],
  [/^Created (.+)$/, d => `Tạo lúc ${d}`],
  [/^Submitted (.+)$/, d => `Gửi lúc ${d}`],
  [/^Showing (\d+) of (\d+) garment styles?$/, (a, b) => `Hiển thị ${a}/${b} mẫu sản phẩm`],
  [/^Showing (\d+)[–-](\d+) of (\d+)$/, (a, b, c) => `Hiển thị ${a}–${b} / ${c}`],
  [/^Page (\d+) of (\d+)$/, (a, b) => `Trang ${a}/${b}`],
  [/^(\d+) of (\d+)$/, (a, b) => `${a}/${b}`],
  [/^Order #(.+)$/, n => `Đơn hàng #${n}`],
  [/^Artwork \((\d+) of (\d+)\)$/, (a, b) => `Hình in (${a}/${b})`],
  [/^Version (\d+)$/, v => `Phiên bản ${v}`],
  [/^Cancelled on (.+?) · Reason: (.+)$/, (d, r) => `Đã hủy lúc ${d} · Lý do: ${r}`],
  [/^Cancelled on (.+)$/, d => `Đã hủy lúc ${d}`],
  [/^Reason: (.+)$/, r => `Lý do: ${r}`],
  [/^(\d+) results?$/, n => `${n} kết quả`],
  [/^(\d+) items?$/, n => `${n} mục`],
  [/^(\d+) calendar days?$/, n => `${n} ngày theo lịch`],
  [/^(\d+) working days?$/, n => `${n} ngày làm việc`],
  [/^(\d+)% of (.+)$/, (n, w) => `${n}% ${translate(w)}`],
  [/^Qty (\d+)$/, n => `SL ${n}`],
  [/^(.+) \/ garment$/, a => `${a} / sản phẩm`],
  [/^(\d+) designs?$/, n => `${n} thiết kế`],
  [/^(\d+) notifications?$/, n => `${n} thông báo`],
  [/^(\d+(?:\.\d+)?) days?$/, n => `${n} ngày`],
  [/^Quote expires (.+)$/, d => `Báo giá hết hạn lúc ${d}`],
  [/^(d+) pcs · Minimum order: (d+) pieces · Capacity: (d+)$/, (n, m, c) => `${n} sản phẩm · Tối thiểu: ${m} sản phẩm · Tối đa mỗi đơn: ${c}`],
  [/^Signed (.+)$/, d => `Đã ký lúc ${d}`],
  [/^Used by (\d+) contracts?$/, n => `Dùng trong ${n} hợp đồng`],
  [/^Archived (.+)$/, d => `Lưu trữ lúc ${d}`],
  [/^Published (.+)$/, d => `Phát hành lúc ${d}`],
  [/^○ (\d+) publish requirements? missing$/, n => `○ Thiếu ${n} yêu cầu phát hành`],
  [/^(Median open) (.+)$/, (_m, d) => `Trung vị đang mở ${d.replace(/days?/, "ngày")}`],
  [/^Saved: (\d+) working days? · version (\d+) · (.+)$/, (n, v, t) => `Đã lưu: ${n} ngày làm việc · phiên bản ${v} · ${t}`],
];

const cache = new Map<string, string>();
let dict: Record<string, string> = viMessages;
let vietnamese = true;

function lookup(text: string): string | undefined {
  const exact = dict[text] ?? (text.endsWith(".") ? dict[text.slice(0, -1)] : undefined) ?? dict[`${text}.`];
  if (!vietnamese) return exact;
  if (exact !== undefined) return exact;
  for (const [re, fn] of patterns) {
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
