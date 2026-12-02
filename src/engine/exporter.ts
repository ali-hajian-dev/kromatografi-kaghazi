/* eslint-disable @typescript-eslint/no-explicit-any */
// خروجی ویدیو: رندر فریم‌به‌فریم با WebCodecs (H.264/AAC در MP4 یا VP9/Opus در WebM) + جایگزین ضبط زنده
import { ArrayBufferTarget as Mp4Target, Muxer as Mp4Muxer } from "mp4-muxer";
import { ArrayBufferTarget as WebmTarget, Muxer as WebmMuxer } from "webm-muxer";
import { SR } from "./audio";
import { TOTAL } from "./timeline";

export interface ExportOpts {
  fps: number;
  canvas: HTMLCanvasElement;
  draw: (t: number) => void;
  audio: AudioBuffer;
  onProgress: (p: number, label: string) => void;
  signal: { cancelled: boolean };
}
export interface ExportResult {
  blob: Blob;
  ext: string;
  method: string;
}

const W = 1920,
  H = 1080;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function exportVideo(o: ExportOpts): Promise<ExportResult> {
  const w = window as any;
  const hasWC = typeof w.VideoEncoder !== "undefined" && typeof w.AudioEncoder !== "undefined" && typeof w.VideoFrame !== "undefined" && typeof w.AudioData !== "undefined";
  if (!hasWC) return realtime(o);
  const fps = o.fps;
  const bitrate = fps >= 60 ? 20_000_000 : 14_000_000;

  let mode: "mp4" | "webm" | null = null;
  let vcodec = "";
  try {
    const aac = await w.AudioEncoder.isConfigSupported({ codec: "mp4a.40.2", sampleRate: SR, numberOfChannels: 2, bitrate: 192000 });
    if (aac.supported) {
      for (const c of ["avc1.64002A", "avc1.640028", "avc1.4D4028", "avc1.42E028"]) {
        const s = await w.VideoEncoder.isConfigSupported({ codec: c, width: W, height: H, bitrate, framerate: fps });
        if (s.supported) {
          mode = "mp4";
          vcodec = c;
          break;
        }
      }
    }
    if (!mode) {
      const op = await w.AudioEncoder.isConfigSupported({ codec: "opus", sampleRate: SR, numberOfChannels: 2, bitrate: 160000 });
      if (op.supported) {
        for (const c of ["vp09.00.41.08", "vp09.00.40.08", "vp8"]) {
          const s = await w.VideoEncoder.isConfigSupported({ codec: c, width: W, height: H, bitrate, framerate: fps });
          if (s.supported) {
            mode = "webm";
            vcodec = c;
            break;
          }
        }
      }
    }
  } catch {
    mode = null;
  }
  if (!mode) return realtime(o);

  let target: any, muxer: any;
  if (mode === "mp4") {
    target = new Mp4Target();
    muxer = new Mp4Muxer({
      target,
      video: { codec: "avc", width: W, height: H },
      audio: { codec: "aac", numberOfChannels: 2, sampleRate: SR },
      fastStart: "in-memory",
    });
  } else {
    target = new WebmTarget();
    muxer = new WebmMuxer({
      target,
      video: { codec: vcodec.startsWith("vp8") ? "V_VP8" : "V_VP9", width: W, height: H, frameRate: fps },
      audio: { codec: "A_OPUS", numberOfChannels: 2, sampleRate: SR },
    });
  }

  let err: any = null;
  const venc = new w.VideoEncoder({ output: (c: any, m: any) => muxer.addVideoChunk(c, m), error: (e: any) => (err = e) });
  venc.configure({ codec: vcodec, width: W, height: H, bitrate, framerate: fps, latencyMode: "quality", ...(mode === "mp4" ? { avc: { format: "avc" } } : {}) });
  const aenc = new w.AudioEncoder({ output: (c: any, m: any) => muxer.addAudioChunk(c, m), error: (e: any) => (err = e) });
  aenc.configure({ codec: mode === "mp4" ? "mp4a.40.2" : "opus", sampleRate: SR, numberOfChannels: 2, bitrate: 192000 });

  const L = o.audio.getChannelData(0);
  const R = o.audio.getChannelData(1);
  const S = Math.min(o.audio.length, Math.round(TOTAL * SR));
  let apos = 0;
  const CH = 4800;
  const pumpAudio = (upToSec: number) => {
    const end = Math.min(S, Math.round(upToSec * SR));
    while (apos < end) {
      const n = Math.min(CH, S - apos);
      const data = new Float32Array(n * 2);
      data.set(L.subarray(apos, apos + n), 0);
      data.set(R.subarray(apos, apos + n), n);
      const ad = new w.AudioData({ format: "f32-planar", sampleRate: SR, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((apos / SR) * 1e6), data });
      aenc.encode(ad);
      ad.close();
      apos += n;
    }
  };

  const N = Math.round(TOTAL * fps);
  const t0 = performance.now();
  for (let i = 0; i < N; i++) {
    if (o.signal.cancelled) {
      try {
        venc.close();
        aenc.close();
      } catch {
        /* noop */
      }
      throw new Error("cancelled");
    }
    if (err) throw err;
    o.draw(i / fps);
    const frame = new w.VideoFrame(o.canvas, { timestamp: Math.round((i * 1e6) / fps), duration: Math.round(1e6 / fps) });
    venc.encode(frame, { keyFrame: i % (fps * 2) === 0 });
    frame.close();
    pumpAudio((i + 1) / fps + 0.3);
    while (venc.encodeQueueSize > 6) await sleep(2);
    if (i % 4 === 0) {
      const el = (performance.now() - t0) / 1000;
      const eta = i > 10 ? (el / i) * (N - i) : 0;
      o.onProgress(i / N, `رندر فریم ${i + 1} از ${N}` + (eta ? ` — حدود ${Math.ceil(eta)} ثانیه باقی مانده` : ""));
      await sleep(0);
    }
  }
  o.onProgress(0.99, "نهایی‌سازی فایل…");
  pumpAudio(TOTAL + 1);
  await venc.flush();
  await aenc.flush();
  muxer.finalize();
  venc.close();
  aenc.close();
  const type = mode === "mp4" ? "video/mp4" : "video/webm";
  return { blob: new Blob([target.buffer], { type }), ext: mode, method: mode === "mp4" ? "H.264 + AAC" : vcodec.startsWith("vp8") ? "VP8 + Opus" : "VP9 + Opus" };
}

