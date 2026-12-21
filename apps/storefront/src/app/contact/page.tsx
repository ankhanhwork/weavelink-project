import "../home/story.css";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { LANG_COOKIE, toLang } from "@weavelink/auth/language";
import { contact } from "../home/content";
import { copy } from "../home/copy";

// Contact page (S03): a read-only page of Dony's public contacts. No enquiry form and no map pin (S03-001, S03-003):
// a photo card with the details and two direct actions, what to prepare, then the workshop with its address card.
// Motion is kept to a few quiet entrances (see .contact-* in home/story.css); none under reduced motion.
const lang = async () => toLang((await cookies()).get(LANG_COOKIE)?.value);
export async function generateMetadata(): Promise<Metadata> { return { title: copy(await lang()).contact.meta }; }

const Pin = () => <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-none stroke-current stroke-2"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0z" /><circle cx="12" cy="10" r="2.5" /></svg>;
const Clock = () => <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[1.1rem] fill-none stroke-current stroke-2"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
const Phone = () => <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[1.1rem] fill-none stroke-current stroke-2"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>;

export default async function Contact() {
  const l = await lang(), t = copy(l).contact, c = contact;
  const info = "flex flex-col gap-2 text-paper/85";
  const head = "text-lg font-bold text-paper";
  const link = "w-fit text-paper/85 no-underline transition-colors hover:text-thread";

  return <main data-no-translate className="story contact bg-paper font-[family-name:var(--font-sans)] text-ink">
    {/* Photo card: who to reach and how */}
    <section className="px-4 pt-6 pb-14 md:px-12">
      <div className="relative isolate mx-auto grid max-w-7xl items-center gap-10 overflow-hidden rounded-[2rem] px-5 py-8 md:p-12 lg:grid-cols-[1fr_1.1fr] lg:gap-12">
        <img src="/images/dony/factory-floor.webp" alt="" width="1600" height="1200" className="contact-zoom absolute inset-0 -z-20 size-full object-cover" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,#030723f2_0%,#06104Ad9_45%,#06104A80_100%)]" />

        <div className="flex flex-col">
          <p className="contact-rise w-fit rounded-full border border-paper/25 bg-paper/10 px-4 py-1.5 text-xs font-bold tracking-[.16em] text-thread uppercase backdrop-blur">{t.kicker}</p>
          <h1 className="contact-rise mt-6 text-[clamp(2.4rem,3.5vw,3.3rem)] leading-[1.1] font-extrabold tracking-[-.03em] whitespace-pre-line text-paper [animation-delay:.08s]">{t.title}</h1>
          <p className="contact-rise mt-5 max-w-lg text-lg leading-relaxed text-paper/80 [animation-delay:.16s]">{t.lead}</p>
          <div className="contact-rise mt-8 flex flex-wrap gap-3 [animation-delay:.24s]">
            <a href={`tel:${c.phones[0].number}`} className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-thread px-6 font-extrabold text-ink no-underline shadow-[0_0_40px_#FFF11055] transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_0_60px_#FFF11099]"><Phone /> {t.callNow}</a>
            <a href={c.zalo} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center rounded-full border border-paper/40 px-6 font-bold text-paper no-underline backdrop-blur transition-colors hover:border-thread hover:text-thread">{t.zalo}<span className="sr-only"> ({t.newTab})</span></a>
          </div>
        </div>

        <div className="contact-in grid gap-x-8 gap-y-7 self-center rounded-[1.5rem] border border-paper/15 bg-[#030723b3] p-5 backdrop-blur-md sm:grid-cols-2 md:p-8">
          <div className={info}>
            <h2 className={head}>{t.workshop}</h2>
            <address className="not-italic leading-relaxed">{c.address[l]}</address>
            <p>{c.hours[l]}</p>
          </div>
          <div className={info}>
            <h2 className={head}>{t.phone}</h2>
            <ul className="flex flex-col gap-1.5">{c.phones.map(p => <li key={p.number}><a href={`tel:${p.number}`} className={link}>{p.display}</a> <span className="block text-sm text-paper/60">{p.label[l]}</span></li>)}</ul>
          </div>
          <div className={info}>
            <h2 className={head}>{t.email}</h2>
            <ul className="flex flex-col gap-1.5">{c.emails.map(e => <li key={e.address}><a href={`mailto:${e.address}`} className={link}>{e.address}</a><span className="block text-sm text-paper/60">{e.label[l]}</span></li>)}</ul>
          </div>
          <div className={info}>
            <h2 className={head}>{t.website}</h2>
            <a href={c.website.href} target="_blank" rel="noreferrer" className={link}>{c.website.display}<span className="sr-only"> ({t.newTab})</span></a>
            <h2 className={`${head} mt-3`}>{t.follow}</h2>
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5">{c.social.map(s => <li key={s.name}><a href={s.href} target="_blank" rel="noreferrer" className={link}>{s.name}</a></li>)}</ul>
          </div>
        </div>
      </div>
    </section>

    {/* What to send so the quote comes back faster */}
    <section className="px-4 pb-16 md:px-12">
      <div className="mx-auto max-w-7xl rounded-[2rem] bg-mist px-5 py-8 md:p-10">
        <h2 className="text-2xl font-extrabold tracking-[-.02em]">{t.prepTitle}</h2>
        <ol className="mt-7 grid gap-5 lg:grid-cols-3">
          {t.prep.map(([h, p], i) => <li key={h} className="contact-step rounded-2xl bg-paper p-6">
            <span className="grid size-9 place-items-center rounded-full bg-dony text-sm font-extrabold text-paper">{i + 1}</span>
            <h3 className="mt-4 text-lg font-bold">{h}</h3>
            <p className="mt-1.5 leading-relaxed text-ink-muted">{p}</p>
          </li>)}
        </ol>
      </div>
    </section>
    {/* The workshop, with its address card */}
    <section className="px-4 pb-24 md:px-12">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <h2 className="text-[2.2rem] leading-tight font-extrabold tracking-[-.025em]">{t.visit}</h2>
          <p className="max-w-md text-ink-muted lg:text-right">{t.visitLead}</p>
        </div>
        <div className="relative overflow-hidden rounded-[2rem] border border-ink/10 bg-mist lg:h-[32rem]">
          {/* No map and no pin until the location is confirmed (S03-003): a neutral, district-level illustration. The
              district is a stitched patch west of the city centre, joined to it by a running thread. Not to scale. On small screens the card sits below and the small labels are hidden. */}
          <figure className="relative m-0 h-64 bg-[radial-gradient(60%_80%_at_40%_45%,#0B1A8A,#06104A_60%,#030723)] lg:absolute lg:inset-0 lg:h-auto">
            <svg viewBox="0 0 1280 512" role="img" aria-label={t.area.alt} preserveAspectRatio="xMidYMid slice" className="h-full w-[40rem] min-w-full max-w-none lg:w-full">
              <defs><pattern id="area-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#ffffff1f" /></pattern></defs>
              <rect width="1280" height="512" fill="url(#area-dots)" />
              {[90, 170, 250, 330].map(r => <circle key={r} cx="600" cy="220" r={r} fill="none" stroke="#ffffff1a" strokeDasharray="4 8" />)}
              <g className="area-patch">
                <path d="M188 300c22-46 92-64 146-50 50 13 92 4 112 34 22 32-6 74-40 96-38 25-98 30-146 18-50-12-92-52-72-98z" fill="#FFF1102e" />
                <path className="area-stitch" d="M188 300c22-46 92-64 146-50 50 13 92 4 112 34 22 32-6 74-40 96-38 25-98 30-146 18-50-12-92-52-72-98z" fill="none" stroke="#FFF110" strokeWidth="2.5" strokeDasharray="9 7" strokeLinecap="round" />
              </g>
              <path className="area-stitch" d="M600 220C530 232 490 266 452 288" fill="none" stroke="#FFF110" strokeOpacity=".8" strokeWidth="2" strokeDasharray="6 8" strokeLinecap="round" />
              <circle cx="600" cy="220" r="7" fill="#EEF0FA" /><circle cx="600" cy="220" r="15" fill="none" stroke="#EEF0FA66" />
              <text className="max-lg:hidden" x="626" y="214" fill="#EEF0FAcc" fontSize="16" fontWeight="600">{t.area.centre}</text>
              <text x="317" y="342" textAnchor="middle" fill="#FFF110" fontSize="34" fontWeight="800" letterSpacing="-1">{t.area.district}</text>
              <text className="max-lg:hidden" x="317" y="444" textAnchor="middle" fill="#EEF0FAd9" fontSize="15">{t.area.note}</text>
              <g transform="translate(64 64)" fill="none" stroke="#EEF0FA99" strokeWidth="2"><path d="M0 18 8 -6 16 18 8 12z" fill="#EEF0FA33" /><text x="3" y="40" fill="#EEF0FA99" stroke="none" fontSize="14" fontWeight="700">N</text></g>
            </svg>
            <figcaption className="absolute bottom-2 left-4 rounded-full bg-[#030723b3] px-4 py-1.5 text-xs text-paper/75 backdrop-blur lg:bottom-5 lg:left-6">{t.area.caption}</figcaption>
          </figure>
          <div className="contact-card relative overflow-hidden bg-paper lg:absolute lg:top-6 lg:right-6 lg:w-[24rem] lg:rounded-[1.5rem] lg:shadow-[0_30px_60px_-24px_#0B103088] lg:ring-1 lg:ring-ink/5">
            <div className="relative h-28">
              <img src="/images/dony/factory-floor.webp" alt="" width="1600" height="1200" loading="lazy" className="size-full object-cover" />
              <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,#06104A40,#06104Ae6)]" />
              <p className="absolute right-6 bottom-4 left-6 flex items-center gap-3 text-lg font-extrabold text-paper"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-thread text-ink"><Pin /></span>{t.place}</p>
            </div>
            <dl className="flex flex-col gap-3.5 px-6 pt-5 pb-5">
              <div><dt className="flex items-center gap-2 text-xs font-bold tracking-[.12em] text-ink-muted uppercase"><span className="text-dony"><Pin /></span>{t.addressLabel}</dt><dd className="mt-1 mb-0 ml-0 pl-7 leading-snug text-ink">{c.address[l]}</dd></div>
              <div><dt className="flex items-center gap-2 text-xs font-bold tracking-[.12em] text-ink-muted uppercase"><span className="text-dony"><Clock /></span>{t.hoursLabel}</dt><dd className="mt-1 mb-0 ml-0 pl-7 leading-snug text-ink">{c.hours[l]}</dd></div>
              <div><dt className="flex items-center gap-2 text-xs font-bold tracking-[.12em] text-ink-muted uppercase"><span className="text-dony"><Phone /></span>{t.phone}</dt><dd className="mt-1 mb-0 ml-0 pl-7 leading-snug text-ink">{c.phones[0].display} · {c.phones[0].label[l]}</dd></div>
            </dl>
            <div className="flex gap-2.5 border-t border-ink/10 px-6 py-4">
              <a href={`tel:${c.phones[0].number}`} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-thread px-5 text-sm font-bold text-ink no-underline transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_0_30px_#FFF11088]"><Phone /> {t.call}</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>;
}
