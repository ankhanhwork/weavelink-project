import { RealtimeClient } from "@supabase/realtime-js";

const hex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
const chunkSize = 192 * 1024, maxSize = 10 * 1024 * 1024 + 28;

// Only the QR fragment carries the key. The relay sees a separate topic and ciphertext.
export async function previewSession(code = hex(crypto.getRandomValues(new Uint8Array(32)))) {
  if (!/^[a-f0-9]{64}$/.test(code)) throw new Error("Invalid QR");
  const bytes = Uint8Array.from(code.match(/../g)!, pair => parseInt(pair, 16));
  const key = await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
  const topic = "preview-" + hex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
  return { code, key, topic };
}

export async function sealPreview(key: CryptoKey, png: ArrayBuffer) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, png);
  return new Blob([iv, encrypted]).arrayBuffer();
}

export async function openPreview(key: CryptoKey, data: ArrayBuffer) {
  const png = await crypto.subtle.decrypt({ name: "AES-GCM", iv: data.slice(0, 12) }, key, data.slice(12));
  if (hex(new Uint8Array(png, 0, 8)) !== "89504e470d0a1a0a") throw new Error("Invalid preview");
  return png;
}

type Source = { preview: string } | { code: string };
type Update = { qr: string } | { message: string } | { png: Blob };

export function transferPreview(source: Source, update: (state: Update) => void) {
  let client: RealtimeClient | undefined, stopped = false;
  const deadline = Date.now() + 120000;
  const timer = setTimeout(fail, 120000);
  function stop() {
    stopped = true;
    clearTimeout(timer);
    window.removeEventListener("pagehide", stop);
    void client?.disconnect();
  }
  function finish(result: Update) {
    if (stopped) return;
    stop();
    update(result);
  }
  function fail() {
    finish({ message: "QR unavailable or expired. Open a new code on the try-on page." });
  }
  async function start() {
    const { code, key, topic } = await previewSession("code" in source ? source.code : undefined);
    if (stopped) return;
    client = new RealtimeClient(process.env.NEXT_PUBLIC_TRYON_REALTIME!.replace(/^https:/, "wss:") + "/realtime/v1", {
      params: { apikey: process.env.NEXT_PUBLIC_TRYON_KEY },
    });
    const channel = client.channel(topic, { config: { broadcast: { ack: true } } });
    async function send(event: string, payload: object = {}) {
      if (stopped || Date.now() >= deadline || await channel.send({ type: "broadcast", event, payload }) !== "ok") {
        throw new Error("Transfer interrupted");
      }
    }
    if ("preview" in source) {
      const { preview } = source;
      let sending = false, pending = false;
      let data: ArrayBuffer | undefined;
      async function share() {
        if (stopped || Date.now() >= deadline) return;
        if (sending) { pending = true; return; }
        sending = true;
        data ??= await sealPreview(key, await (await fetch(preview)).arrayBuffer());
        // One broadcast serves all waiting phones. Replay once for anyone joining mid-stream.
        do {
          pending = false;
          await send("start");
          for (let i = 0; i < data.byteLength; i += chunkSize) {
            await send("chunk", data.slice(i, i + chunkSize));
          }
          await send("end");
        } while (pending);
        sending = false;
      }
      channel.on("broadcast", { event: "ready" }, () => void share().catch(fail));
    } else {
      const chunks: ArrayBuffer[] = [];
      let size = 0;
      let phase: "waiting" | "receiving" | "complete" = "waiting";
      channel.on("broadcast", { event: "start" }, () => {
        if (phase === "waiting") phase = "receiving";
      });
      channel.on("broadcast", { event: "chunk" }, ({ payload }) => {
        if (phase !== "receiving") return;
        if (!(payload instanceof ArrayBuffer) || !payload.byteLength || (size += payload.byteLength) > maxSize) return fail();
        chunks.push(payload);
      });
      async function receive() {
        if (phase !== "receiving") return;
        phase = "complete";
        const png = await openPreview(key, await new Blob(chunks).arrayBuffer());
        finish({ png: new Blob([png], { type: "image/png" }) });
      }
      channel.on("broadcast", { event: "end" }, () => void receive().catch(fail));
    }
    channel.subscribe(status => {
      if (stopped) return;
      if (status !== "SUBSCRIBED") return fail();
      if ("preview" in source) update({ qr: location.origin + "/try-on-download#" + code });
      else void send("ready").catch(fail);
    });
  }
  window.addEventListener("pagehide", stop);
  void start().catch(fail);
  return stop;
}
