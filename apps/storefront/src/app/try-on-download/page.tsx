"use client";

import { useEffect, useRef, useState } from "react";
import { transferPreview } from "../../lib/preview-transfer";

export default function DownloadPreview() {
  const code = useRef<string | null>(null);
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("Receiving preview…");

  useEffect(() => {
    let local = "";
    let stop: (() => void) | undefined;
    function clear() {
      stop?.();
      if (local) URL.revokeObjectURL(local);
      local = "";
    }
    function receive() {
      clear();
      code.current = location.hash.slice(1) || code.current || "";
      history.replaceState(history.state, "", location.pathname);
      setUrl("");
      setMessage("Receiving preview…");
      stop = transferPreview({ code: code.current }, state => {
        if ("message" in state) setMessage(state.message);
        if ("png" in state) {
          local = URL.createObjectURL(state.png);
          setUrl(local);
        }
      });
    }
    receive();
    // A scanner can reuse this tab and change only the URL fragment.
    window.addEventListener("hashchange", receive);
    return () => { window.removeEventListener("hashchange", receive); clear(); };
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
