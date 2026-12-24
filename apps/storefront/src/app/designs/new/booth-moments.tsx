"use client";

import dynamic from "next/dynamic";
import { Fraunces, Lobster, Playfair_Display } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import { drawFrame, boothFrames as frames } from "./booth-frame";
import { Spinner } from "./spinner";

const PreviewQR = dynamic(() => import("./preview-qr"));
const display = Fraunces({ weight: "700", preload: false });
const school = Lobster({ weight: "400", preload: false });
const twilight = Playfair_Display({ weight: "700", style: "italic", preload: false });
type BoothFrame = typeof frames[number];
const faces = {
  Stitch: display.style, Polo: display.style, VJCBI: school.style, LMS: school.style,
  "New Year": display.style, Sakura: display.style,
  Matcha: display.style, Dusk: twilight.style, Replay: school.style, Studio: school.style,
};

export default function BoothMoments({ preview, onClose }: { preview: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const artwork = useRef<Partial<Record<BoothFrame | "heart", HTMLImageElement>>>({});
  const [photo, setPhoto] = useState<HTMLImageElement>();
  const [frame, setFrame] = useState<BoothFrame | null>(frames[0]);
  const [png, setPng] = useState("");
  const [failed, setFailed] = useState(false);
  const [qr, setQr] = useState(false);

  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    const image = new Image();
    const banner = new Image(), badge = new Image();
    const mascot = new Image(), polo = new Image(), heart = new Image();
    const festive = new Image(), postcards = new Image();
    const collection = new Image(), studio = new Image(), replay = new Image();
    replay.src = "/brand/booth-replay.webp";
    studio.src = "/brand/booth-studio.webp";
    collection.src = "/brand/booth-collection.webp";
    festive.src = "/brand/booth-2027.webp";
    postcards.src = "/brand/booth-postcards.webp";
    heart.src = "/brand/booth-heart.webp";
    polo.src = "/brand/booth-dony.webp";
    mascot.src = "/images/showroom/mascot-hello.webp";
    banner.src = "/brand/vjcbi.png";
    badge.src = "/brand/vjcbi-round.png";
    let closed = false;
    image.onload = async () => {
      // Canvas exports are snapshots. Wait for the Vietnamese glyphs before drawing.
      await Promise.allSettled([replay.decode(), studio.decode(), collection.decode(), festive.decode(), postcards.decode(), heart.decode(), polo.decode(), mascot.decode(), banner.decode(), badge.decode(), ...Array.from(new Set(Object.values(faces)), face =>
        document.fonts.load(`${face.fontStyle ?? "normal"} ${face.fontWeight} 96px ${face.fontFamily}`, "WeaveLink Cảm ơn bạn"))]);
      if (closed) return;
      artwork.current = {
        Stitch: mascot, Polo: polo, heart, VJCBI: banner, LMS: badge, "New Year": festive,
        Sakura: postcards, Matcha: collection, Dusk: collection, Replay: replay, Studio: studio,
      };
      try {
        modal.querySelectorAll("canvas").forEach((canvas, i) => {
          const name = frames[i];
          drawFrame(canvas, image, name, faces[name], true, artwork.current[name], heart);
        });
        setPhoto(image);
      } catch { setFailed(true); }
    };
    image.onerror = () => setFailed(true);
    image.src = preview;
    return () => { closed = true; image.onload = image.onerror = null; modal.close(); };
  }, [preview]);

  useEffect(() => {
    if (!photo || !frame) return;
    let cancelled = false, url = "";
    try {
      const canvas = document.createElement("canvas");
      drawFrame(canvas, photo, frame, faces[frame], false, artwork.current[frame], artwork.current.heart);
      canvas.toBlob(blob => {
        if (cancelled) return;
        if (!blob) return setFailed(true);
        url = URL.createObjectURL(blob);
        setPng(url);
      }, "image/png");
    } catch { setFailed(true); }
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url); };
  }, [photo, frame]);

  function choose(next: BoothFrame | null) {
    if (next === frame) return;
    if (photo) setFailed(false);
    setPng("");
    setFrame(next);
  }
  const source = frame ? png : preview;
  return <dialog ref={dialog} className="booth-dialog" aria-labelledby="booth-title"
    onClose={event => { if (!event.currentTarget.open) onClose(); }}>
    <header>
      <div><small>WEAVELINK · GROUP B</small><h2 id="booth-title">Booth Moments</h2></div>
      <button type="button" className="dt-icon-btn" aria-label="Close" onClick={() => dialog.current?.close()}>×</button>
    </header>
    <div className="booth-body">
      <div className="booth-preview">
        {source ? <img src={source} alt="Your try-on preview"/> : failed
          ? <p role="alert">Could not prepare this frame. Try another or download without a frame.</p>
          : <Spinner label="Preparing your photo"/>}
      </div>
      <div className="booth-options">
        <div className="booth-heading">
          <strong id="frame-title">Choose a frame</strong>
          <button type="button" className="dt-link" aria-pressed={!frame} onClick={() => choose(null)}>No frame</button>
        </div>
        <div className="booth-frames" role="group" aria-labelledby="frame-title">
          {frames.map(name => <button type="button" key={name} aria-pressed={frame === name} onClick={() => choose(name)}>
            <canvas aria-hidden="true"/>{name}
          </button>)}
        </div>
        <div className="booth-actions" style={{ visibility: source ? "visible" : "hidden" }}>
          <a className="dt-btn dt-primary" href={source || undefined} download={`weavelink-${frame?.toLowerCase().replaceAll(" ", "-") ?? "try-on"}.png`}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>
            Download photo
          </a>
          <button type="button" className="dt-btn dt-primary booth-qr" disabled={!process.env.NEXT_PUBLIC_TRYON_KEY || !process.env.NEXT_PUBLIC_TRYON_REALTIME} aria-haspopup="dialog" onClick={() => setQr(true)}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 13v4h4v4h4M14 20v2M20 13v3h2"/></svg>
            Download via QR
          </button>
        </div>
      </div>
    </div>
    {qr && source && <PreviewQR preview={source} onClose={() => setQr(false)}/>}
  </dialog>;
}
