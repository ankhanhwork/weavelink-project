"use client";
import {Icon} from "./icon";
import "./table-footer.css";

// Page numbers with gaps: 1 … 4 5 6 … 20
export function pageList(page: number, pages: number): (number | "gap")[] {
  const keep = new Set([1, pages, page - 1, page, page + 1].filter(n => n >= 1 && n <= pages));
  const out: (number | "gap")[] = [];
  [...keep].sort((a, b) => a - b).forEach((n, i, all) => { if (i && n - all[i - 1] > 1) out.push("gap"); out.push(n); });
  return out;
}

// One table footer for every list in both portals. Rows per page is shown only where the API accepts it.
export function TableFooter({ page, pageSize, total, onPage, sizes, onSize, busy = false }: {
  page: number; pageSize: number; total: number; onPage: (p: number) => void;
  sizes?: number[]; onSize?: (s: number) => void; busy?: boolean;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total ? (page - 1) * pageSize + 1 : 0, to = Math.min(page * pageSize, total);
  return (
    <div className="table-footer">
      <div className="table-footer-info">
        {sizes && onSize && <label>Rows per page<select value={pageSize} onChange={e => onSize(Number(e.target.value))}>{sizes.map(s => <option key={s} value={s}>{s}</option>)}</select></label>}
        <span>{from}–{to} of {total}</span>
      </div>
      <nav className="table-pager" aria-label="Pages">
        <button type="button" aria-label="Previous page" disabled={busy || page <= 1} onClick={() => onPage(page - 1)}><Icon name="prev" /></button>
        {pageList(page, pages).map((n, i) => n === "gap" ? <span key={`g${i}`} aria-hidden="true">…</span>
          : <button type="button" key={n} aria-current={n === page ? "page" : undefined} disabled={busy} onClick={() => onPage(n)}>{n}</button>)}
        <button type="button" aria-label="Next page" disabled={busy || page >= pages} onClick={() => onPage(page + 1)}><Icon name="next" /></button>
      </nav>
    </div>
  );
}
