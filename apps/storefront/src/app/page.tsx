import "./home/story.css";
import { awards, belief, clients, contact, factorySource, floors, garments, partners, PENDING, rating, reviews } from "./home/content";
import { StoryMotion } from "./home/story-motion";
import { AwardCard, UniformMaker } from "./home/story-ui";

// Concept A "One Thread": a yellow thread from the Dony logo leads the visitor from belief to factory,
// brands, awards, reviews and contact, and is finally sewn into the visitor's own uniform in WeaveLink.
const Words = ({ text }: { text: string }) => <>{text.split(" ").map((w, i) => <span key={i} className="inline-block overflow-hidden pb-[.12em] align-bottom"><span className="w inline-block">{w}&nbsp;</span></span>)}</>;
const Chapter = ({ n, name, dark }: { n: string; name: string; dark?: boolean }) => <p data-reveal className={`flex items-center gap-3 text-xs font-extrabold uppercase tracking-[.2em] ${dark ? "text-thread" : "text-dony"}`}><span className={`grid size-9 place-items-center rounded-full border-2 ${dark ? "border-thread" : "border-dony"}`}>{n}</span>{name}</p>;
const Source = ({ href, dark }: { href: string; dark?: boolean }) => <a href={href} target="_blank" rel="noreferrer" className={`text-xs underline underline-offset-4 ${dark ? "text-paper/70 hover:text-thread" : "text-ink-muted hover:text-dony"}`}>Source: {new URL(href).hostname.replace("www.", "")}</a>;
const Pending = () => <mark className="rounded bg-thread px-1.5 py-0.5 text-[.7rem] font-bold text-ink">{PENDING}</mark>;
const pendingText = (s: string) => s.includes(PENDING) ? <>{s.replace(PENDING, "").trim()} <Pending /></> : s;

