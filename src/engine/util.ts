/* eslint-disable @typescript-eslint/no-explicit-any */
// ابزارهای مشترک موتور انیمیشن: ریاضی، نویز، تایپوگرافی فارسی (RTL)، پنل‌ها، ذرات
import { A } from "./assets";

export const W = 1920;
export const H = 1080;
export const FONT = 'Vazirmatn, "Vazir", Tahoma, sans-serif';
export type Ctx = CanvasRenderingContext2D;

export const caps = { filter: true };

export const C = {
  cyan: "#4fd8ff",
  mag: "#ff3f8e",
  yel: "#ffc83d",
  vio: "#8f6bff",
  lime: "#8dff7a",
  white: "#eef6ff",
  mute: "rgba(200,222,245,0.82)",
  amber: "#ffb347",
};

// ---------- canvas factory (قابل جایگزینی برای تست) ----------
let factory = (w: number, h: number): any => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};
export const setCanvasFactory = (f: (w: number, h: number) => any) => {
  factory = f;
};
export const makeCanvas = (w: number, h: number): any => factory(w, h);

// ---------- ریاضی ----------
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInCubic = (t: number) => Math.pow(clamp(t), 3);
export const easeInOut = (t: number) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(t)));
export const easeOutBack = (t: number) => {
  t = clamp(t);
  const c1 = 1.70158,
    c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
/** پنجرهٔ ذوزنقه‌ای: ورود a→b، خروج c→d */
export const ramp = (t: number, a: number, b: number, c: number, d: number) =>
  smooth(seg(t, a, b)) * (1 - smooth(seg(t, c, d)));

export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function vnoise(x: number) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i), hash(i + 1), u) * 2 - 1;
}
export const spec = (h: number, a = 1, l = 60, s = 100) => `hsla(${((h % 360) + 360) % 360},${s}%,${l}%,${a})`;
export const rgba = (c: number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

const FA = "۰۱۲۳۴۵۶۷۸۹";
export const fa = (n: number | string) => String(n).replace(/\d/g, (d) => FA[+d]);

// ---------- مسیرها ----------
export function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function blobPath(ctx: Ctx, cx: number, cy: number, r: number, seed: number, t: number, amp = 0.16) {
  const N = 120;
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const k =
      1 +
      amp * Math.sin(3 * a + seed + t * 1.3) +
      amp * 0.7 * Math.sin(5 * a - seed * 1.7 - t * 1.9) +
      amp * 0.45 * Math.sin(9 * a + seed * 2.3 + t * 2.4) +
      amp * 0.25 * Math.sin(17 * a - seed + t * 3.1);
    const rad = r * k;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

// ---------- تصویر ----------
export function drawCover(ctx: Ctx, img: any, x: number, y: number, w: number, h: number, zoom = 1, ox = 0, oy = 0) {
  if (!img) return;
  const iw = img.width,
    ih = img.height;
  const s = Math.max(w / iw, h / ih) * zoom;
  const dw = iw * s,
    dh = ih * s;
  ctx.drawImage(img, x + (w - dw) / 2 + ox, y + (h - dh) / 2 + oy, dw, dh);
}

// ---------- تایپوگرافی فارسی ----------
export interface TextOpts {
  size: number;
  weight?: number;
  color?: any;
  align?: CanvasTextAlign;
  alpha?: number;
  glow?: string;
  glowBlur?: number;
  blur?: number;
  baseline?: CanvasTextBaseline;
}
export function setFont(ctx: Ctx, weight: number, size: number) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  (ctx as any).direction = "rtl";
}
export function tw(ctx: Ctx, s: string, size: number, weight = 400) {
  ctx.save();
  setFont(ctx, weight, size);
  const w = ctx.measureText(s).width;
  ctx.restore();
  return w;
}
export function text(ctx: Ctx, s: string, x: number, y: number, o: TextOpts) {
  if ((o.alpha ?? 1) <= 0.003) return;
  ctx.save();
  setFont(ctx, o.weight ?? 400, o.size);
  ctx.textAlign = o.align ?? "center";
  ctx.textBaseline = o.baseline ?? "middle";
  ctx.globalAlpha *= clamp(o.alpha ?? 1);
  if (o.blur && o.blur > 0.4 && caps.filter) (ctx as any).filter = `blur(${o.blur.toFixed(1)}px)`;
  if (o.glow) {
    ctx.shadowColor = o.glow;
    ctx.shadowBlur = o.glowBlur ?? 30;
  }
  ctx.fillStyle = o.color ?? "#fff";
  ctx.fillText(s, x, y);
  ctx.restore();
}

export interface WordOpts {
  delay?: number;
  stagger?: number;
  dur?: number;
  rise?: number;
  color?: any;
  fill?: (x0: number, x1: number) => any;
  glow?: string;
  glowBlur?: number;
  align?: "center" | "right";
  exitAt?: number;
  exitDur?: number;
  alpha?: number;
}
/** تایپوگرافی سینتیک: ورود کلمه‌به‌کلمه (از راست به چپ) با فوکوس و صعود */
export function words(ctx: Ctx, s: string, x: number, y: number, size: number, weight: number, t: number, o: WordOpts = {}) {
  const ws = s.split(" ");
  ctx.save();
  setFont(ctx, weight, size);
  const widths = ws.map((w) => ctx.measureText(w).width);
  ctx.restore();
  const gap = size * 0.3;
  const total = widths.reduce((a, b) => a + b, 0) + gap * (ws.length - 1);
  let xr = (o.align ?? "center") === "center" ? x + total / 2 : x;
  const fillStyle = o.fill ? o.fill(xr - total, xr) : o.color ?? "#fff";
  const d0 = o.delay ?? 0,
    st = o.stagger ?? 0.18,
    du = o.dur ?? 0.85;
  const ex = o.exitAt !== undefined ? easeInOut(seg(t, o.exitAt, o.exitAt + (o.exitDur ?? 0.6))) : 0;
  for (let i = 0; i < ws.length; i++) {
    const p = easeOutCubic(seg(t, d0 + i * st, d0 + i * st + du));
    const a = p * (1 - ex) * (o.alpha ?? 1);
    if (a > 0.003) {
      text(ctx, ws[i], xr, y + (1 - p) * (o.rise ?? size * 0.7) - ex * size * 0.35, {
        size,
        weight,
        align: "right",
        color: fillStyle,
        alpha: a,
        blur: (1 - p) * 16 + ex * 12,
        glow: o.glow,
        glowBlur: o.glowBlur,
      });
    }
    xr -= widths[i] + gap;
  }
}

export function wrap(ctx: Ctx, s: string, maxW: number, size: number, weight = 400): string[] {
  ctx.save();
  setFont(ctx, weight, size);
  const ws = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of ws) {
    const test = cur ? cur + " " + w : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  ctx.restore();
  return lines;
}

// ---------- پنل شیشه‌ای ----------
export function glass(ctx: Ctx, x: number, y: number, w: number, h: number, o: { alpha?: number; accent?: string; r?: number; fill?: string } = {}) {
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  rr(ctx, x, y, w, h, o.r ?? 30);
  ctx.fillStyle = o.fill ?? "rgba(6,15,32,0.68)";
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 18;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, "rgba(255,255,255,0.10)");
  g.addColorStop(0.4, "rgba(255,255,255,0.0)");
  g.addColorStop(1, "rgba(255,255,255,0.04)");
  ctx.fillStyle = g;
  ctx.fill();
  const b = ctx.createLinearGradient(x, y, x + w, y + h);
  b.addColorStop(0, "rgba(255,255,255,0.32)");
  b.addColorStop(0.5, "rgba(255,255,255,0.08)");
  b.addColorStop(1, "rgba(255,255,255,0.22)");
  ctx.strokeStyle = b;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (o.accent) {
    rr(ctx, x + w - 10, y + 28, 5, h - 56, 3);
    ctx.fillStyle = o.accent;
    ctx.shadowColor = o.accent;
    ctx.shadowBlur = 18;
    ctx.fill();
  }
  ctx.restore();
}

