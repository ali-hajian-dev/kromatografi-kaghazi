/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useRef, useState } from "react";
import { renderAudio } from "./engine/audio";
import { exportVideo } from "./engine/exporter";
import { loadAssets } from "./engine/loadAssets";
import { renderFrame } from "./engine/render";
import { CHAPTERS, TOTAL } from "./engine/timeline";

const FA = "۰۱۲۳۴۵۶۷۸۹";
const fa = (s: string | number) => String(s).replace(/\d/g, (d) => FA[+d]);
const fmt = (t: number) => {
  const m = Math.floor(t / 60),
    s = Math.floor(t % 60);
  return fa(`${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
};
const POSTER = 7.4;

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const audioBuf = useRef<AudioBuffer | null>(null);
  const ac = useRef<AudioContext | null>(null);
  const gain = useRef<GainNode | null>(null);
  const src = useRef<AudioBufferSourceNode | null>(null);
  const startAt = useRef(0);
  const offset = useRef(0);
  const playingRef = useRef(false);
  const poster = useRef(true);
  const raf = useRef(0);
  const exporting = useRef(false);
  const cancel = useRef({ cancelled: false });
  const booted = useRef(false);

  const [ready, setReady] = useState(false);
  const [loadMsg, setLoadMsg] = useState("در حال بارگذاری فونت و تصاویر…");
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [fps, setFps] = useState(60);
  const [exp, setExp] = useState<{ p: number; label: string } | null>(null);
  const [result, setResult] = useState<{ url: string; ext: string; size: number; method: string } | null>(null);
  const [error, setError] = useState("");

  const draw = useCallback((t: number) => {
    const c = ctxRef.current;
    if (c) renderFrame(c, t);
  }, []);

  // بارگذاری
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    (async () => {
      try {
        await loadAssets();
        ctxRef.current = canvasRef.current!.getContext("2d", { alpha: false })!;
        setLoadMsg("آماده‌سازی افکت‌های بصری…");
        await new Promise((r) => setTimeout(r, 30));
        draw(POSTER);
        draw(60);
        setLoadMsg("ساخت طراحی صوتی اختصاصی…");
        await new Promise((r) => setTimeout(r, 30));
        audioBuf.current = await renderAudio();
        draw(POSTER);
        setReady(true);
      } catch (e: any) {
        setError("خطا در بارگذاری: " + (e?.message || e));
      }
    })();
  }, [draw]);

  const curTime = () => {
    if (!playingRef.current || !ac.current) return offset.current;
    return offset.current + (ac.current.currentTime - startAt.current);
  };

  const stopSrc = () => {
    try {
      src.current?.stop();
    } catch {
      /* noop */
    }
    src.current?.disconnect();
    src.current = null;
  };

  const startSrc = (from: number) => {
    if (!ac.current) {
      ac.current = new AudioContext();
      gain.current = ac.current.createGain();
      gain.current.connect(ac.current.destination);
    }
    if (ac.current.state === "suspended") ac.current.resume();
    gain.current!.gain.value = muted ? 0 : 1;
    stopSrc();
    const s = ac.current.createBufferSource();
    s.buffer = audioBuf.current;
    s.connect(gain.current!);
    s.start(0, Math.max(0, from));
    src.current = s;
    offset.current = from;
    startAt.current = ac.current.currentTime;
  };

  const loop = useCallback(() => {
    if (!playingRef.current) return;
    const t = curTime();
    if (t >= TOTAL) {
      pause(TOTAL - 0.02);
      return;
    }
    draw(t);
    setTime(t);
    raf.current = requestAnimationFrame(loop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draw]);

  const play = () => {
    if (!ready || exporting.current) return;
    poster.current = false;
    let from = offset.current;
    if (from >= TOTAL - 0.1) from = 0;
    startSrc(from);
    playingRef.current = true;
    setPlaying(true);
    raf.current = requestAnimationFrame(loop);
  };
  function pause(at?: number) {
    const t = at ?? curTime();
    playingRef.current = false;
    cancelAnimationFrame(raf.current);
    stopSrc();
    offset.current = t;
    setPlaying(false);
    setTime(t);
    draw(t);
  }
  const seek = (t: number) => {
    poster.current = false;
    t = Math.min(TOTAL - 0.02, Math.max(0, t));
    offset.current = t;
    setTime(t);
    if (playingRef.current) {
      startSrc(t);
    } else draw(t);
  };

  useEffect(() => {
    if (gain.current) gain.current.gain.value = muted ? 0 : 1;
  }, [muted]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" && (e.target as HTMLElement).tagName !== "BUTTON" && (e.target as HTMLElement).tagName !== "SELECT") {
        e.preventDefault();
        if (playingRef.current) pause();
        else play();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const startExport = async () => {
    if (!ready || exporting.current) return;
    if (playingRef.current) pause();
    exporting.current = true;
    cancel.current = { cancelled: false };
    setError("");
    if (result) URL.revokeObjectURL(result.url);
    setResult(null);
    setExp({ p: 0, label: "آماده‌سازی رندر…" });
    try {
      const r = await exportVideo({
        fps,
        canvas: canvasRef.current!,
        draw,
        audio: audioBuf.current!,
        signal: cancel.current,
        onProgress: (p, label) => setExp({ p, label }),
      });
      setResult({ url: URL.createObjectURL(r.blob), ext: r.ext, size: r.blob.size, method: r.method });
    } catch (e: any) {
      if (e?.message !== "cancelled") setError("رندر ناموفق بود: " + (e?.message || e));
    } finally {
      exporting.current = false;
      setExp(null);
      draw(offset.current);
    }
  };

  const fullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.();
  };

  const chapterIdx = CHAPTERS.reduce((a, c, i) => (time >= c.start ? i : a), 0);
  const pct = (time / TOTAL) * 100;

  return (
    <div className="min-h-screen relative overflow-x-hidden" dir="rtl">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -top-40 right-[-10%] h-[600px] w-[600px] rounded-full bg-[#4fd8ff]/10 blur-[120px]" />
        <div className="absolute bottom-[-20%] left-[-10%] h-[700px] w-[700px] rounded-full bg-[#8f6bff]/10 blur-[140px]" />
        <div className="absolute top-1/3 left-1/3 h-[400px] w-[400px] rounded-full bg-[#ff3f8e]/5 blur-[120px]" />
      </div>

      <header className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-5 pt-6 pb-4">
        <div className="flex items-center gap-4">
          <div className="spectrum h-12 w-12 rounded-2xl p-[2px]">
            <div className="flex h-full w-full items-center justify-center rounded-2xl bg-[#050b16] text-2xl">🧪</div>
          </div>
          <div>
            <h1 className="text-2xl font-black leading-tight md:text-3xl">کروماتوگرافی کاغذی؛ راز پنهان رنگ‌ها</h1>
            <p className="text-sm text-slate-400 md:text-base">موشن‌گرافیک علمی و سینمایی — هفته آزمایشگاه · علم، جست‌وجو، آینده روشن</p>
          </div>
        </div>
        <div className="rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-slate-300">
          {fa(1920)}×{fa(1080)} · {fa(TOTAL)} ثانیه · ۱۶:۹
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-5 pb-12">
        {/* صحنه */}
        <div ref={stageRef} className="relative overflow-hidden rounded-3xl border border-white/10 bg-black shadow-[0_30px_120px_rgba(40,120,200,0.25)]">
          <canvas ref={canvasRef} width={1920} height={1080} className="block h-auto w-full" style={{ aspectRatio: "16/9" }} />
          {!ready && !error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-[#02060d]/95">
              <div className="h-14 w-14 animate-spin rounded-full border-4 border-white/10 border-t-[#4fd8ff]" />
              <div className="text-lg text-slate-200">{loadMsg}</div>
            </div>
          )}
          {ready && !playing && !exp && (
            <button onClick={play} aria-label="پخش" className="group absolute inset-0 flex items-center justify-center bg-black/10 transition hover:bg-black/25">
              <span className="flex h-24 w-24 items-center justify-center rounded-full border border-white/40 bg-white/10 backdrop-blur-md transition group-hover:scale-110 group-hover:bg-white/20">
                <svg width="38" height="38" viewBox="0 0 24 24" fill="#fff" style={{ transform: "scaleX(-1)" }}>
                  <path d="M6 4l14 8-14 8z" />
                </svg>
              </span>
            </button>
          )}
          {exp && (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-5 pt-14">
              <div className="mb-2 flex items-center justify-between text-sm md:text-base">
                <span className="font-bold text-[#4fd8ff]">در حال رندر ویدیوی نهایی…</span>
                <span className="text-slate-200">{fa(Math.round(exp.p * 100))}٪</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div className="spectrum h-full rounded-full transition-[width]" style={{ width: `${exp.p * 100}%` }} />
              </div>
              <div className="mt-2 text-xs text-slate-300 md:text-sm">{exp.label}</div>
            </div>
          )}
        </div>

        {/* کنترل‌ها */}
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur">
          <div className="flex items-center gap-4">
            <button
              onClick={() => (playing ? pause() : play())}
              disabled={!ready || !!exp}
              aria-label={playing ? "توقف" : "پخش"}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#4fd8ff] to-[#8f6bff] text-white shadow-lg shadow-cyan-500/30 transition hover:scale-105 disabled:opacity-40"
            >
              {playing ? (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="#fff">
                  <rect x="5" y="4" width="5" height="16" rx="1.5" />
                  <rect x="14" y="4" width="5" height="16" rx="1.5" />
                </svg>
              ) : (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="#fff" style={{ transform: "scaleX(-1)" }}>
                  <path d="M6 4l14 8-14 8z" />
                </svg>
              )}
            </button>
            <div className="w-24 shrink-0 text-center text-sm tabular-nums text-slate-200">
              {fmt(time)} / {fmt(TOTAL)}
            </div>
            <div className="relative flex-1" dir="rtl">
              <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[6px] -translate-y-1/2 overflow-hidden rounded bg-white/10">
                <div className="spectrum absolute inset-y-0 right-0 rounded" style={{ width: `${pct}%` }} />
              </div>
              {CHAPTERS.slice(1).map((c) => (
                <div key={c.start} className="pointer-events-none absolute top-1/2 h-4 w-[2px] -translate-y-1/2 bg-white/50" style={{ right: `${(c.start / TOTAL) * 100}%` }} />
              ))}
              <input className="tl" type="range" min={0} max={TOTAL} step={0.01} value={time} disabled={!ready || !!exp} onChange={(e) => seek(parseFloat(e.target.value))} aria-label="تایم‌لاین" />
            </div>
            <button onClick={() => setMuted((m) => !m)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-lg transition hover:bg-white/15" aria-label="صدا">
              {muted ? "🔇" : "🔊"}
            </button>
            <button onClick={fullscreen} className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-lg transition hover:bg-white/15 sm:flex" aria-label="تمام‌صفحه">
              ⛶
            </button>
          </div>

          {/* پرده‌ها */}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {CHAPTERS.map((c, i) => (
              <button
                key={c.title}
                disabled={!ready || !!exp}
                onClick={() => seek(c.start + 0.05)}
                className={`rounded-xl border px-3 py-2 text-sm transition ${i === chapterIdx ? "border-[#4fd8ff]/70 bg-[#4fd8ff]/15 text-white" : "border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/10"}`}
              >
                <span className="block text-xs text-slate-500">پردهٔ {fa(i + 1)}</span>
                {c.title}
              </button>
            ))}
          </div>
        </div>

        {/* خروجی */}
        <section className="mt-4 rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.05] to-white/[0.02] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black">خروجی ویدیو با کیفیت ۱۰۸۰p</h2>
              <p className="mt-1 max-w-2xl text-sm leading-7 text-slate-400">
                رندر دقیق فریم‌به‌فریم همراه با صدا؛ خروجی MP4 (H.264 + AAC) و در صورت نبود پشتیبانی، WebM. مدت رندر بسته به سرعت دستگاه چند دقیقه است و تا پایان کار این صفحه را باز نگه دارید.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex overflow-hidden rounded-xl border border-white/15 text-sm">
                {[30, 60].map((f) => (
                  <button key={f} disabled={!!exp} onClick={() => setFps(f)} className={`px-4 py-2 transition ${fps === f ? "bg-[#4fd8ff]/25 text-white" : "bg-white/5 text-slate-400 hover:bg-white/10"}`}>
                    {fa(f)} فریم بر ثانیه
                  </button>
                ))}
              </div>
              {exp ? (
                <button onClick={() => (cancel.current.cancelled = true)} className="rounded-xl border border-red-400/50 bg-red-500/10 px-6 py-3 font-bold text-red-200 transition hover:bg-red-500/20">
                  لغو رندر
                </button>
              ) : (
                <button
                  onClick={startExport}
                  disabled={!ready}
                  className="rounded-xl bg-gradient-to-l from-[#ff3f8e] via-[#8f6bff] to-[#4fd8ff] px-7 py-3 font-black text-white shadow-lg shadow-fuchsia-500/20 transition hover:scale-[1.03] disabled:opacity-40"
                >
                  🎬 رندر و ساخت ویدیو
                </button>
              )}
            </div>
          </div>
          {error && <div className="mt-4 rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200">{error}</div>}
          {result && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-4">
              <div>
                <div className="font-bold text-emerald-200">✅ ویدیو آماده است</div>
                <div className="text-sm text-emerald-100/80">
                  قالب {result.ext.toUpperCase()} · {result.method} · حجم {fa((result.size / 1048576).toFixed(1))} مگابایت
                </div>
              </div>
              <a href={result.url} download={`chromatography-ali-hajian-1080p${fps}.${result.ext}`} className="rounded-xl bg-emerald-400 px-6 py-3 font-black text-emerald-950 transition hover:scale-105">
                ⬇ دانلود ویدیو
              </a>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