// جایگزین: ضبط زنده با MediaRecorder (برای مرورگرهای بدون WebCodecs)
async function realtime(o: ExportOpts): Promise<ExportResult> {
  const stream: MediaStream = (o.canvas as any).captureStream(30);
  const ac = new AudioContext({ sampleRate: SR });
  const dest = ac.createMediaStreamDestination();
  const src = ac.createBufferSource();
  src.buffer = o.audio;
  src.connect(dest);
  dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  const cands = ["video/mp4;codecs=avc1,mp4a.40.2", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  const mime = cands.find((c) => (window as any).MediaRecorder?.isTypeSupported(c)) || "";
  const rec = new MediaRecorder(stream, { mimeType: mime || undefined, videoBitsPerSecond: 12_000_000, audioBitsPerSecond: 192000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<void>((r) => (rec.onstop = () => r()));
  rec.start(500);
  src.start();
  const t0 = performance.now();
  await new Promise<void>((res) => {
    const loop = () => {
      const t = (performance.now() - t0) / 1000;
      if (o.signal.cancelled || t >= TOTAL) return res();
      o.draw(t);
      o.onProgress(t / TOTAL, "ضبط زندهٔ ویدیو (مرورگر شما از رندر فریم‌به‌فریم پشتیبانی نمی‌کند)");
      requestAnimationFrame(loop);
    };
    loop();
  });
  rec.stop();
  await done;
  src.stop();
  ac.close();
  if (o.signal.cancelled) throw new Error("cancelled");
  const ext = mime.includes("mp4") ? "mp4" : "webm";
  return { blob: new Blob(chunks, { type: mime || "video/webm" }), ext, method: "ضبط زنده" };
}
