"use client";

import { useEffect, useRef } from "react";
import { loadModelSpec, prepareModel, renderModel, type ModelLook, type ModelSpec } from "../designs/new/model-view";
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
  const displayed = useRef<{ id: string; spec: ModelSpec; look: ModelLook } | null>(null);
  const current = useRef({ id, colour, spot, onReady, onFail });
  current.current = { id, colour, spot, onReady, onFail };

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let active = true, pending = false, firstFrame = true;
    const controller = new SpinController({
      speed: 0,
      resume: Infinity,
      draw: angle => {
        const garment = displayed.current;
        if (!garment) return true;
        if (pending) return false;
        pending = true;
        void renderModel(target, garment.spec, angle % 360, garment.look).then(() => {
          if (active && firstFrame) {
            firstFrame = false;
            controller.setSpeed(16);
            current.current.onReady();
          }
        }).catch(() => { if (active) current.current.onFail(); })
          .finally(() => { pending = false; });
        return true;
      },
    });
    spin.current = controller;
    const detach = controller.attach(target);
    return () => { active = false; detach(); spin.current = null; };
  }, []);

  useEffect(() => {
    let active = true;
    const folder = id + "-spin-v1";
    demoLogo ??= fetch("/brand/dony-mark.png").then(response => response.blob()).then(blob => createImageBitmap(blob));
    const frames = fetch("/design-templates/" + folder + "/white/frames.json").then(response => response.json() as Promise<FrontFrame>);
    const model = loadModelSpec(folder).then(async spec => {
      if (!spec) throw new Error("Missing garment model");
      await prepareModel(spec);
      return spec;
    });
    void Promise.all([model, frames, demoLogo]).then(([spec, frameSet, logo]) => {
      if (!active) return;
      const frame = frameSet.frames[0];
      const surface = { front: { w: frameSet.chest_mm, h: (frame.bot - frame.top) * frameSet.chest_mm / frame.torso } };
      const { colour, spot } = current.current;
      displayed.current = { id, spec, look: { colour: folder + "/" + colour, assets: [frontPrint(frameSet, spot, logo)], surface } };
      spin.current?.invalidate();
      updatePrint.current = (colour, spot) => {
        if (displayed.current?.id !== id) return;
        displayed.current.look = { colour: folder + "/" + colour, assets: [frontPrint(frameSet, spot, logo)], surface };
        spin.current?.invalidate();
      };
    }).catch(() => { if (active) current.current.onFail(); });
    return () => { active = false; };
  }, [id]);

  const updatePrint = useRef<(colour: string, spot: Spot) => void>(() => {});
  useEffect(() => { if (displayed.current?.id === id) updatePrint.current(colour, spot); }, [id, colour, spot]);

  return <canvas ref={canvas} width={640} height={640} role="img" aria-label={label} tabIndex={0}
    className="size-full cursor-grab touch-pan-y active:cursor-grabbing" />;
}
