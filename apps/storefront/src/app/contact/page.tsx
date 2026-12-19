import "../home/story.css";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { LANG_COOKIE, toLang } from "@weavelink/auth/language";
import { contact } from "../home/content";
import { copy } from "../home/copy";
import { ContactForm } from "./contact-form";

// Contact page: one photo card with Dony's details and a short enquiry form, then the workshop on a live map.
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
    {/* Photo card: who to reach and how, with the enquiry form beside it */}
    <section className="px-12 pt-6 pb-14">
      <div className="relative isolate mx-auto grid max-w-7xl grid-cols-[1.05fr_1fr] gap-12 overflow-hidden rounded-[2rem] p-10">
        <img src="/images/dony/factory-floor.webp" alt="" width="1600" height="1200" className="contact-zoom absolute inset-0 -z-20 size-full object-cover" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,#030723f2_0%,#06104Ad9_45%,#06104A80_100%)]" />

        <div className="flex flex-col">
          <p className="contact-rise w-fit rounded-full border border-paper/25 bg-paper/10 px-4 py-1.5 text-xs font-bold tracking-[.16em] text-thread uppercase backdrop-blur">{t.kicker}</p>
          <h1 className="contact-rise mt-6 text-[clamp(2.4rem,3.5vw,3.3rem)] leading-[1.1] font-extrabold tracking-[-.03em] whitespace-pre-line text-paper [animation-delay:.08s]">{t.title}</h1>
          <p className="contact-rise mt-5 max-w-lg text-lg leading-relaxed text-paper/80 [animation-delay:.16s]">{t.lead}</p>

          <div className="contact-rise mt-auto grid grid-cols-[1fr_1.15fr] gap-x-10 gap-y-7 pt-10 [animation-delay:.24s]">
            <div className={info}>
              <h2 className={head}>{t.workshop}</h2>
              <address className="not-italic leading-relaxed">{c.address[l]}</address>
              <p>{c.hours[l]}</p>
            </div>
            <div className={info}>
              <h2 className={head}>{t.follow}</h2>
              <ul className="flex flex-col gap-1.5">{c.social.map(s => <li key={s.name}><a href={s.href} target="_blank" rel="noreferrer" className={link}>{s.name}</a></li>)}</ul>
            </div>
            <div className={info}>
              <h2 className={head}>{t.email}</h2>
              <ul className="flex flex-col gap-1.5">{c.emails.map(e => <li key={e.address}><a href={`mailto:${e.address}`} className={link}>{e.address}</a><span className="block text-sm text-paper/60">{e.label[l]}</span></li>)}</ul>
            </div>
            <div className={info}>
              <h2 className={head}>{t.phone}</h2>
              <ul className="flex flex-col gap-1.5">{c.phones.map(p => <li key={p.number}><a href={`tel:${p.number}`} className={link}>{p.display}</a> <span className="text-sm whitespace-nowrap text-paper/60">· {p.label[l]}</span></li>)}</ul>
            </div>
          </div>
        </div>

        <div className="contact-in self-start rounded-[1.5rem] bg-paper p-7 shadow-[0_40px_80px_-30px_#030723]">
          <h2 className="text-2xl font-extrabold tracking-[-.02em]">{t.formTitle}</h2>
          <p className="mt-1.5 mb-5 text-[15px] leading-relaxed text-ink-muted">{t.formLead}</p>
          <ContactForm lang={l} uniformEmail={c.emails[0].address} exportEmail={c.emails[1].address} zalo={c.zalo} />
        </div>
      </div>
    </section>

    {/* What to send so the quote comes back faster */}
    <section className="px-12 pb-16">
      <div className="mx-auto max-w-7xl rounded-[2rem] bg-mist p-10">
        <h2 className="text-2xl font-extrabold tracking-[-.02em]">{t.prepTitle}</h2>
        <ol className="mt-7 grid grid-cols-3 gap-5">
          {t.prep.map(([h, p], i) => <li key={h} className="contact-step rounded-2xl bg-paper p-6">
            <span className="grid size-9 place-items-center rounded-full bg-dony text-sm font-extrabold text-paper">{i + 1}</span>
            <h3 className="mt-4 text-lg font-bold">{h}</h3>
            <p className="mt-1.5 leading-relaxed text-ink-muted">{p}</p>
          </li>)}
        </ol>
      </div>
    </section>
    {/* The workshop on a live map, with its address card */}
    <section className="px-12 pb-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex items-end justify-between gap-8">
          <h2 className="text-[2.2rem] leading-tight font-extrabold tracking-[-.025em]">{t.visit}</h2>
          <p className="max-w-md text-right text-ink-muted">{t.visitLead}</p>
        </div>
        <div className="relative h-[32rem] overflow-hidden rounded-[2rem] border border-ink/10 bg-mist">
          <iframe title={t.mapTitle} src={`https://www.google.com/maps?q=${encodeURIComponent(c.mapQuery)}&z=16&hl=${l}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="absolute inset-0 size-full border-0 [filter:grayscale(1)_contrast(1.05)_brightness(1.02)]" />
          <div className="contact-card absolute top-6 right-6 w-[24rem] overflow-hidden rounded-[1.5rem] bg-paper shadow-[0_30px_60px_-24px_#0B103088] ring-1 ring-ink/5">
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
              <a href={c.map} target="_blank" rel="noopener noreferrer" className="group inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-thread px-5 text-sm font-bold text-ink no-underline transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-10px_#B8AE00]">{t.directions} <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span><span className="sr-only"> ({t.newTab})</span></a>
              <a href={`tel:${c.phones[0].number}`} className="inline-flex min-h-11 items-center justify-center rounded-full border border-ink/15 px-5 text-sm font-bold text-ink no-underline transition-colors hover:border-dony hover:text-dony">{t.call}</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>;
}
