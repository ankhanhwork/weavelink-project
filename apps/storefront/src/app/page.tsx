import "./home/story.css";
import { Fragment } from "react";
import { awards, belief, clients, contact, factorySource, floors, partners, PENDING, rating, reviews } from "./home/content";
import { OutfitDisplay } from "./home/outfit-display";
import { ReviewField } from "./home/review-field";
import { StoryMotion } from "./home/story-motion";
import { UniformMaker } from "./home/story-ui";

// Concept A "One Thread", second pass. Dark Dony-blue gradients, a real 360° garment display, chapters pinned as
// scroll-driven scenes, and torn-fabric transitions between chapters. Photos: garment.dony.vn, used with Dony's permission.
const Words = ({ text }: { text: string }) => <>{text.split(" ").map((w, i) => <span key={i} className="inline-block overflow-hidden pb-[.12em] align-bottom"><span className="w inline-block">{w}&nbsp;</span></span>)}</>;
const Chapter = ({ n, name, dark }: { n: string; name: string; dark?: boolean }) => <p data-reveal className={`flex items-center gap-3 text-xs font-extrabold uppercase tracking-[.2em] ${dark ? "text-thread" : "text-dony"}`}><span className={`grid size-9 place-items-center rounded-full border-2 ${dark ? "border-thread" : "border-dony"}`}>{n}</span>{name}</p>;
const Source = ({ href, dark }: { href: string; dark?: boolean }) => <a href={href} target="_blank" rel="noreferrer" className={`text-xs underline underline-offset-4 ${dark ? "text-paper/75 hover:text-thread" : "text-ink-muted hover:text-dony"}`}>Source: {new URL(href).hostname.replace("www.", "")}</a>;
const Pending = () => <mark className="rounded bg-thread px-1.5 py-0.5 text-[.7rem] font-bold text-ink">{PENDING}</mark>;
const pendingText = (s: string) => s.includes(PENDING) ? <>{s.replace(PENDING, "").trim()} <Pending /></> : s;

