"use client";

import { useEffect, useRef, useState } from "react";
import { transferPreview } from "../../lib/preview-transfer";

export default function DownloadPreview() {
  const code = useRef<string | null>(null);
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("Receiving preview…");

  useEffect(() => {
    code.current ??= location.hash.slice(1);
    history.replaceState(history.state, "", location.pathname);
    let local = "";
    const stop = transferPreview({ code: code.current }, state => {
      if ("message" in state) setMessage(state.message);
      if ("png" in state) {
        local = URL.createObjectURL(state.png);
        setUrl(local);
      }
    });
    return () => { stop(); if (local) URL.revokeObjectURL(local); };
  }, []);

  return <main className="tryon-download">
    <h1>Your try-on preview</h1>
    <div role="status">
      {url ? <>
        <img src={url} alt="AI preview of you wearing the design"/>
        <a className="dt-btn dt-primary" href={url} download="try-on-preview.png">Download this preview</a>
      </> : <p>{message}</p>}
    </div>
  </main>;
}
