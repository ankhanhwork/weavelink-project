import "./home/story.css";
import { awards, belief, clients, contact, factorySource, floors, garments, partners, PENDING, rating, reviews } from "./home/content";
import { StoryMotion } from "./home/story-motion";
import { UniformMaker } from "./home/story-ui";

// Concept A "One Thread": a yellow thread from the Dony logo leads the visitor from belief to factory,
// brands, awards, reviews and contact, and is finally sewn into the visitor's own uniform in WeaveLink.
const Words = ({ text }: { text: string }) => <>{text.split(" ").map((w, i) => <span key={i} className="inline-block overflow-hidden pb-[.12em] align-bottom"><span className="w inline-block">{w}&nbsp;</span></span>)}</>;
const Chapter = ({ n, name, dark }: { n: string; name: string; dark?: boolean }) => <p data-reveal className={`flex items-center gap-3 text-xs font-extrabold uppercase tracking-[.2em] ${dark ? "text-thread" : "text-dony"}`}><span className={`grid size-9 place-items-center rounded-full border-2 ${dark ? "border-thread" : "border-dony"}`}>{n}</span>{name}</p>;
const Source = ({ href, dark }: { href: string; dark?: boolean }) => <a href={href} target="_blank" rel="noreferrer" className={`text-xs underline underline-offset-4 ${dark ? "text-paper/70 hover:text-thread" : "text-ink-muted hover:text-dony"}`}>Source: {new URL(href).hostname.replace("www.", "")}</a>;
const Pending = () => <mark className="rounded bg-thread px-1.5 py-0.5 text-[.7rem] font-bold text-ink">{PENDING}</mark>;
const pendingText = (s: string) => s.includes(PENDING) ? <>{s.replace(PENDING, "").trim()} <Pending /></> : s;

