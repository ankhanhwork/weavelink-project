"use client";

import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { transferPreview } from "../../../lib/preview-transfer";

export default function PreviewQR({ preview, onClose }: { preview: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [qr, setQr] = useState("");
  const [message, setMessage] = useState("Preparing QR code…");

  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    const stop = transferPreview({ preview }, state => {
      setQr("qr" in state ? state.qr : "");
      setMessage("message" in state ? state.message : "");
    });
    return () => { stop(); modal.close(); };
  }, [preview]);

  return <dialog className="tryon-qr-dialog" ref={dialog} aria-labelledby="qr-title"
    onClose={event => { if (!event.currentTarget.open) onClose(); }}>
    <h2 id="qr-title">Download on your phone</h2>
    <div role="status">
      {qr ? <>
        <QRCodeSVG value={qr} size={244} marginSize={4} level="M" title="Download preview via QR"/>
        <p>Multiple phones can scan this code for 2 minutes. Keep this window open while sharing.</p>
        <p>Anyone who scans can download this preview. Close this window to stop sharing.</p>
      </> : <p>{message}</p>}
    </div>
    <button type="button" className="dt-btn" onClick={() => dialog.current?.close()}>Close</button>
  </dialog>;
}