/** Highlights key phrases: a glowing yellow word over a marker stroke that sweeps in. */
const Hl = ({ text, keys }: { text: string; keys: string[] }) => {
  const parts = text.split(new RegExp(`(${keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "i"));
  return <>{parts.map((p, i) => keys.some(k => k.toLowerCase() === p.toLowerCase())
    ? <span key={i} className="key relative isolate inline-block"><span aria-hidden="true" className="key-hl absolute inset-x-[-.08em] bottom-[.06em] -z-10 h-[.4em] origin-left rounded-sm bg-dony" /><span className="glow">{p}</span></span>
    : <Fragment key={i}>{p}</Fragment>)}</>;
};

/** Torn-fabric chapter break: the previous colour is ripped away upwards and the chapter's photo develops from grey to colour. */
const edge = (() => { let s = 7, d = "M0 0V40"; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280; for (let x = 0; x <= 1200; x += 14) d += `L${x} ${30 + r() * 44 - (x % 98 < 14 ? 20 : 0)}`; return d + "L1200 0Z"; })();
const fibres = Array.from({ length: 46 }, (_, i) => { const x = (i * 263) % 1200, y = 40 + ((i * 37) % 30); return `M${x} ${y}q${(i % 5) - 2} ${8 + (i % 7) * 3} ${(i % 9) - 4} ${16 + (i % 6) * 4}`; }).join("");
function Tear({ n, title, line, photo, alt, paper }: { n: string; title: string; line: string; photo: string; alt: string; paper: string }) {
  return <section data-tear className="tear relative h-[190svh]">
    <div className="sticky top-0 h-svh overflow-hidden bg-abyss">
      <img data-tear-img src={photo} alt={alt} width="1600" height="1200" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
      <img data-tear-grey src={photo} alt="" aria-hidden="true" width="1600" height="1200" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover [filter:grayscale(1)_contrast(1.6)_brightness(.6)]" />
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,#03072333,#030723cc_85%)]" />
      <div data-tear-title className="absolute inset-x-0 bottom-[10%] px-6 text-paper md:px-12">
        <p className="mb-3 font-mono text-sm text-thread">{n}</p>
        <h2 className="text-[clamp(3.2rem,11vw,10rem)] leading-[.88] font-extrabold tracking-[-.055em]">{title}</h2>
        <p className="mt-5 max-w-xl text-lg text-paper/85">{line}</p>
      </div>
      <div data-tear-paper aria-hidden="true" className="tear-paper absolute inset-0" style={{ background: paper }}>
        <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="absolute top-full left-0 h-[clamp(3rem,9vw,7rem)] w-full"><path d={edge} fill={paper} /><path d={fibres} stroke={paper} strokeWidth="1.4" fill="none" opacity=".9" /></svg>
      </div>
    </div>
  </section>;
}

const scenes = [
  { tag: "Mission", photo: "/images/dony/sport-tees.webp", alt: "Red and navy sports tees sewn by Dony laid out on a table", text: belief.mission, keys: ["greatest benefit", "customers", "employees", "society"], chips: [["emb-ecole", "La Petite École"], ["emb-gas", "Gas Năng Lượng Xanh"]] },
  { tag: "Our promise", photo: "/images/dony/workwear-stack.webp", alt: "Stacks of finished blue workwear jackets in the Dony workshop", text: belief.promise.map(p => `${p}.`).join(" "), keys: belief.promise, chips: [["emb-steel", "Steel company workwear"], ["emb-hoodie", "Hoodies for France"]] },
  { tag: "Vision", photo: "/images/dony/hoodies-rack.webp", alt: "Black hoodies with embroidered logos hanging on a rack, made by Dony for a client in France", text: belief.vision, keys: ["number one", "customer satisfaction", "employee welfare"], chips: [["emb-laurel", "Gold laurel crest"], ["emb-chivago", "Chivago"]] },
  { tag: "Where we are heading", photo: "/images/dony/trade-fair.webp", alt: "Dony's stand at the VIDEX Cambodia 2026 trade fair", text: `${belief.direction.join(", ")}.`, keys: belief.direction, chips: [["emb-vietcombank", "Vietcombank"], ["emb-ben-thanh", "Bến Thành Restaurant"]] },
] as const;

const order = "Example order: 120 navy polos, our logo embroidered on the chest.";
const steps = [...floors].reverse();
const badges = [
  { src: "emb-ben-thanh", fact: "12 embroidery machines", x: "-13%", y: "-6%", r: -6 },
  { src: "emb-laurel", fact: "100+ garment workers", x: "90%", y: "-4%", r: 5 },
  { src: "emb-vietcombank", fact: "4 production lines", x: "92%", y: "66%", r: 7 },
  { src: "emb-gas", fact: "From 30 pieces", x: "-14%", y: "78%", r: -4 },
];

export default function Home() {
  return <main className="story font-[family-name:var(--font-sans)] text-ink">
    <StoryMotion />
    <div aria-hidden="true" className="pointer-events-none fixed top-0 left-2 z-40 h-svh w-[3px] bg-paper/10 md:left-5"><div className="story-progress size-full rounded-full bg-thread shadow-[0_0_12px_#FFF110]" /></div>

    {/* HERO — a real 360° garment on a lit turntable */}
    <section className="bg-deep grain relative isolate overflow-hidden text-paper">
      <svg aria-hidden="true" viewBox="0 0 1440 120" preserveAspectRatio="none" className="absolute inset-x-0 bottom-4 -z-10 h-24 w-full"><path pathLength={1} className="hero-draw" d="M-20 70C240 20 420 110 720 60s520-40 740 10" fill="none" stroke="#FFF110" strokeWidth="2.5" strokeLinecap="round" /></svg>
      <div className="mx-auto grid min-h-[calc(100svh-5rem)] max-w-7xl items-center gap-10 px-6 py-16 md:px-12 lg:grid-cols-[1fr_1.05fr]">
        <div className="flex flex-col gap-7">
          <p className="w-fit rounded-full border border-paper/20 bg-paper/5 px-4 py-2 text-xs font-bold uppercase tracking-[.2em] text-paper/90 backdrop-blur">Dony × WeaveLink · Uniform factory · Ho Chi Minh City</p>
          <h1 className="text-[clamp(3.2rem,8.4vw,7.6rem)] leading-[.9] font-extrabold tracking-[-.055em]">
            <span className="block overflow-hidden pb-2"><span className="rise block">One thread.</span></span>
            <span className="block overflow-hidden pb-3"><span className="rise block [animation-delay:.12s]">Every <span className="glow-strong">uniform.</span></span></span>
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-paper/85">From a workshop in Bình Chánh, Dony sews uniforms for gyms, taxis, resorts and factories. Turn the garment, pick a colour, then design your own team's uniform in WeaveLink.</p>
          <div className="flex flex-wrap gap-3">
            <a href="/catalog" className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-thread px-6 font-extrabold text-ink no-underline shadow-[0_0_40px_#FFF11055] transition-[transform,box-shadow] hover:-translate-y-1 hover:shadow-[0_0_60px_#FFF11088] active:scale-95">Design your uniform <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></a>
            <a href="#find-us" className="inline-flex min-h-12 items-center rounded-full border border-paper/40 px-6 font-bold text-paper no-underline backdrop-blur transition-colors hover:border-thread hover:text-thread">Talk to the factory</a>
          </div>
          <dl className="grid max-w-lg grid-cols-3 gap-4 border-t border-paper/15 pt-6">
            {[["100+", "garment workers"], ["4", "production lines"], ["30", "pieces minimum"]].map(([v, l]) => <div key={l}><dt className="sr-only">{l}</dt><dd className="text-3xl font-extrabold text-paper">{v}</dd><dd aria-hidden="true" className="text-xs text-paper/75">{l}</dd></div>)}
          </dl>
        </div>
        <OutfitDisplay />
      </div>
    </section>

    <Tear n="01" title="What we believe" line="Four ideas that decide how every Dony order is cut, sewn and delivered." photo="/images/dony/workshop-folding.webp" alt="A Dony worker in a yellow company shirt folding finished red tees in the workshop" paper="#06104A" />

    {/* 01 BELIEF — pinned scenes, one idea per screen */}
    <section aria-label="What we believe" className="bg-abyss text-paper">
      <div data-scenes className="scenes">
        {scenes.map((s, i) => <article data-scene key={s.tag} className="scene relative isolate flex min-h-svh items-center overflow-hidden px-6 py-24 md:px-12">
          <img data-scene-img src={s.photo} alt={s.alt} width="1600" height="1200" loading="lazy" decoding="async" className="absolute inset-0 -z-20 size-full object-cover opacity-40" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(70%_80%_at_20%_50%,#030723ee,#030723aa_60%,#0307234d)]" />
          <div className="mx-auto w-full max-w-6xl">
            <div data-scene-copy className="flex max-w-4xl flex-col gap-6">
              <p className="flex items-center gap-3 font-mono text-sm text-thread"><span>0{i + 1} / 0{scenes.length}</span><span className="h-px w-10 bg-thread" />{s.tag}</p>
              <p className="text-[clamp(2rem,5vw,4.4rem)] leading-[1.06] font-extrabold tracking-[-.035em]"><Hl text={s.text} keys={[...s.keys]} /></p>
              {i === 2 && <p className="text-paper/80">Core values: <strong className="text-paper">{belief.values.join(" · ")}</strong></p>}
              <p><Source href={i === 3 ? belief.directionSource : belief.source} dark /></p>
            </div>
          </div>
          {s.chips.map(([c, label], j) => <figure key={c} data-float aria-hidden="true" className={`absolute hidden w-[clamp(8rem,15vw,13rem)] md:block ${j ? "right-[6%] bottom-[12%]" : "top-[14%] right-[18%]"}`}>
            <div className="float overflow-hidden rounded-2xl border border-paper/20 shadow-[0_30px_60px_-20px_#000,0_0_50px_#0000FE55]" style={{ animationDelay: `${j * -2.2}s` }}><img src={`/images/dony/${c}.webp`} alt="" width="600" height="600" loading="lazy" className="aspect-square h-auto w-full object-cover" /></div>
            <figcaption className="mt-2 text-xs font-bold text-paper/75">{label}</figcaption>
          </figure>)}
        </article>)}
      </div>
    </section>

    <Tear n="02" title="Inside the factory" line="Cut, sewn and printed under one roof in Bình Chánh." photo="/images/dony/factory-floor.webp" alt="The Dony factory floor with workers packing blue uniforms" paper="#030723" />

    {/* 02 FACTORY — an order becomes a workflow, step by step */}
    <section className="on-paper bg-mist">
      <div data-flow className="flow mx-auto grid min-h-svh max-w-7xl items-center gap-10 px-6 py-20 md:px-12 lg:grid-cols-[.8fr_1.2fr]">
        <div className="flex flex-col gap-6">
          <Chapter n="02" name="Inside the factory" />
          <h2 className="text-[clamp(2rem,4vw,3.4rem)] leading-[1.05] font-extrabold tracking-[-.03em]">Your order never leaves Dony's hands.</h2>
          <p className="text-lg leading-relaxed text-ink-muted">Our own workshops handle every step, from the first cut to the final check, so one team answers for the whole order.</p>
          <p><Source href={factorySource} /></p>
        </div>
        <div className="relative mx-auto w-full max-w-xl">
          <div className="rounded-3xl border border-ink/10 bg-paper/70 p-5 shadow-[0_40px_80px_-40px_#0B103066] [background-image:radial-gradient(#0B103022_1px,transparent_1px)] [background-size:18px_18px] md:p-8">
            <div data-order className="mx-auto max-w-md rounded-2xl bg-paper p-4 shadow-[0_10px_30px_-12px_#0B103055]">
              <p className="text-sm text-ink"><span className="sr-only">{order}</span>{order.split("").map((c, i) => <span key={i} aria-hidden="true" className="ch">{c}</span>)}</p>
              <p className="mt-3 flex items-center justify-end gap-2 text-xs text-ink-muted"><span>WeaveLink</span><span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-dony text-paper">↑</span></p>
            </div>
            <ol data-workflow className="relative mx-auto mt-6 flex max-w-md flex-col gap-3 rounded-2xl bg-[linear-gradient(135deg,#E8EBFF,#F3EEFF_50%,#FFFBD6)] p-4">
              {steps.map((f, i) => <li data-node key={f.id} className="relative rounded-xl shadow-sm">
                <span data-node-glow aria-hidden="true" className="node-glow pointer-events-none absolute -inset-[3px] rounded-[.9rem]" />
                <div className="relative flex items-start gap-3 rounded-xl bg-paper p-4">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-dony to-midnight text-sm font-extrabold text-thread">{i + 1}</span>
                  <div><h3 className="font-extrabold">{f.name}</h3><p className="text-sm text-ink-muted">{f.facts.join(" · ")}</p></div>
                </div>
              </li>)}
            </ol>
          </div>
          {badges.map(b => <figure data-badge key={b.src} className="absolute z-10 hidden w-[clamp(5.5rem,9vw,7.5rem)] sm:block" style={{ left: b.x, top: b.y, rotate: `${b.r}deg` }}>
            <div className="float overflow-hidden rounded-2xl border-4 border-paper shadow-[0_20px_40px_-16px_#0B103088]"><img src={`/images/dony/${b.src}.webp`} alt="" width="600" height="600" loading="lazy" className="aspect-square h-auto w-full object-cover" /></div>
            <figcaption className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold whitespace-nowrap text-thread">{b.fact}</figcaption>
          </figure>)}
        </div>
      </div>
    </section>

    <Tear n="03" title="Who we sew for" line="Gyms, taxis, resorts, restaurants and factories wear Dony." photo="/images/dony/jerseys-rack.webp" alt="A rack of blue sports jerseys made by Dony" paper="#EEF0FA" />

    {/* 03 BRANDS — one index of every team, partners first */}
    <section className="bg-deep grain relative px-6 py-24 text-paper md:px-12 md:py-32">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <Chapter n="03" name="Who we sew for" dark />
        <h2 data-words className="max-w-3xl text-[clamp(2rem,4vw,3.4rem)] leading-[1.05] font-extrabold tracking-[-.03em]"><Words text="One thread, many teams." /></h2>
        <ul data-rows className="border-b border-paper/15">
          {[...partners.map(b => ({ ...b, now: true })), ...clients.map(b => ({ ...b, now: false }))].map(b => <li key={b.name} className="border-t border-paper/15">
            <a href={b.source} target="_blank" rel="noreferrer" className="group relative grid gap-1 py-5 text-paper no-underline md:grid-cols-[1fr_auto] md:items-baseline md:gap-8">
              <span className="text-[clamp(1.6rem,4vw,3rem)] leading-none font-extrabold tracking-[-.03em] transition-[transform,color] duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:translate-x-3 group-hover:text-thread">{b.name}{b.now && <span className="ml-3 align-middle text-xs font-bold tracking-[.18em] text-thread uppercase">Partner today</span>}</span>
              <span className="text-sm text-paper/75">{b.work}{b.note && <> · {pendingText(b.note)}</>}</span>
              <span aria-hidden="true" className="absolute bottom-0 left-0 h-[2px] w-full origin-left scale-x-0 bg-thread shadow-[0_0_12px_#FFF110] transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-x-100" />
            </a>
          </li>)}
        </ul>
        <p className="text-xs text-paper/75">Names come from Dony's own project posts. Brand logos are shown once Dony supplies approved files <Pending /></p>
      </div>
    </section>

    {/* 04 RECOGNITION — Dony's own photos of the certificates */}
    <section className="on-paper relative bg-paper px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <Chapter n="04" name="Recognition" />
        <h2 data-words className="max-w-3xl text-[clamp(2rem,4vw,3.4rem)] leading-[1.05] font-extrabold tracking-[-.03em]"><Words text="Thanked for standing with the community." /></h2>
        <div className="grid items-start gap-12 md:grid-cols-2">
          {awards.map(a => <article key={a.title} className="flex flex-col gap-5">
            <div data-reveal className="overflow-hidden rounded-xl bg-mist"><img data-zoom src={a.image} alt={a.alt} width={a.width} height={a.height} loading="lazy" decoding="async" className="aspect-[4/3] h-auto w-full object-cover object-top" /></div>
            <div data-reveal className="flex flex-col gap-2">
              <h3 className="text-2xl font-extrabold tracking-[-.02em]">{a.title}</h3>
              <p className="font-semibold text-dony">{a.by} · {a.year === PENDING ? <Pending /> : a.year}</p>
              <p className="text-ink-muted">{a.reason}</p>
              <p className="text-sm"><Source href={a.source} /> · photo by Dony</p>
            </div>
          </article>)}
        </div>
      </div>
    </section>

    {/* 05 VOICES — a field of reviews; the one in focus comes forward and glows */}
    <section className="on-paper bg-mist px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-col gap-4">
            <Chapter n="05" name="What customers say" />
            <h2 data-words className="text-[clamp(2rem,4vw,3.4rem)] leading-[1.05] font-extrabold tracking-[-.03em]"><Words text="Heard on the factory floor." /></h2>
          </div>
          <div className="flex items-center gap-5">
            <p className="text-[clamp(4rem,8vw,6.5rem)] leading-none font-extrabold tracking-[-.05em] text-dony"><span data-count={rating.score}>{rating.score}</span><span className="sr-only"> out of 5</span></p>
            <div><p className="text-xl text-thread-ink" aria-hidden="true">★★★★★</p><p><strong>{rating.count} reviews</strong> on Google Maps · <a href={rating.source} target="_blank" rel="noreferrer" className="text-dony underline underline-offset-4">Read them</a></p><p className="text-sm text-ink-muted">Facebook reviews are not counted yet <Pending /></p></div>
          </div>
        </div>
        <ReviewField reviews={reviews} />
      </div>
    </section>

    {/* 06 FIND US — the thread pins the workshop */}
    <section id="find-us" className="bg-deep grain relative overflow-hidden px-6 py-24 text-paper md:px-12 md:py-32">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1fr_1fr]">
        <div className="flex flex-col gap-6">
          <Chapter n="06" name="Find us" dark />
          <h2 data-words className="text-[clamp(2rem,4vw,3.4rem)] leading-[1.05] font-extrabold tracking-[-.03em]"><Words text="Come and see the thread in person." /></h2>
          <address data-reveal className="text-lg not-italic">{contact.address}</address>
          <ul data-reveal className="grid gap-3 sm:grid-cols-2">
            {contact.phones.map(p => <li key={p.number}><a href={`tel:${p.number}`} className="flex min-h-16 flex-col justify-center rounded-xl border border-paper/10 bg-paper/5 px-4 py-3 text-paper no-underline backdrop-blur transition-[transform,background-color,border-color] hover:-translate-y-1 hover:border-thread/60 hover:bg-paper/10"><span className="text-xs text-paper/75">{p.label}</span><strong className="text-xl">{p.display}</strong></a></li>)}
            {contact.emails.map(e => <li key={e}><a href={`mailto:${e}`} className="flex min-h-16 flex-col justify-center rounded-xl border border-paper/10 bg-paper/5 px-4 py-3 text-paper no-underline backdrop-blur transition-[transform,background-color,border-color] hover:-translate-y-1 hover:border-thread/60 hover:bg-paper/10"><span className="text-xs text-paper/75">{e.startsWith("info") ? "Export enquiries" : "Uniform orders"}</span><strong>{e}</strong></a></li>)}
          </ul>
          <p data-reveal className="text-sm text-paper/80">Hours: {pendingText(contact.hours)} · {contact.sites.join(" · ")} · <Source href={contact.source} dark /></p>
        </div>
        <a href={contact.map} target="_blank" rel="noreferrer" className="group relative block aspect-square w-full max-w-md justify-self-center no-underline">
          <svg viewBox="0 0 400 400" aria-hidden="true" className="size-full">
            {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M0 ${40 + i * 40}H400M${40 + i * 40} 0V400`} stroke="#ffffff1a" />)}
            <path d="M0 260C80 240 120 300 200 280s120-80 200-60" stroke="#ffffff33" strokeWidth="14" fill="none" />
            <path data-draw d="M20 380C80 300 60 220 140 200s60-60 60-90" stroke="#FFF110" strokeWidth="5" strokeLinecap="round" fill="none" />
            <path d="M200 40c-24 0-42 18-42 41 0 31 42 69 42 69s42-38 42-69c0-23-18-41-42-41z" fill="#FFF110" className="origin-[200px_150px] transition-transform group-hover:-translate-y-2" /><circle cx="200" cy="82" r="14" fill="#06104A" />
          </svg>
          <span aria-hidden="true" className="pin-ring pointer-events-none absolute top-[27.5%] left-1/2 -ml-[4.5%] -mt-[4.5%] size-[9%] rounded-full border-[3px] border-thread" />
          <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-paper px-4 py-2 text-sm font-bold whitespace-nowrap text-dony shadow-lg">Open in Google Maps ↗</span>
        </a>
      </div>
    </section>

    {/* 07 MAKE YOURS — the thread becomes the visitor's uniform */}
    <section className="grain relative isolate overflow-hidden bg-abyss px-6 py-24 text-paper md:px-12 md:py-32">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(70%_60%_at_15%_0%,#0000FE77,transparent_70%),radial-gradient(50%_50%_at_100%_100%,#FFF11022,transparent_70%)]" />
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
        <div className="flex flex-col gap-6">
          <Chapter n="07" name="Make yours" dark />
          <h2 data-words className="text-[clamp(2.4rem,5vw,4.4rem)] leading-[1] font-extrabold tracking-[-.04em]"><Words text="Your team is next on the thread." /></h2>
          <p data-reveal className="text-lg leading-relaxed text-paper/85">Pick a garment base in WeaveLink, add your logo and colours, approve the digital mockup and a physical sample. Dony sews the rest, from 30 pieces.</p>
          <div data-reveal className="flex flex-wrap gap-3">
            <a href="/catalog" className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-thread px-6 font-extrabold text-ink no-underline shadow-[0_0_40px_#FFF11055] transition-[transform,box-shadow] hover:-translate-y-1 hover:shadow-[0_0_60px_#FFF11088] active:scale-95">Start designing in WeaveLink <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></a>
            <a href="/design-requests/new" className="inline-flex min-h-12 items-center rounded-full border border-paper/40 px-6 font-bold text-paper no-underline transition-colors hover:border-thread hover:text-thread">Ask Dony to design it</a>
          </div>
        </div>
        <div data-reveal className="rounded-3xl border border-paper/15 bg-paper/5 p-6 backdrop-blur-sm md:p-10"><UniformMaker /></div>
      </div>
    </section>
  </main>;
}