export default function Home() {
  return <main className="story font-[family-name:var(--font-sans)] text-ink">
    <StoryMotion />
    <div aria-hidden="true" className="pointer-events-none fixed top-0 left-2 z-40 h-svh w-[3px] bg-dony/10 md:left-5"><div className="story-progress size-full rounded-full bg-thread shadow-[0_0_10px_#FFF110,0_0_0_1px_#0000FE55]" /></div>

    {/* HERO — the thread is introduced */}
    <section className="relative isolate overflow-hidden bg-dony text-paper">
      <svg aria-hidden="true" viewBox="0 0 1440 120" preserveAspectRatio="none" className="absolute inset-x-0 bottom-6 -z-10 h-24 w-full"><path pathLength={1} className="hero-draw" d="M-20 70C240 20 420 110 720 60s520-40 740 10" fill="none" stroke="#FFF110" strokeWidth="3" strokeLinecap="round" /></svg>
      <div className="mx-auto grid min-h-[calc(100svh-5rem)] max-w-7xl items-center gap-10 px-6 py-16 md:px-12 lg:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col gap-6">
          <p className="text-xs font-extrabold uppercase tracking-[.22em] text-thread">Dony × WeaveLink · Uniform factory · Ho Chi Minh City</p>
          <h1 className="text-[clamp(3rem,8vw,7rem)] leading-[.92] font-extrabold tracking-[-.05em]">
            <span className="block overflow-hidden pb-2"><span className="rise block">One thread.</span></span>
            <span className="block overflow-hidden pb-2"><span className="rise block text-thread [animation-delay:.15s]">Every uniform.</span></span>
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-paper/90">From a workshop in Bình Chánh, Dony sews uniforms for gyms, taxis, resorts and factories. Follow the yellow thread to see how we work, then design your own team's uniform in WeaveLink.</p>
          <div className="flex flex-wrap gap-3">
            <a href="/catalog" className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-thread px-6 font-extrabold text-dony no-underline transition-transform hover:-translate-y-1 active:scale-95">Design your uniform <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></a>
            <a href="#find-us" className="inline-flex min-h-12 items-center rounded-full border-2 border-paper/60 px-6 font-bold text-paper no-underline transition-colors hover:border-thread hover:text-thread">Talk to the factory</a>
          </div>
        </div>
        <figure data-parallax="-10" className="relative mx-auto w-[min(86vw,28rem)]">
          <ul aria-label="Garments Dony sews" className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-[#E9EBFF] shadow-[0_60px_120px_-40px_#00000099]">
            {garments.map((g, i) => <li key={g.src} className="cycle absolute inset-0" style={{ animationDelay: `${i * 3 - .8}s` }}>
              <img src={g.src} alt={g.label} width="560" height="700" className="size-full object-contain p-8" fetchPriority={i === 0 ? "high" : "low"} loading={i === 0 ? "eager" : "lazy"} />
              <span aria-hidden="true" className="absolute bottom-5 left-6 text-sm font-bold text-ink"><span className="text-dony">{String(i + 1).padStart(2, "0")}</span> / {String(garments.length).padStart(2, "0")} · {g.label}</span>
            </li>)}
          </ul>
          <figcaption className="mt-4 flex items-center justify-between text-xs font-bold uppercase tracking-[.18em] text-paper/80"><span>Sewn in Bình Chánh</span><span className="text-thread">From 30 pieces</span></figcaption>
        </figure>
      </div>
    </section>

    {/* 01 BELIEF — vision, mission, direction (quoted from dony.vn) */}
    <section className="on-paper relative bg-paper px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto flex max-w-6xl flex-col gap-12">
        <Chapter n="01" name="What we believe" />
        <blockquote className="flex flex-col gap-5">
          <p data-words className="text-[clamp(1.9rem,4.4vw,3.6rem)] leading-[1.08] font-extrabold tracking-[-.03em]"><Words text={belief.mission} /></p>
          <footer className="text-sm text-ink-muted">Dony's mission · <Source href={belief.source} /></footer>
        </blockquote>
        <ul className="grid gap-4 md:grid-cols-3">
          {belief.promise.map((p, i) => <li data-reveal key={p} className="group relative overflow-hidden rounded-md bg-dony p-6 text-paper transition-transform hover:-translate-y-1">
            <span className="text-sm font-bold text-thread">0{i + 1}</span><p className="mt-2 text-3xl font-extrabold">{p}</p>
            <span aria-hidden="true" className="absolute bottom-0 left-0 h-1.5 w-full origin-left scale-x-0 bg-thread transition-transform duration-500 group-hover:scale-x-100" />
          </li>)}
        </ul>
        <div className="grid gap-10 md:grid-cols-2">
          <div data-reveal className="flex flex-col gap-3"><h2 className="text-sm font-extrabold uppercase tracking-[.18em] text-dony">Vision</h2><p className="text-xl leading-relaxed">{belief.vision}</p><p className="text-sm text-ink-muted">Core values: <strong className="text-ink">{belief.values.join(" · ")}</strong></p></div>
          <div data-reveal className="flex flex-col gap-3"><h2 className="text-sm font-extrabold uppercase tracking-[.18em] text-dony">Where we are heading</h2>
            <ol className="grid gap-2">{belief.direction.map((d, i) => <li key={d} className="flex items-center gap-3 border-b border-ink/10 py-2 text-lg transition-transform hover:translate-x-1"><span className="font-mono text-sm text-thread-ink">{String(i + 1).padStart(2, "0")}</span>{d}</li>)}</ol>
            <Source href={belief.directionSource} />
          </div>
        </div>
      </div>
    </section>

    {/* 02 FACTORY — the thread runs down the order of work */}
    <section className="on-paper bg-paper-alt px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.15fr]">
        <div className="flex flex-col gap-6 lg:sticky lg:top-28 lg:self-start">
          <Chapter n="02" name="Inside the factory" />
          <h2 data-words className="text-[clamp(2rem,4vw,3.4rem)] leading-[1.05] font-extrabold tracking-[-.03em]"><Words text="Cut, sewn and printed under one roof." /></h2>
          <p data-reveal className="text-lg leading-relaxed text-ink-muted">Our own workshops handle every step, so your order never leaves Dony's hands between the first cut and the final check.</p>
          <Source href={factorySource} />
        </div>
        <ol data-steps className="relative flex flex-col">
          <span aria-hidden="true" className="absolute top-0 bottom-0 left-[1.15rem] w-[2px] bg-ink/10"><span data-fill className="block size-full origin-top bg-dony" /></span>
          {[...floors].reverse().map((f, i) => <li data-step key={f.id} className="relative flex min-h-[38vh] gap-8 pb-16 last:min-h-0 last:pb-0">
            <span className="relative z-10 grid size-10 shrink-0 place-items-center rounded-full bg-dony text-sm font-extrabold text-thread">{i + 1}</span>
            <div className="flex flex-1 flex-col gap-4 pt-1">
              <h3 className="text-[clamp(1.6rem,3vw,2.4rem)] leading-tight font-extrabold tracking-[-.02em]">{f.name}</h3>
              <ul className="flex flex-col">{f.facts.map(x => <li key={x} className="border-t border-ink/10 py-3 text-lg text-ink-muted">{x}</li>)}</ul>
            </div>
          </li>)}
        </ol>
      </div>
    </section>

    {/* 03 BRANDS — one index of every team, partners first */}
    <section className="bg-dony-night px-6 py-24 text-paper md:px-12 md:py-32">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <Chapter n="03" name="Who we sew for" dark />
        <h2 data-words className="max-w-3xl text-[clamp(2rem,4vw,3.4rem)] leading-[1.05] font-extrabold tracking-[-.03em]"><Words text="One thread, many teams." /></h2>
        <ul data-rows className="border-b border-paper/15">
          {[...partners.map(b => ({ ...b, now: true })), ...clients.map(b => ({ ...b, now: false, note: undefined as string | undefined }))].map(b => <li key={b.name} className="border-t border-paper/15">
            <a href={b.source} target="_blank" rel="noreferrer" className="group relative grid gap-1 py-5 text-paper no-underline md:grid-cols-[1fr_auto] md:items-baseline md:gap-8">
              <span className="text-[clamp(1.6rem,4vw,3rem)] leading-none font-extrabold tracking-[-.03em] transition-[transform,color] duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:translate-x-3 group-hover:text-thread">{b.name}{b.now && <span className="ml-3 align-middle text-xs font-bold tracking-[.18em] text-thread uppercase">Partner today</span>}</span>
              <span className="text-sm text-paper/70">{b.work}{b.note && <> · {pendingText(b.note)}</>}</span>
              <span aria-hidden="true" className="absolute bottom-0 left-0 h-[2px] w-full origin-left scale-x-0 bg-thread transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-x-100" />
            </a>
          </li>)}
        </ul>
        <p className="text-xs text-paper/60">Names come from Dony's own project posts. Brand logos are shown once Dony supplies approved files <Pending /></p>
      </div>
    </section>

    {/* 04 RECOGNITION — Dony's own photos of the certificates */}
    <section className="on-paper relative bg-paper px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <Chapter n="04" name="Recognition" />
        <h2 data-words className="max-w-3xl text-[clamp(2rem,4vw,3.4rem)] leading-[1.05] font-extrabold tracking-[-.03em]"><Words text="Thanked for standing with the community." /></h2>
        <div className="grid items-start gap-12 md:grid-cols-2">
          {awards.map(a => <article key={a.title} className="flex flex-col gap-5">
            <div data-reveal className="overflow-hidden rounded-xl bg-paper-alt"><img data-zoom src={a.image} alt={a.alt} width={a.width} height={a.height} loading="lazy" decoding="async" className="aspect-[4/3] h-auto w-full object-cover object-top" /></div>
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

    {/* 05 VOICES — the score glows, reviews stack */}
    <section className="on-paper bg-paper-alt px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.3fr]">
        <div className="flex flex-col gap-6 lg:sticky lg:top-28 lg:self-start">
          <Chapter n="05" name="What customers say" />
          <div className="w-fit">
            <p className=" text-[clamp(5rem,12vw,9rem)] leading-none font-extrabold tracking-[-.05em] text-dony"><span data-count={rating.score}>{rating.score}</span><span className="sr-only"> out of 5</span></p>
          </div>
          <p className="text-2xl text-thread-ink" aria-hidden="true">★★★★★</p>
          <p className="text-lg"><strong>{rating.count} reviews</strong> on Google Maps · <a href={rating.source} target="_blank" rel="noreferrer" className="text-dony underline underline-offset-4">Read them</a></p>
          <p className="text-sm text-ink-muted">Facebook reviews are not counted yet <Pending /></p>
        </div>
        <ul data-stack className="flex flex-col gap-6">
          {reviews.map((r, i) => <li key={r.name} className="sticky rounded-md border border-ink/10 bg-paper p-7 shadow-[0_20px_40px_-24px_#0B103066]" style={{ top: `${7 + i * 1.2}rem` }}>
            <figure className="flex flex-col gap-4">
              <blockquote className="text-xl leading-snug font-semibold">“{r.quote}”</blockquote>
              {r.original && <p lang="vi" className="text-sm text-ink-muted italic">Original (Vietnamese): “{r.original}”</p>}
              <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"><span className="grid size-10 place-items-center rounded-full bg-dony font-extrabold text-thread" aria-hidden="true">{r.name[0]}</span><span><strong>{r.name}</strong>{r.role && <> · {r.role}</>}</span><a href={r.source} target="_blank" rel="noreferrer" className="text-ink-muted underline underline-offset-4">{r.where}, {r.when}</a></figcaption>
            </figure>
          </li>)}
        </ul>
      </div>
    </section>

    {/* 06 FIND US — the thread pins the workshop */}
    <section id="find-us" className="relative overflow-hidden bg-dony px-6 py-24 text-paper md:px-12 md:py-32">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1fr_1fr]">
        <div className="flex flex-col gap-6">
          <Chapter n="06" name="Find us" dark />
          <h2 data-words className="text-[clamp(2rem,4vw,3.4rem)] leading-[1.05] font-extrabold tracking-[-.03em]"><Words text="Come and see the thread in person." /></h2>
          <address data-reveal className="text-lg not-italic">{contact.address}</address>
          <ul data-reveal className="grid gap-3 sm:grid-cols-2">
            {contact.phones.map(p => <li key={p.number}><a href={`tel:${p.number}`} className="flex min-h-16 flex-col justify-center rounded-md bg-paper/10 px-4 py-3 text-paper no-underline transition-[transform,background-color] hover:-translate-y-1 hover:bg-paper/20"><span className="text-xs text-paper/75">{p.label}</span><strong className="text-xl">{p.display}</strong></a></li>)}
            {contact.emails.map(e => <li key={e}><a href={`mailto:${e}`} className="flex min-h-16 flex-col justify-center rounded-md bg-paper/10 px-4 py-3 text-paper no-underline transition-[transform,background-color] hover:-translate-y-1 hover:bg-paper/20"><span className="text-xs text-paper/75">{e.startsWith("info") ? "Export enquiries" : "Uniform orders"}</span><strong>{e}</strong></a></li>)}
          </ul>
          <p data-reveal className="text-sm text-paper/80">Hours: {pendingText(contact.hours)} · {contact.sites.join(" · ")} · <Source href={contact.source} dark /></p>
        </div>
        <a href={contact.map} target="_blank" rel="noreferrer" className="group relative block aspect-square w-full max-w-md justify-self-center no-underline">
          <svg viewBox="0 0 400 400" aria-hidden="true" className="size-full">
            {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M0 ${40 + i * 40}H400M${40 + i * 40} 0V400`} stroke="#ffffff1f" />)}
            <path d="M0 260C80 240 120 300 200 280s120-80 200-60" stroke="#ffffff40" strokeWidth="14" fill="none" />
            <path data-draw d="M20 380C80 300 60 220 140 200s60-60 60-90" stroke="#FFF110" strokeWidth="5" strokeLinecap="round" fill="none" />
            <circle className="pin-ring origin-[200px_110px]" cx="200" cy="110" r="18" fill="none" stroke="#FFF110" strokeWidth="3" />
            <path d="M200 40c-24 0-42 18-42 41 0 31 42 69 42 69s42-38 42-69c0-23-18-41-42-41z" fill="#FFF110" className="origin-[200px_150px] transition-transform group-hover:-translate-y-2" /><circle cx="200" cy="82" r="14" fill="#0000FE" />
          </svg>
          <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-paper px-4 py-2 text-sm font-bold whitespace-nowrap text-dony shadow-lg">Open in Google Maps ↗</span>
        </a>
      </div>
    </section>

    {/* 07 MAKE YOURS — the thread becomes the visitor's uniform */}
    <section className="relative isolate overflow-hidden bg-dony-night px-6 py-24 text-paper md:px-12 md:py-32">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(80%_60%_at_15%_0%,#0000FE99,transparent_70%)]" />
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
        <div className="flex flex-col gap-6">
          <Chapter n="07" name="Make yours" dark />
          <h2 data-words className="text-[clamp(2.4rem,5vw,4.4rem)] leading-[1] font-extrabold tracking-[-.04em]"><Words text="Your team is next on the thread." /></h2>
          <p data-reveal className="text-lg leading-relaxed text-paper/85">Pick a garment base in WeaveLink, add your logo and colours, approve the digital mockup and a physical sample. Dony sews the rest, from 30 pieces.</p>
          <div data-reveal className="flex flex-wrap gap-3">
            <a href="/catalog" className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-thread px-6 font-extrabold text-dony no-underline transition-transform hover:-translate-y-1 active:scale-95">Start designing in WeaveLink <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></a>
            <a href="/design-requests/new" className="inline-flex min-h-12 items-center rounded-full border-2 border-paper/60 px-6 font-bold text-paper no-underline transition-colors hover:border-thread hover:text-thread">Ask Dony to design it</a>
          </div>
        </div>
        <div data-reveal className="rounded-xl border border-paper/15 bg-paper/5 p-6 backdrop-blur-sm md:p-10"><UniformMaker /></div>
      </div>
    </section>
  </main>;
}