export interface InfoOpts {
  x: number;
  cy: number;
  w: number;
  kicker?: string;
  title: string;
  body?: string;
  note?: { title: string; body: string };
  accent: string;
  p: number; // ورود
  out?: number; // خروج
}
/** پنل توضیحی علمی (راست‌چین) با چیدمان خودکار */
export function infoPanel(ctx: Ctx, o: InfoOpts) {
  const out = o.out ?? 0;
  const a = smooth(o.p) * (1 - out);
  if (a <= 0.004) return;
  const pad = 40;
  const iw = o.w - pad * 2 - 10;
  const bodyLines = o.body ? wrap(ctx, o.body, iw, 35, 400) : [];
  const noteLines = o.note ? wrap(ctx, o.note.body, iw - 56, 29, 400) : [];
  let h = pad + (o.kicker ? 44 : 0) + 78 + bodyLines.length * 56 + pad - 6;
  if (o.note) h += 40 + 52 + noteLines.length * 44 + 28;
  const x = o.x + (1 - easeOutCubic(o.p)) * 90 - out * 40;
  const y = o.cy - h / 2;
  ctx.save();
  ctx.globalAlpha *= a;
  glass(ctx, x, y, o.w, h, { accent: o.accent });
  const rx = x + o.w - pad - 10;
  let cy = y + pad;
  if (o.kicker) {
    text(ctx, o.kicker, rx, cy + 14, { size: 27, weight: 700, color: o.accent, align: "right" });
    cy += 44;
  }
  text(ctx, o.title, rx, cy + 38, { size: 58, weight: 900, color: "#fff", align: "right", glow: o.accent, glowBlur: 24 });
  cy += 84;
  bodyLines.forEach((l, i) => {
    const la = smooth((o.p - 0.25 - i * 0.07) / 0.35);
    text(ctx, l, rx, cy + 28 + i * 56, { size: 35, color: "rgba(226,238,252,0.95)", align: "right", alpha: la });
  });
  cy += bodyLines.length * 56;
  if (o.note) {
    cy += 18;
    const nh = 40 + 52 + noteLines.length * 44 - 10;
    rr(ctx, x + pad, cy, o.w - pad * 2 - 10, nh + 20, 20);
    ctx.fillStyle = "rgba(255,200,80,0.10)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,200,80,0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, o.note.title, rx - 28, cy + 40, { size: 32, weight: 700, color: C.amber, align: "right" });
    noteLines.forEach((l, i) => text(ctx, l, rx - 28, cy + 90 + i * 44, { size: 29, color: "rgba(255,238,200,0.92)", align: "right" }));
  }
  ctx.restore();
}

