"use client";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { Lang } from "@weavelink/auth/language";

// The studio is interactive only, so its code loads (and hydrates) when the visitor scrolls near it, not with the page.
const UniformStudio = lazy(() => import("./story-ui").then(m => ({ default: m.UniformStudio })));

export function StudioSlot({ lang }: { lang: Lang }) {
  const box = useRef<HTMLDivElement>(null), [near, setNear] = useState(false);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "900px 0px" });
    io.observe(el); return () => io.disconnect();
  }, []);
  const hold = <div aria-hidden="true" className="min-h-[56rem] lg:min-h-[34rem]" />;
  return <div ref={box}>{near ? <Suspense fallback={hold}><UniformStudio lang={lang} /></Suspense> : hold}</div>;
}