export default function Home() {
  const nodes = [...partners.map(b => ({ ...b, now: true })), ...clients.map(b => ({ ...b, now: false }))];
  return <main className="story font-[family-name:var(--font-sans)] text-ink">
    <StoryMotion />
    <div aria-hidden="true" className="pointer-events-none fixed top-0 left-2 z-40 h-svh w-[3px] bg-dony/10 md:left-5"><div className="story-progress size-full rounded-full bg-thread shadow-[0_0_10px_#FFF110,0_0_0_1px_#0000FE55]" /></div>

    {/* HERO — the thread is introduced */}
    <section className="relative isolate overflow-hidden bg-dony text-paper">
      <svg aria-hidden="true" viewBox="0 0 1440 700" preserveAspectRatio="none" className="absolute inset-0 -z-10 size-full opacity-90"><path pathLength={1} className="hero-draw" d="M-20 560C160 420 260 650 430 520S640 180 820 300s260 330 420 150 160-260 230-300" fill="none" stroke="#FFF110" strokeWidth="4" strokeLinecap="round" /><path d="M-20 600C200 470 300 690 470 560S700 230 860 340s280 320 420 160" fill="none" stroke="#ffffff22" strokeWidth="2" strokeDasharray="10 10" /></svg>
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
        <div data-parallax="-18" className="relative mx-auto aspect-square w-[min(84vw,30rem)]">
          <div className="absolute inset-[18%] grid place-items-center rounded-full bg-paper text-center shadow-[0_0_0_12px_#ffffff1a,0_40px_80px_-20px_#00000080]">
            <img src="/brand/dony-mark.png" alt="" width="96" height="96" className="size-[38%] object-contain" />
          </div>
          <svg aria-hidden="true" viewBox="0 0 200 200" className="badge-spin absolute -top-2 -right-2 size-28 md:size-32"><defs><path id="badge-ring" d="M100 100m-78 0a78 78 0 1 1 156 0a78 78 0 1 1-156 0" /></defs><circle cx="100" cy="100" r="96" fill="#FFF110" /><text fontSize="17" fontWeight="800" letterSpacing="3" fill="#0000FE"><textPath href="#badge-ring">MADE IN HO CHI MINH CITY • FROM 30 PIECES •</textPath></text><text x="100" y="112" textAnchor="middle" fontSize="34" fill="#0000FE">✂</text></svg>
          <ul aria-label="Garments Dony sews" className="orbit absolute inset-0">
            {garments.map((g, i) => <li key={g.src} className="absolute top-1/2 left-1/2 -mt-[12%] -ml-[12%] size-[24%]" style={{ transform: `rotate(${i * 60}deg) translateX(min(31vw,11.25rem)) rotate(${-i * 60}deg)` }}>
              <span className="bubble block size-full overflow-hidden rounded-full border-4 border-thread bg-paper shadow-lg transition-transform hover:scale-110"><img src={g.src} alt={g.label} width="160" height="160" className="size-full object-cover" fetchPriority={i < 2 ? "high" : "low"} /></span>
            </li>)}
          </ul>
        </div>
      </div>
    </section>

    {/* 01 BELIEF — vision, mission, direction (quoted from dony.vn) */}
    <section data-draw-zone className="on-paper relative bg-paper px-6 py-24 md:px-12 md:py-32">
      <svg aria-hidden="true" viewBox="0 0 1200 120" className="absolute top-10 left-0 w-full" preserveAspectRatio="none"><path data-draw d="M0 60C200 10 300 110 480 60s320-60 460 0 200 30 260 10" fill="none" stroke="#FFF110" strokeWidth="5" strokeLinecap="round" /></svg>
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

    {/* 02 FACTORY — the thread runs through three floors */}
    <section className="on-paper bg-paper-alt px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
        <div className="flex flex-col gap-6">
          <Chapter n="02" name="Inside the factory" />
          <h2 data-words className="text-[clamp(2rem,4vw,3.4rem)] leading-[1.05] font-extrabold tracking-[-.03em]"><Words text="Cut, sewn and printed under one roof." /></h2>
          <p data-reveal className="text-lg leading-relaxed text-ink-muted">Our own workshops handle every step, so your order never leaves Dony's hands between the first cut and the final check.</p>
          <ul className="grid gap-3">{floors.map(f => <li data-reveal key={f.id} className="rounded-md border-l-4 border-dony bg-paper p-4 shadow-sm transition-transform hover:translate-x-1"><h3 className="font-extrabold">{f.name}</h3><p className="text-sm text-ink-muted">{f.facts.join(" · ")}</p></li>)}</ul>
          <Source href={factorySource} />
        </div>
        <svg data-factory viewBox="0 0 520 600" role="img" aria-label="Illustration of the three Dony factory floors: print and embroidery, sewing lines, design cutting and QC" className="w-full">
          <path data-draw d="M40 580V40" stroke="#FFF110" strokeWidth="6" strokeLinecap="round" fill="none" />
          {[0, 1, 2].map(i => { const y = 400 - i * 165, labels = ["CUT · QC", "SEW", "PRINT · EMBROIDER"]; return <g key={i} data-rise>
            <path d={`M70 ${y + 40}l200-60 200 60-200 60z`} fill={i === 1 ? "#0000FE" : "#0000C8"} />
            <path d={`M70 ${y + 40}v70l200 60v-70zM470 ${y + 40}v70l-200 60v-70z`} fill={i === 1 ? "#0000C8" : "#00009A"} />
            {Array.from({ length: 6 }, (_, m) => <g key={m} data-machine transform={`translate(${150 + m * 40 - (m % 2) * 20} ${y + 18 + (m % 2) * 22})`}>
              <rect width="26" height="16" rx="3" fill="#fff" /><rect className="blink" x="4" y="4" width="6" height="4" fill="#FFF110" style={{ animationDelay: `${(m + i) * .2}s` }} />{i === 1 && <rect className="needle" x="18" y="-8" width="2" height="10" fill="#0B1030" />}
            </g>)}
            <text x="270" y={y + 140} textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff" letterSpacing="2">{labels[i]}</text>
          </g>; })}
        </svg>
      </div>
    </section>

    {/* 03 BRANDS — the thread connects teams */}
    <section className="bg-dony-night px-6 py-24 text-paper md:px-12 md:py-32">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <Chapter n="03" name="Who we sew for" dark />
        <h2 data-words className="max-w-3xl text-[clamp(2rem,4vw,3.4rem)] leading-[1.05] font-extrabold tracking-[-.03em]"><Words text="One thread, many teams." /></h2>
        <div className="grid items-center gap-10 lg:grid-cols-[1.3fr_1fr]">
          <svg data-constellation viewBox="0 0 600 460" aria-hidden="true" className="hidden w-full md:block">
            {nodes.map((n, i) => { const a = (i / nodes.length) * Math.PI * 2 - Math.PI / 2, r = n.now ? 120 : 200, x = 300 + Math.cos(a) * r * 1.25, y = 230 + Math.sin(a) * r * .95; return <g key={n.name}>
              <path data-draw d={`M300 230Q${(300 + x) / 2 + 30} ${(230 + y) / 2 - 30} ${x} ${y}`} fill="none" stroke={n.now ? "#FFF110" : "#ffffff55"} strokeWidth={n.now ? 3 : 1.5} />
              <g data-node><circle cx={x} cy={y} r={n.now ? 9 : 6} fill={n.now ? "#FFF110" : "#fff"} /><text x={x} y={y + (y > 230 ? 24 : -14)} textAnchor="middle" fontSize="13" fontWeight={n.now ? 800 : 500} fill={n.now ? "#FFF110" : "#ffffffcc"}>{n.name}</text></g>
            </g>; })}
            <circle cx="300" cy="230" r="44" fill="#0000FE" stroke="#FFF110" strokeWidth="3" /><text x="300" y="237" textAnchor="middle" fontSize="20" fontWeight="800" fill="#fff">DONY</text>
          </svg>
          <div className="flex flex-col gap-8">
            <div data-reveal><h3 className="mb-3 text-sm font-extrabold uppercase tracking-[.18em] text-thread">Partners today</h3>
              <ul className="grid gap-2">{partners.map(b => <li key={b.name} className="flex flex-col"><a href={b.source} target="_blank" rel="noreferrer" className="font-bold text-paper no-underline hover:text-thread">{b.name} <span aria-hidden="true">↗</span></a><span className="text-sm text-paper/70">{b.work}{b.note && <> · {pendingText(b.note)}</>}</span></li>)}</ul></div>
            <div data-reveal><h3 className="mb-3 text-sm font-extrabold uppercase tracking-[.18em] text-thread">Teams we have dressed</h3>
              <ul className="flex flex-wrap gap-2">{clients.map(b => <li key={b.name}><a href={b.source} target="_blank" rel="noreferrer" title={b.work} className="inline-flex min-h-10 items-center rounded-full border border-paper/25 px-3 text-sm text-paper no-underline transition-[transform,border-color] hover:-translate-y-0.5 hover:border-thread">{b.name}</a></li>)}</ul></div>
            <p className="text-xs text-paper/60">Names come from Dony's own project posts. Brand logos are shown once Dony supplies approved files <Pending /></p>
          </div>
        </div>
        <div aria-hidden="true" className="overflow-hidden border-y border-paper/15 py-4 md:hidden"><div className="marquee flex w-max gap-8 text-xl font-extrabold">{[...nodes, ...nodes].map((n, i) => <span key={i} className={n.now ? "text-thread" : "text-paper/80"}>{n.name} ✦</span>)}</div></div>
      </div>
    </section>

    {/* 04 RECOGNITION — frames hang from the thread */}
    <section data-draw-zone className="on-paper relative bg-paper px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <Chapter n="04" name="Recognition" />
        <h2 data-words className="max-w-3xl text-[clamp(2rem,4vw,3.4rem)] leading-[1.05] font-extrabold tracking-[-.03em]"><Words text="Thanked for standing with the community." /></h2>
        <svg aria-hidden="true" viewBox="0 0 1200 60" preserveAspectRatio="none" className="hidden h-12 w-full md:block"><path data-draw d="M0 10C300 60 900 60 1200 10" fill="none" stroke="#FFF110" strokeWidth="5" strokeLinecap="round" /></svg>
        <div className="grid items-start gap-10 md:grid-cols-2">
          {awards.map(a => <div data-hang key={a.title}><AwardCard title={a.title}
            front={<figure><img src={a.image} alt={a.alt} width={a.width} height={a.height} loading="lazy" decoding="async" className="aspect-[4/3] h-auto w-full object-cover object-top" /><figcaption className="p-4 font-bold">{a.title}</figcaption></figure>}
            back={<div className="flex h-full flex-col gap-3"><h3 className="text-xl font-extrabold text-thread">{a.title}</h3><p>{a.by}</p><p className="text-paper/80">{a.reason}</p><p className="text-sm">Date: {a.year === PENDING ? <Pending /> : a.year}</p><p className="mt-auto"><Source href={a.source} dark /> · photo by Dony</p></div>} /></div>)}
        </div>
      </div>
    </section>

    {/* 05 VOICES — the score glows, reviews stack */}
    <section className="on-paper bg-paper-alt px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.3fr]">
        <div className="flex flex-col gap-6 lg:sticky lg:top-28 lg:self-start">
          <Chapter n="05" name="What customers say" />
          <div className="relative w-fit">
            <span aria-hidden="true" className="absolute inset-0 -z-0 scale-150 rounded-full bg-[radial-gradient(circle,#FFF110aa,transparent_65%)] blur-2xl" />
            <p className="relative text-[clamp(5rem,12vw,9rem)] leading-none font-extrabold tracking-[-.05em] text-dony"><span data-count={rating.score}>{rating.score}</span><span className="sr-only"> out of 5</span></p>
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
      <div aria-hidden="true" className="drift absolute -top-1/4 -left-1/4 -z-10 size-[70vmax] rounded-full bg-[radial-gradient(circle,#0000FEcc,transparent_60%)]" />
      <div aria-hidden="true" className="drift-2 absolute -right-1/4 -bottom-1/3 -z-10 size-[60vmax] rounded-full bg-[radial-gradient(circle,#FFF11055,transparent_60%)]" />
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
