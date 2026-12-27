"use client";
import {Icon} from "@weavelink/auth/icon";
import { useRef, useState } from "react";
import { StatusBadge } from "./staff-status-badge";

type Side = "Front" | "Back";
type Frame = { origin: number[]; u: number[]; v: number[] };
export type CustomerDesign = {
  design_id: string; status: string; current_version: number; updated_at: string; created_at: string; source: string; review_state: string;
  source_design_request_id: string | null; product_name: string; print_method: string | null; orders: number;
  configuration_json: { color?: string; material?: string };
  placements: { asset_id: string; side: Side; x_mm: number; y_mm: number; width_mm: number; height_mm: number; vector?: boolean }[];
  areas: { side: Side; width_mm: number; height_mm: number }[];
  photos: { side: Side; asset_id: string; frame: Frame }[];
};
const SOURCE: Record<string, string> = { CustomerUploaded: "Customer uploaded", CustomerProvidedImport: "Customer provided", DonyDesign: "Dony design", DonyTechnicalAdjustment: "Dony technical adjustment" };
const when = (t: string) => new Date(t).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

// Same geometry as the Storefront S22 flat photo: the frame marks a 300×400 mm box, the print area keeps its top centre and mm scale.
function Mockup({ design, side, customerId, large = false }: { design: CustomerDesign; side: Side; customerId: string; large?: boolean }) {
  const img = (asset: string) => `/api/customers/${customerId}/designs/${design.design_id}/images/${asset}`;
  const area = design.areas.filter(a => a.side === side).sort((a, b) => b.width_mm * b.height_mm - a.width_mm * a.height_mm)[0];
  const w = Number(area?.width_mm ?? 300), h = Number(area?.height_mm ?? 400);
  const photo = design.photos.find(p => p.side === side), art = design.placements.filter(p => p.side === side);
  const box = photo ? { uw: photo.frame.u[0] * w / 300, vh: photo.frame.v[1] * h / 400, x: photo.frame.origin[0] + (photo.frame.u[0] - photo.frame.u[0] * w / 300) / 2, y: photo.frame.origin[1] } : null;
  const place = (p: CustomerDesign["placements"][number]) => box
    ? { left: `${(box.x + p.x_mm / w * box.uw) * 100}%`, top: `${(box.y + p.y_mm / h * box.vh) * 100}%`, width: `${p.width_mm / w * box.uw * 100}%`, height: `${p.height_mm / h * box.vh * 100}%` }
    : { left: `${p.x_mm / w * 100}%`, top: `${p.y_mm / h * 100}%`, width: `${p.width_mm / w * 100}%`, height: `${p.height_mm / h * 100}%` };
  const layers = art.map(p => <img key={p.asset_id + p.x_mm} className="cust-mock-art" style={place(p)} src={img(p.asset_id)} alt="" loading="lazy" />);
  if (photo) return <div className={`cust-mock${large ? " is-large" : ""}`}><img className="cust-mock-photo" src={img(photo.asset_id)} alt="" loading="lazy" />{layers}</div>;
  if (!art.length) return <p className={`cust-mock-empty${large ? " is-large" : ""}`}>No artwork on this side</p>;
  return <div className={`cust-mock is-area${large ? " is-large" : ""}`}><div className="cust-mock-area" style={{ aspectRatio: `${w} / ${h}` }}>{layers}</div></div>;
}

export function CustomerDesigns({ customerId, designs }: { customerId: string; designs: CustomerDesign[] }) {
  const dialog = useRef<HTMLDialogElement>(null), [open, setOpen] = useState<CustomerDesign | null>(null);
  const show = (d: CustomerDesign) => { setOpen(d); dialog.current?.showModal(); };
  const sideOf = (d: CustomerDesign): Side => d.placements.some(p => p.side === "Front") || !d.placements.length ? "Front" : "Back";
  if (!designs.length) return <p className="cust-empty">This customer has no saved or delivered design.</p>;
  return <>
    <ul className="cust-designs">{designs.map(d => <li key={d.design_id}>
      <button type="button" className="cust-design" onClick={() => show(d)} aria-haspopup="dialog">
        <Mockup design={d} side={sideOf(d)} customerId={customerId} />
        <span className="cust-design-body">
          <span className="cust-design-top"><strong>{d.product_name}</strong><StatusBadge status={d.status} /></span>
          <small>{[d.configuration_json.material, d.configuration_json.color, d.print_method].filter(Boolean).join(" · ")}</small>
          <small><span>{SOURCE[d.source] ?? d.source}</span> · V{d.current_version} · {when(d.updated_at)}</small>
          {d.orders > 0 && <span className="cust-chip is-ordered"><span>Ordered</span> × {d.orders}</span>}
        </span>
      </button>
    </li>)}</ul>
    <dialog ref={dialog} className="cust-dialog" aria-labelledby="cust-dialog-title" onClose={() => setOpen(null)} onClick={e => { if (e.target === dialog.current) dialog.current?.close(); }}>
      {open && <>
        <header>
          <div><h2 id="cust-dialog-title">{open.product_name}</h2>
            <p><StatusBadge status={open.status} /> <span>{SOURCE[open.source] ?? open.source}</span> · V{open.current_version}</p></div>
          <button type="button" className="cust-dialog-close" onClick={() => dialog.current?.close()} aria-label="Close"><Icon name="close" /></button>
        </header>
        <div className="cust-dialog-views">{(["Front", "Back"] as Side[]).map(side => <figure key={side}>
          <Mockup design={open} side={side} customerId={customerId} large />
          <figcaption>{side}</figcaption>
        </figure>)}</div>
        <dl className="cust-facts is-grid">
          <div><dt>Material</dt><dd>{open.configuration_json.material ?? "—"}</dd></div>
          <div><dt>Colour</dt><dd>{open.configuration_json.color ?? "—"}</dd></div>
          <div><dt>Print method</dt><dd>{open.print_method ?? "—"}</dd></div>
          <div><dt>Artwork placements</dt><dd>{open.placements.length}</dd></div>
          <div><dt>Created</dt><dd>{when(open.created_at)}</dd></div>
          <div><dt>Last updated</dt><dd>{when(open.updated_at)}</dd></div>
          <div><dt>Orders using this design</dt><dd>{open.orders}</dd></div>
          <div><dt>Design request</dt><dd>{open.source_design_request_id ? open.source_design_request_id.slice(0, 8) : "—"}</dd></div>
        </dl>
        {open.placements.length > 0 && <div className="cust-artworks"><h3>Artwork files</h3><ul>{open.placements.map(p => <li key={p.asset_id + p.x_mm}>
          <a href={`/api/customers/${customerId}/designs/${open.design_id}/images/${p.asset_id}`} target="_blank" rel="noreferrer"><img src={`/api/customers/${customerId}/designs/${open.design_id}/images/${p.asset_id}`} alt="" loading="lazy" /></a>
          <small>{p.side} · {Math.round(p.width_mm)} × {Math.round(p.height_mm)} mm</small>
          {p.vector && <a href={`/api/customers/${customerId}/designs/${open.design_id}/images/${p.asset_id}?format=svg`} download>Download SVG</a>}
        </li>)}</ul></div>}
      </>}
    </dialog>
  </>;
}