// ---------- ذرات معلق ----------
const dc = new Map<number, { x: number; y: number; z: number; s: number; p: number }[]>();
export function dust(
  ctx: Ctx,
  t: number,
  o: { n: number; seed: number; speed?: number; alpha?: number; size?: number; camX?: number; camY?: number; rgb?: string; dx?: number; dy?: number }
) {
  const key = o.seed * 1000 + o.n;
  let arr = dc.get(key);
  if (!arr) {
    const r = mulberry(o.seed);
    arr = [];
    for (let i = 0; i < o.n; i++) arr.push({ x: r(), y: r(), z: 0.25 + r() * 0.75, s: 0.6 + r() * 2.2, p: r() * 6.28 });
    dc.set(key, arr);
  }
  const sp = o.speed ?? 14;
  const MW = W + 160,
    MH = H + 160;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const rgb = o.rgb ?? "190,225,255";
  for (const p of arr) {
    const x = ((((p.x * MW + (o.dx ?? 0.5) * sp * p.z * t - (o.camX ?? 0) * p.z * 0.4) % MW) + MW) % MW) - 80;
    const y = ((((p.y * MH + (o.dy ?? -0.7) * sp * p.z * t - (o.camY ?? 0) * p.z * 0.4) % MH) + MH) % MH) - 80;
    const tw = 0.55 + 0.45 * Math.sin(t * (0.8 + p.z) + p.p);
    const a = (o.alpha ?? 0.5) * tw * p.z;
    ctx.fillStyle = `rgba(${rgb},${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, p.s * p.z * (o.size ?? 1) * 1.3, 0, 6.2832);
    ctx.fill();
  }
  ctx.restore();
}

export function bgLoop(ctx: Ctx, img: any, oy: number, zoom = 1) {
  if (!img) return;
  const idxBase = Math.floor(oy / H);
  const off = oy - idxBase * H;
  for (let k = -1; k <= 1; k++) {
    const idx = idxBase + k;
    const y = k * H + off;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, W, H + 1);
    ctx.clip();
    if (idx % 2 !== 0) {
      ctx.translate(0, y + H);
      ctx.scale(1, -1);
      drawCover(ctx, img, 0, 0, W, H, zoom);
    } else {
      drawCover(ctx, img, 0, y, W, H, zoom);
    }
    ctx.restore();
  }
}

export function softBlob(ctx: Ctx, x: number, y: number, rx: number, ry: number, rgb: number[], alpha: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, rgba(rgb, alpha));
  g.addColorStop(0.55, rgba(rgb, alpha * 0.55));
  g.addColorStop(1, rgba(rgb, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, 6.2832);
  ctx.fill();
  ctx.restore();
}

export function glowDot(ctx: Ctx, x: number, y: number, r: number, color: string, alpha = 1) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace("{a}", String(alpha)));
  g.addColorStop(1, color.replace("{a}", "0"));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.2832);
  ctx.fill();
  ctx.restore();
}

export { A };
