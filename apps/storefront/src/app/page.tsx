import "./home/story.css";
import { Fragment } from "react";
import { cookies } from "next/headers";
import { LANG_COOKIE, toLang } from "@weavelink/auth/language";
import { contact, facts, rating } from "./home/content";
import { copy } from "./home/copy";
import { OutfitDisplay } from "./home/outfit-display";
import { ReviewField } from "./home/review-field";
import { StoryMotion } from "./home/story-motion";
import { StudioSlot } from "./home/studio-slot";
import { WorkCarousel } from "./home/work-carousel";
import { Seam } from "./home/seam";
import { ChapterRail } from "./home/chapter-rail";

// Concept A "One Thread", second pass. Dark Dony-blue gradients, a real 360° garment display, chapters pinned as
// scroll-driven scenes, and torn-fabric transitions between chapters. Photos: garment.dony.vn, used with Dony's permission.
const Words = ({ text }: { text: string }) => <>{text.split(" ").map((w, i) => <span key={i} className="inline-block overflow-hidden pb-[.12em] align-bottom"><span className="w inline-block">{w}&nbsp;</span></span>)}</>;
const Chapter = ({ n, name, dark }: { n: string; name: string; dark?: boolean }) => <p data-reveal className={`flex items-center gap-3 text-xs font-extrabold uppercase tracking-[.2em] ${dark ? "text-thread" : "text-dony"}`}><span className={`grid size-9 place-items-center rounded-full border-2 ${dark ? "border-thread" : "border-dony"}`}>{n}</span>{name}</p>;


/** Highlights key phrases: a glowing yellow word over a marker stroke that sweeps in. A word joined to a key by a
 *  no-break space ("Đúng\u00a0giá") stays on the same line as it. */
