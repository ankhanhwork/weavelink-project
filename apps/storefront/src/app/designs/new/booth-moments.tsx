"use client";
import {Icon} from "@weavelink/auth/icon";

import dynamic from "next/dynamic";
import { Bangers, Cherry_Bomb_One, Dancing_Script, Dela_Gothic_One, Great_Vibes, Lobster, Oswald, Pacifico, Pattaya } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import { drawFrame, fitPhoto, boothFrames as frames, type BoothDetails, type PhotoView } from "./booth-frame";
import { Spinner } from "./spinner";

const PreviewQR = dynamic(() => import("./preview-qr"));
// One typeface per frame. All of them carry Vietnamese glyphs.
const lobster = Lobster({ weight: "400", preload: false });
const bangers = Bangers({ weight: "400", preload: false });
const pattaya = Pattaya({ weight: "400", preload: false });
const gothic = Dela_Gothic_One({ weight: "400", preload: false });
const oswald = Oswald({ weight: "600", preload: false });
const pacifico = Pacifico({ weight: "400", preload: false });
const dancing = Dancing_Script({ weight: "700", preload: false });
const vibes = Great_Vibes({ weight: "400", preload: false });
const cherry = Cherry_Bomb_One({ weight: "400", preload: false });
type BoothFrame = typeof frames[number];
export const faces = {
  Polo: pacifico.style, Stitch: bangers.style, VJCBI: lobster.style, LMS: lobster.style,
  "New Year": pattaya.style, Hanami: gothic.style,
  Black: oswald.style, Dots: pacifico.style, White: dancing.style, Bow: vibes.style, Meow: cherry.style,
};

export default function BoothMoments({ preview, onClose }: { preview: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const artwork = useRef<Partial<Record<BoothFrame | "heart", HTMLImageElement>>>({});
  const details = useRef<BoothDetails>({});
  const [photo, setPhoto] = useState<HTMLImageElement>();
  const [frame, setFrame] = useState<BoothFrame | null>(frames[0]);
  const [png, setPng] = useState("");
  const [failed, setFailed] = useState(false);
  const [qr, setQr] = useState(false);
  const [view, setView] = useState<PhotoView>({ zoom: 1, x: 0, y: 0 });
  const live = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    const image = new Image();
    const banner = new Image(), badge = new Image();
    const mascot = new Image(), polo = new Image(), heart = new Image();
    const fuji = new Image(), poloCaption = new Image();
    const cats = [1, 2, 3, 4].map(n => Object.assign(new Image(), { src: `/brand/booth-cat-${n}.webp` }));
    poloCaption.src = "/brand/booth-polo-caption.webp";
    fuji.src = "/brand/booth-fuji.jpg";
    heart.src = "/brand/booth-heart.webp";
    polo.src = "/brand/booth-dony.webp";
    mascot.src = "/images/showroom/mascot-hello.webp";
    banner.src = "/brand/vjcbi.png";
    badge.src = "/brand/vjcbi-round.png";
    let closed = false;
    image.onload = async () => {
      // Canvas exports are snapshots. Wait for the Vietnamese glyphs before drawing.
      await Promise.allSettled([...cats.map(cat => cat.decode()), fuji.decode(), heart.decode(), polo.decode(), poloCaption.decode(), mascot.decode(), banner.decode(), badge.decode(), ...Array.from(new Set(Object.values(faces)), face =>
        document.fonts.load(`${face.fontStyle ?? "normal"} ${face.fontWeight} 96px ${face.fontFamily}`, "WeaveLink Cảm ơn bạn ありがとう桜"))]);
      if (closed) return;
      details.current = { cats, poloCaption };
      artwork.current = {
        Stitch: mascot, Polo: polo, heart, VJCBI: banner, LMS: badge,
        Hanami: fuji,
      };
      try {
        modal.querySelectorAll<HTMLCanvasElement>(".booth-frames canvas").forEach((canvas, i) => {
          const name = frames[i];
          drawFrame(canvas, image, name, faces[name], true, artwork.current[name], heart, details.current);
        });
        setView({ zoom: 1, x: 0, y: 0 });
        setPhoto(image);
      } catch { setFailed(true); }
    };
    image.onerror = () => setFailed(true);
    image.src = preview;
    return () => { closed = true; image.onload = image.onerror = null; modal.close(); };
  }, [preview]);

  useEffect(() => {
    const canvas = live.current;
    if (!canvas || !photo || !frame) return;
    let cancelled = false, timer: number | undefined;
    try {
      drawFrame(canvas, photo, frame, faces[frame], false, artwork.current[frame], artwork.current.heart, details.current, view);
      // Encode once the dragging pauses; the canvas itself follows every move.
      timer = window.setTimeout(() => canvas.toBlob(blob => {
        if (cancelled) return;
        if (!blob) return setFailed(true);
        setPng(URL.createObjectURL(blob));
      }, "image/png"), 150);
    } catch { setFailed(true); }
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [photo, frame, view]);
  useEffect(() => () => { if (png) URL.revokeObjectURL(png); }, [png]);

  function adjust(change: (current: PhotoView) => PhotoView) {
    if (!photo) return;
    setView(current => {
      const { zoom, x, y } = fitPhoto(photo.naturalWidth, photo.naturalHeight, change(current));
      return { zoom, x, y };
    });
  }
  const zoomBy = (factor: number) => adjust(current => ({ ...current, zoom: current.zoom * factor }));
  const endDrag = () => { drag.current = null; };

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
      <button type="button" className="dt-icon-btn" aria-label="Close" onClick={() => dialog.current?.close()}><Icon name="close" /></button>
    </header>
    <div className="booth-body">
      <div className="booth-preview">
        {failed && frame ? <p role="alert">Could not prepare this frame. Try another or download without a frame.</p>
          : !frame ? <img src={preview} alt="Your try-on preview"/>
          : photo ? <>
            <canvas ref={live} className="booth-live" role="img" aria-label="Your try-on preview. Drag to move the photo."
              onPointerDown={event => {
                event.currentTarget.setPointerCapture(event.pointerId);
                drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
              }}
              onPointerMove={event => {
                const from = drag.current;
                if (!from || from.id !== event.pointerId) return;
                const unit = 1000 / event.currentTarget.clientWidth;
                const dx = (event.clientX - from.x) * unit, dy = (event.clientY - from.y) * unit;
                drag.current = { id: from.id, x: event.clientX, y: event.clientY };
                adjust(current => ({ ...current, x: current.x + dx, y: current.y + dy }));
              }}
              onPointerUp={endDrag} onPointerCancel={endDrag}/>
            <div className="booth-zoom" role="group" aria-label="Adjust photo">
              <button type="button" aria-label="Zoom in" onClick={() => zoomBy(1.15)}><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/></svg></button>
              <button type="button" aria-label="Zoom out" onClick={() => zoomBy(1 / 1.15)}><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/></svg></button>
              <button type="button" aria-label="Reset photo position" onClick={() => setView({ zoom: 1, x: 0, y: 0 })}><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5"/></svg></button>
            </div>
          </>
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
