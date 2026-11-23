import {POLICY_VERSION} from "../../../../../../../packages/domain/production/planning";
import {uuid} from "../../../../../../../packages/domain/design/model";
// S32 Merge Terms: read-only versioned conditions; viewing never records consent (MFG-10 FR-002).
export default async function Page({searchParams}:{searchParams:Promise<{quote_id?:string;design_id?:string;journey_id?:string}>}){const{quote_id,design_id,journey_id}=await searchParams;
 // S32 #7: return to S31 with its validated origin (design, quote and checkout journey).
 const back=quote_id&&uuid.test(quote_id)?`/orders/merge?${design_id&&uuid.test(design_id)?`design_id=${design_id}&`:""}quote_id=${quote_id}${journey_id&&uuid.test(journey_id)?`&journey_id=${journey_id}`:""}`:"/orders";
 const terms=[["Discount","5% of merchandise, capped at 250,000 VND. Excludes shipping, tax and design fees. Kept if your order is matched early or produced individually; no fallback fee."],
  ["Production timeline","Wait up to 7 working days (Mon–Fri), then produce for 8–14 working days (Mon–Fri). Maximum: readiness working day 21. Day 1 is counted inclusively; weekend readiness rolls to Monday."],
  ["Readiness requirement","Ready after current design and sample approval, a signed contract and a verified deposit. Readiness does not start production."],
  ["Admin approval & order handling","Dony admin approves plans, locks membership and explicitly starts production. At the end of the wait an admin reviews individual production, keeping your discount and original due date. No automatic start or guaranteed match. Only the same garment type and material share sewing; artwork and decoration stay separate."]];
 return <main className="order-detail order-choice">
  <nav className="catalog-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href={back}>Choose production option</a><span>/ Production terms</span></nav>
  <div className="order-detail-head"><span/><h1>Production terms</h1><p>Read-only terms for flexible production demo policy {POLICY_VERSION}.</p></div>
  <div className="order-detail-layout">
   <div className="order-detail-main">{terms.map(([title,text])=><section key={title} className="order-card order-panel"><h2>{title}</h2><p className="order-muted">{text}</p></section>)}</div>
   <aside className="order-detail-side"><section className="order-card order-panel order-choice-info"><h2>Demo policy {POLICY_VERSION}</h2><ul className="order-muted"><li>Standard orders keep the current 7-calendar-day commitment, with no extra wait or incentive.</li><li>Other customers' artwork, identities, quantities and prices are never shown.</li><li>These classroom trial terms are not a Dony operating commitment.</li></ul><a className="order-outline" href={back}>Back to production choice</a></section></aside>
  </div>
 </main>;}