const Hl = ({ text, keys }: { text: string; keys: string[] }) => {
  const parts = text.split(new RegExp(`(${keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "i"));
  const isKey = (p: string) => keys.some(k => k.toLowerCase() === p.toLowerCase());
  return <>{parts.map((p, i) => {
    if (!isKey(p)) return <Fragment key={i}>{isKey(parts[i + 1] ?? "") ? p.replace(/[^ ]*\u00a0$/, "") : p}</Fragment>;
    const lead = (parts[i - 1] ?? "").match(/[^ ]*\u00a0$/)?.[0];
    const key = <span className="key relative isolate inline-block"><span aria-hidden="true" className="key-hl absolute inset-x-[-.08em] bottom-[.06em] -z-10 h-[.4em] origin-left rounded-sm bg-dony" /><span className="glow">{p}</span></span>;
    return lead ? <span key={i} className="whitespace-nowrap">{lead}{key}</span> : <Fragment key={i}>{key}</Fragment>;
  })}</>;
};

/** Torn chapter break: the yellow thread cuts across the previous colour, the sheet rips in two (top half up, bottom half
 *  down) and the chapter's photo develops from grey into colour behind it. The closed sheet already shows the chapter number. */
const jag = (() => { let s = 7; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280, pts: string[] = []; for (let x = 0; x <= 1200; x += 14) pts.push(`${x} ${36 + r() * 46 - (x % 98 < 14 ? 22 : 0)}`); return pts; })();
const edgeFill = `M0 0V40L${jag.join("L")}L1200 0Z`, edgeLine = `M${jag.join("L")}`;
const fibres = Array.from({ length: 46 }, (_, i) => { const x = (i * 263) % 1200, y = 44 + ((i * 37) % 30); return `M${x} ${y}q${(i % 5) - 2} ${8 + (i % 7) * 3} ${(i % 9) - 4} ${16 + (i % 6) * 4}`; }).join("");
function Edge({ paper, rim, up }: { paper: string; rim: string; up?: boolean }) {
  return <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className={`absolute left-0 h-[clamp(3rem,9vw,7rem)] w-full ${up ? "bottom-full -scale-y-100" : "top-full"}`}>
    <path d={edgeFill} fill={paper} /><path d={edgeLine} stroke={rim} strokeWidth="3" fill="none" /><path d={fibres} stroke={rim} strokeWidth="1.2" fill="none" />
  </svg>;
}
// The sheet tears open and both halves fly off: the top half (the colour of the section above) under the thread at the
// top of the break, the bottom half (the colour of the section below) under the thread at its foot. What stays is the
// photo between two threads, joined to both neighbours like every other section.
function Tear({ n, title, line, photo, alt, paper, light, next, nextLight, chapter, vi }: { n: string; title: string; line: string; photo: string; alt: string; paper: string; light?: boolean; next: string; nextLight?: boolean; chapter: string; vi: boolean }) {
  const rim = light ? "#0000FE26" : "#ffffff40", rimNext = nextLight ? "#0000FE26" : "#ffffff40", ink = nextLight ? "text-dony" : "text-thread", stroke = light ? "[-webkit-text-stroke:2px_#0000FE55]" : "[-webkit-text-stroke:2px_#FFF11055]";
  return <section data-tear className="tear relative">
    <div className="relative h-[min(100svh,42rem)] overflow-hidden bg-abyss">
      <img data-tear-img src={photo} alt={alt} width="1600" height="1200" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
      <img data-tear-grey src={photo} alt="" aria-hidden="true" width="1600" height="1200" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover [filter:grayscale(1)_contrast(1.6)_brightness(.6)]" />
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,#03072333,#030723cc_85%)]" />
      <div data-tear-title className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 text-paper md:px-12 lg:px-28">
        <p className="mb-3 font-mono text-sm text-thread">{n}</p>
        <h2 className={`${vi ? "text-[clamp(2.4rem,5.6vw,5rem)] leading-[.95]" : "text-[clamp(2.6rem,7vw,6rem)] leading-[.9]"} font-extrabold tracking-[-.05em]`}>{title}</h2>
        <p className="mt-5 max-w-xl text-lg text-paper/85">{line}</p>
      </div>
      <div data-tear-top aria-hidden="true" className="tear-top absolute inset-x-0 top-0 h-1/2" style={{ background: paper }}>
        <span className={`absolute bottom-[6%] left-6 text-[clamp(5rem,12vw,10rem)] leading-[.8] font-extrabold tracking-[-.06em] text-transparent md:left-12 lg:left-28 ${stroke}`}>{n}</span>
        <Edge paper={paper} rim={rim} />
      </div>
      <div data-tear-bottom aria-hidden="true" className="tear-bottom absolute inset-x-0 bottom-0 h-1/2" style={{ background: next }}>
        <Edge paper={next} rim={rimNext} up />
        <p className={`absolute bottom-[18%] left-6 font-mono text-sm tracking-[.2em] uppercase md:left-12 lg:left-28 ${ink}`}>{chapter} {n} — {title}</p>
      </div>
      {/* The thread between the section above and this break, as between every other pair of sections. */}
      <Seam color={paper} light={light} />
      <Seam color={next} below light={nextLight} />
      <span data-tear-seam aria-hidden="true" className="tear-seam absolute inset-x-0 top-1/2 h-[3px] origin-left bg-thread shadow-[0_0_14px_#FFF110,0_0_40px_#FFF110aa]" />
    </div>
  </section>;
}

const scenePhotos = ["sport-tees", "workwear-stack", "hoodies-rack", "trade-fair"];
const sceneChips = [["emb-ecole", "emb-gas"], ["emb-steel", "emb-hoodie"], ["emb-laurel", "emb-chivago"], ["emb-vietcombank", "emb-ben-thanh"]];
const badges = [
  { src: "emb-ben-thanh", x: "-13%", y: "-6%", r: -6 },
  { src: "emb-laurel", x: "90%", y: "-4%", r: 5 },
  { src: "emb-vietcombank", x: "92%", y: "66%", r: 7 },
  { src: "emb-gas", x: "-14%", y: "78%", r: -4 },
];

export default async function Home() {
  const lang = toLang((await cookies()).get(LANG_COOKIE)?.value), vi = lang === "vi", t = copy(lang), f = facts(lang);
  const steps = [...f.floors].reverse();
  return <main data-no-translate className="story font-[family-name:var(--font-sans)] text-ink">
    <StoryMotion /><ChapterRail lang={lang} />

    {/* HERO — a real 360° garment on a lit turntable */}
    <section className="bg-deep grain relative isolate overflow-hidden text-paper">
      <div className="mx-auto grid min-h-[calc(100svh-5rem)] max-w-7xl items-center gap-10 px-6 pt-10 pb-24 md:px-12 lg:grid-cols-[1fr_1.05fr]">
        <div className="flex flex-col gap-5">
          <h1 className={`${vi ? "text-[clamp(2.4rem,4.6vw,3.9rem)] leading-[1] whitespace-pre-line" : "text-[clamp(2.6rem,5.6vw,4.6rem)] leading-[.9]"} font-extrabold tracking-[-.05em]`}>
            <span className="block overflow-hidden pb-2"><span className="rise block">{t.hero.line1}</span></span>
            <span className="block overflow-hidden pb-3"><span className="rise block [animation-delay:.12s]">{t.hero.line2a}<span className="glow-strong whitespace-nowrap">{t.hero.line2b}</span></span></span>
          </h1>
          <p className={`${vi ? "max-w-[29rem]" : "max-w-xl"} text-lg leading-relaxed text-paper/85`}>{t.hero.lead}</p>
          <div className="flex flex-wrap gap-3">
            <a href="/catalog" className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-thread px-6 font-extrabold text-ink no-underline shadow-[0_0_40px_#FFF11055] transition-[transform,box-shadow] hover:-translate-y-1 hover:shadow-[0_0_60px_#FFF11088] active:scale-95">{t.hero.design} <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></a>
            <a href="/contact" className="inline-flex min-h-12 items-center rounded-full border border-paper/40 px-6 font-bold text-paper no-underline backdrop-blur transition-colors hover:border-thread hover:text-thread">{t.hero.talk}</a>
          </div>
          <dl className="grid max-w-lg grid-cols-3 gap-4 border-t border-paper/15 pt-6">
            {t.hero.stats.map(([v, l]) => <div key={l}><dt className="sr-only">{l}</dt><dd className="text-3xl font-extrabold text-paper">{v}</dd><dd aria-hidden="true" className="text-xs text-paper/75">{l}</dd></div>)}
          </dl>
        </div>
        <OutfitDisplay lang={lang} />
      </div>
      {/* The hero settles into flat midnight at its foot, the colour the first break's thread fills with. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-[linear-gradient(180deg,transparent,#06104A)]" />
    </section>

    <Tear n="01" {...t.tears[0]} chapter={t.chapter} vi={vi} photo="/images/dony/workshop-folding.webp" paper="#06104A" next="#030723" />

    {/* 01 BELIEF — four scenes that play by themselves in one screen */}
    <section id="belief" aria-label={t.tears[0].title} className="relative bg-abyss text-paper">
      <div data-scenes className="scenes">
        {f.belief.map((s, i) => <article data-scene key={s.tag} className="scene relative isolate flex min-h-[min(100svh,46rem)] items-center overflow-hidden px-6 py-16 md:px-12">
          <img data-scene-img src={`/images/dony/${scenePhotos[i]}.webp`} alt={t.scenes.alts[i]} width="1600" height="1200" loading="lazy" decoding="async" className="absolute inset-0 -z-20 size-full object-cover opacity-40" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(70%_80%_at_20%_50%,#030723ee,#030723aa_60%,#0307234d)]" />
          {/* The photo fades into the abyss at the top and bottom, so the scene joins the torn breaks around it. */}
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#030723,transparent_12%,transparent_86%,#030723)]" />
          <div className="mx-auto w-full max-w-6xl">
            <div data-scene-copy className="flex max-w-4xl flex-col gap-6">
              <p className="flex items-center gap-3 font-mono text-sm text-thread"><span>0{i + 1} / 0{f.belief.length}</span><span className="h-px w-10 bg-thread" />{s.tag}</p>
              <p className={`${vi ? "text-[clamp(1.6rem,3vw,2.7rem)] leading-[1.16]" : "text-[clamp(1.75rem,3.4vw,3.1rem)] leading-[1.08]"} font-extrabold tracking-[-.03em]`}><Hl text={s.text} keys={s.keys} /></p>
              {s.values && <p className="text-paper/80">{s.values.split("|")[0]}<strong className="text-paper">{s.values.split("|")[1]}</strong></p>}
            </div>
          </div>
          {sceneChips[i].map((c, j) => <figure key={c} data-float aria-hidden="true" className={`absolute hidden w-[clamp(8rem,15vw,13rem)] md:block ${j ? "right-[6%] bottom-[12%]" : "top-[14%] right-[18%]"}`}>
            <div className="float overflow-hidden rounded-2xl border border-paper/20 shadow-[0_30px_60px_-20px_#000,0_0_50px_#0000FE55]" style={{ animationDelay: `${j * -2.2}s` }}><img src={`/images/dony/${c}.webp`} alt="" width="600" height="600" loading="lazy" className="aspect-square h-auto w-full object-cover" /></div>
            <figcaption className="mt-2 text-xs font-bold text-paper/75">{t.scenes.chips[i][j]}</figcaption>
          </figure>)}
        </article>)}
      </div>
      {/* Step dots: shown once the scenes play in one screen; each opens its belief straight away. */}
      <div className="scene-dots absolute inset-x-0 bottom-6 z-10 justify-center gap-2.5" role="group" aria-label={t.tears[0].title}>
        {f.belief.map((s, i) => <button key={s.tag} type="button" data-scene-dot={i} aria-label={`${i + 1} / ${f.belief.length}: ${s.tag}`} className="scene-dot" />)}
      </div>
    </section>

    <Tear n="02" {...t.tears[1]} chapter={t.chapter} vi={vi} photo="/images/dony/factory-floor.webp" paper="#030723" next="#EEF0FA" nextLight />

    {/* 02 FACTORY — an order becomes a workflow, step by step */}
    <section id="factory" className="on-paper bg-mist">
      <div data-flow className="flow mx-auto grid max-w-7xl items-center gap-10 px-6 py-14 md:px-12 lg:grid-cols-[.8fr_1.2fr]">
        <div className="flex flex-col gap-6">
          <Chapter n="02" name={t.tears[1].title} />
          <h2 className="text-[clamp(1.75rem,3vw,2.6rem)] leading-[1.08] font-extrabold tracking-[-.03em]">{t.factory.title}</h2>
          <p className="text-lg leading-relaxed text-ink-muted">{t.factory.lead}</p>
        </div>
        <div className="relative mx-auto w-full max-w-xl">
          <div className="rounded-3xl border border-ink/10 bg-paper/70 p-5 shadow-[0_40px_80px_-40px_#0B103066] [background-image:radial-gradient(#0B103022_1px,transparent_1px)] [background-size:18px_18px] md:p-8">
            <div data-order className="mx-auto max-w-md rounded-2xl bg-paper p-4 shadow-[0_10px_30px_-12px_#0B103055]">
              <p className="text-sm text-ink"><span className="sr-only">{t.factory.order}</span>{t.factory.order.split("").map((c, i) => <span key={i} aria-hidden="true" className="ch">{c}</span>)}</p>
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
          {badges.map((b, i) => <figure data-badge key={b.src} className="absolute z-10 hidden w-[clamp(5.5rem,9vw,7.5rem)] sm:block" style={{ left: b.x, top: b.y, rotate: `${b.r}deg` }}>
            <div className="float overflow-hidden rounded-2xl border-4 border-paper shadow-[0_20px_40px_-16px_#0B103088]"><img src={`/images/dony/${b.src}.webp`} alt="" width="600" height="600" loading="lazy" className="aspect-square h-auto w-full object-cover" /></div>
            <figcaption className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold whitespace-nowrap text-thread">{t.factory.badges[i]}</figcaption>
          </figure>)}
        </div>
      </div>
    </section>

    <Tear n="03" {...t.tears[2]} chapter={t.chapter} vi={vi} photo="/images/dony/jerseys-rack.webp" paper="#EEF0FA" light next="#030723" />

    {/* 03 WHO WE SEW FOR — real projects on a curved carousel that turns as you scroll or drag */}
    <section id="work" aria-label={t.work.name} className="grain relative bg-[radial-gradient(80%_45%_at_50%_62%,#1B2BFF33,transparent_70%),linear-gradient(180deg,#030723,#020414)] text-paper">
      <WorkCarousel work={f.work} lang={lang} />
    </section>

    {/* 04 RECOGNITION — Dony's own photos of the certificates */}
    <section id="awards" className="on-paper relative bg-paper px-6 py-14 md:px-12 md:py-14">
      <Seam color="#020414" />
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <Chapter n="04" name={t.awards.name} />
        <h2 data-words className="max-w-3xl text-[clamp(1.75rem,3vw,2.6rem)] leading-[1.08] font-extrabold tracking-[-.03em]"><Words text={t.awards.title} /></h2>
        <div className="grid items-start gap-12 md:grid-cols-2">
          {f.awards.map(a => <article key={a.title} className="flex flex-col gap-5">
            <div data-reveal className="overflow-hidden rounded-xl bg-mist"><img data-zoom src={a.image} alt={a.alt} width={a.width} height={a.height} loading="lazy" decoding="async" className="aspect-[4/3] h-auto w-full object-cover object-top" /></div>
            <div data-reveal className="flex flex-col gap-2">
              <h3 className="text-2xl font-extrabold tracking-[-.02em]">{a.title}</h3>
              <p className="font-semibold text-dony">{a.by}{a.when && <> · {a.when}</>}</p>
              <p className="text-ink-muted">{a.reason}</p>
            </div>
          </article>)}
        </div>
      </div>
    </section>

    {/* 05 VOICES — a field of reviews; the one in focus comes forward and glows */}
    <section id="reviews" className="on-paper relative bg-mist px-6 py-14 md:px-12 md:py-14">
      <Seam color="#FFFFFF" flip />
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-col gap-4">
            <Chapter n="05" name={t.voices.name} />
            <h2 data-words className="text-[clamp(1.75rem,3vw,2.6rem)] leading-[1.08] font-extrabold tracking-[-.03em]"><Words text={t.voices.title} /></h2>
          </div>
          <div className="flex items-center gap-5">
            <p className="text-[clamp(3rem,5vw,4.4rem)] leading-none font-extrabold tracking-[-.05em] text-dony"><span data-count={rating.score}>{rating.score}</span><span className="sr-only">{t.voices.outOf}</span></p>
            <div><p className="text-xl text-thread-ink" aria-hidden="true">★★★★★</p><p><strong>{t.voices.reviews(rating.count)}</strong> {t.voices.on}</p></div>
          </div>
        </div>
        <ReviewField reviews={f.reviews} originalLabel={t.voices.original} />
      </div>
    </section>

    {/* 06 MAKE YOURS — try a Dony garment: fabric colour, logo, position */}
    <section id="studio" className="grain relative isolate overflow-hidden bg-abyss px-6 py-14 text-paper md:px-12 md:py-14">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(70%_60%_at_15%_0%,#0000FE77,transparent_70%),radial-gradient(50%_40%_at_100%_70%,#FFF11022,transparent_70%)]" />
      <Seam color="#EEF0FA" />
      <div className="mx-auto flex max-w-7xl flex-col gap-12">
        <div className="grid items-end gap-8 lg:grid-cols-[1.1fr_1fr]">
          <div className="flex flex-col gap-5">
            <Chapter n="06" name={t.make.name} dark />
            <h2 data-words className={`${vi ? "text-[clamp(1.8rem,3vw,2.7rem)] leading-[1.08]" : "text-[clamp(1.9rem,3.4vw,3rem)] leading-[1]"} font-extrabold tracking-[-.035em]`}><Words text={t.make.title} /></h2>
          </div>
          <div data-reveal className="flex flex-col gap-5">
            <p className="text-lg leading-relaxed text-paper/85">{t.make.lead}</p>
            <div className="flex flex-wrap gap-3">
              <a href="/catalog" className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-thread px-6 font-extrabold text-ink no-underline shadow-[0_0_40px_#FFF11055] transition-[transform,box-shadow] hover:-translate-y-1 hover:shadow-[0_0_60px_#FFF11088] active:scale-95">{t.make.start} <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></a>
              <a href="/contact" className="inline-flex min-h-12 items-center rounded-full border border-paper/40 px-6 font-bold text-paper no-underline transition-colors hover:border-thread hover:text-thread">{t.make.ask}</a>
            </div>
          </div>
        </div>
        <div data-reveal className="rounded-[2rem] border border-paper/10 bg-[linear-gradient(160deg,#ffffff0d,#ffffff03)] p-5 md:p-10"><StudioSlot lang={lang} /></div>
      </div>
      <Seam color="#FFFFFF" flip below />
    </section>

    {/* 07 NEXT STEP — the story ends where the order begins: pick from the catalogue, or talk to Dony */}
    <section id="next" className="on-paper relative isolate overflow-hidden bg-paper px-6 py-14 md:px-12 md:py-14">
      <div className="mx-auto flex max-w-6xl flex-col gap-12">
        <div className="flex flex-col items-center gap-5 text-center">
          <Chapter n="07" name={t.end.name} />
          <h2 data-words className={`max-w-4xl ${vi ? "text-[clamp(1.8rem,3vw,2.7rem)] leading-[1.1]" : "text-[clamp(1.9rem,3.4vw,3rem)] leading-[1.04]"} font-extrabold tracking-[-.04em]`}><Words text={t.end.title} /></h2>
          <p data-reveal className="max-w-2xl text-lg leading-relaxed text-ink-muted">{t.end.lead}</p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <a data-reveal href="/catalog" className="end-card group relative isolate flex min-h-[28rem] flex-col justify-end gap-3 overflow-hidden rounded-[2rem] p-9 text-paper no-underline">
            <img src="/images/dony/sport-tees.webp" alt="" width="1600" height="1200" loading="lazy" decoding="async" className="absolute inset-0 -z-20 size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
            <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#03072310_15%,#030723f0_80%)]" />
            <span className="font-mono text-sm tracking-[.14em] text-thread uppercase">01 · {t.end.catalog.kicker}</span>
            <span className="text-3xl font-extrabold tracking-[-.025em]">{t.end.catalog.title}</span>
            <span className="max-w-md leading-relaxed text-paper/85">{t.end.catalog.text}</span>
            <span className="mt-4 inline-flex min-h-12 w-fit items-center gap-2 rounded-full bg-thread px-6 font-extrabold text-ink shadow-[0_0_40px_#FFF11055] transition-shadow group-hover:shadow-[0_0_60px_#FFF11099]">{t.end.catalog.cta} <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></span>
          </a>
          <a data-reveal href="/contact" className="end-card group relative isolate flex min-h-[28rem] flex-col justify-end gap-3 overflow-hidden rounded-[2rem] bg-dony p-9 text-paper no-underline">
            <img src="/images/dony/workshop-folding.webp" alt="" width="1600" height="1200" loading="lazy" decoding="async" className="absolute inset-0 -z-20 size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
            <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#0000FE00_15%,#0000FEcc_55%,#0000FE_80%)]" />
            <span className="font-mono text-sm tracking-[.14em] text-thread uppercase">02 · {t.end.contact.kicker}</span>
            <span className="text-3xl font-extrabold tracking-[-.025em]">{t.end.contact.title}</span>
            <span className="max-w-md leading-relaxed text-paper/85">{t.end.contact.text}</span>
            <span className="text-paper/85"><strong className="text-xl text-paper">{contact.phones[0].display}</strong> · {t.end.contact.hotline}</span>
            <span className="mt-4 inline-flex min-h-12 w-fit items-center gap-2 rounded-full bg-paper px-6 font-extrabold text-dony transition-colors group-hover:bg-thread group-hover:text-ink">{t.end.contact.cta} <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></span>
          </a>
        </div>
      </div>
    </section>

  </main>;
}
