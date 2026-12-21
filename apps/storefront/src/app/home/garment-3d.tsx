"use client";

import { useEffect, useRef } from "react";
import { loadModelSpec, renderModel, type ModelLook } from "../designs/new/model-view";
import { SpinController } from "./spin-controller";

type Spot = { x: number; y: number; s: number };
type FrontFrame = {
  chest_mm: number;
  print_top_mm?: number;
  frames: { top: number; bot: number; cx: number; torso: number }[];
};

let demoLogo: Promise<ImageBitmap> | undefined;

function frontPrint(frameSet: FrontFrame, spot: Spot, image: ImageBitmap) {
  const frame = frameSet.frames[0];
  const mm = frameSet.chest_mm / frame.torso;
  const scale = spot.s * mm / Math.max(image.width, image.height);
  const w = image.width * scale, h = image.height * scale;
  return {
    image, w, h, side: "front",
    x: frameSet.chest_mm / 2 + (spot.x - frame.cx) * mm - w / 2,
    y: (spot.y - frame.top) * mm - (frameSet.print_top_mm ?? 116) - h / 2,
  };
}

export function Garment3D({ id, colour, spot, label, onReady, onFail }: {
  id: string;
  colour: string;
  spot: Spot;
  label: string;
  onReady: () => void;
  onFail: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const spin = useRef<SpinController | null>(null);
  const current = useRef({ colour, spot, onReady, onFail });
  current.current = { colour, spot, onReady, onFail };

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    const folder = id + "-spin-v1";
    let active = true;
    let cleanup: (() => void) | undefined;

    demoLogo ??= fetch("/brand/dony-mark.png").then(response => response.blob()).then(blob => createImageBitmap(blob));
    const frontFrame = fetch("/design-templates/" + folder + "/white/frames.json").then(response => response.json() as Promise<FrontFrame>);
    void Promise.all([loadModelSpec(folder), frontFrame, demoLogo]).then(([spec, frameSet, logo]) => {
      if (!active) return;
      if (!spec) {
        current.current.onFail();
        return;
      }

      let ready = false, pending = false;
      const frame = frameSet.frames[0];
      const surface = { front: { w: frameSet.chest_mm, h: (frame.bot - frame.top) * frameSet.chest_mm / frame.torso } };
      const controller = new SpinController({
        speed: 0,
        resume: Infinity,
        draw: angle => {
          if (pending) return false;
          pending = true;
          const { colour, spot } = current.current;
          const look: ModelLook = { colour: folder + "/" + colour, assets: [frontPrint(frameSet, spot, logo)], surface };
          void renderModel(target, spec, angle % 360, look).then(() => {
            if (active && !ready) {
              ready = true;
              controller.setSpeed(16);
              current.current.onReady();
            }
          }).catch(() => {
            if (active) {
              cleanup?.();
              current.current.onFail();
            }
          }).finally(() => { pending = false; });
          return true;
        },
      });
      spin.current = controller;
      cleanup = controller.attach(target);
    }).catch(() => { if (active) current.current.onFail(); });

    return () => {
      active = false;
      cleanup?.();
      spin.current = null;
    };
  }, [id]);

  useEffect(() => { spin.current?.invalidate(); }, [colour, spot]);

  return <canvas ref={canvas} width={640} height={640} role="img" aria-label={label} tabIndex={0}
    className="size-full cursor-grab touch-pan-y active:cursor-grabbing" />;
}
