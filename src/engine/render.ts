/* eslint-disable @typescript-eslint/no-explicit-any */
// رندر مرکزی: ترکیب پرده‌ها، ترنزیشن‌های مایع/شیرجه، بلوم، وینیت و گرین فیلم
import { DUR, SC, TOTAL, TR } from "./timeline";
import { Ctx, H, W, blobPath, caps, clamp, easeInOut, hash, makeCanvas, mulberry, seg, smooth, spec } from "./util";
import { scene1 } from "./scenes/scene1";
import { scene2 } from "./scenes/scene2";
import { scene3 } from "./scenes/scene3";
import { scene4 } from "./scenes/scene4";
import { scene5 } from "./scenes/scene5";
import { scene6 } from "./scenes/scene6";

const scenes = [scene1, scene2, scene3, scene4, scene5, scene6];
const KIND = ["", "liquid", "liquid", "liquid", "dive", "liquid"];
const CENTER = [
  [0, 0],
  [960, 540],
  [420, 720],
  [1500, 380],
  [960, 540],
  [1240, 300],
];

let tmp: any, tmp2: any, bl1: any, bl3: any, bl2: any, grainPat: any;

function init(ctx: Ctx) {
  if (tmp) return;
  tmp = makeCanvas(W, H);
  tmp2 = makeCanvas(W, H);
  bl1 = makeCanvas(480, 270);
  bl3 = makeCanvas(480, 270);
  bl2 = makeCanvas(160, 90);
  const g = makeCanvas(256, 256);
  const gc = g.getContext("2d");
  const id = gc.createImageData(256, 256);
  const r = mulberry(99);
  for (let i = 0; i < 256 * 256; i++) {
    const v = 90 + r() * 90;
    id.data[i * 4] = v;
    id.data[i * 4 + 1] = v;
    id.data[i * 4 + 2] = v;
    id.data[i * 4 + 3] = 255;
  }
  gc.putImageData(id, 0, 0);
  grainPat = ctx.createPattern(g, "repeat");
}

function reset(c: any) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";
  if ("filter" in c) c.filter = "none";
  c.shadowBlur = 0;
  c.shadowColor = "transparent";
  c.setLineDash([]);
}

function zoomBlur(ctx: Ctx, amt: number) {
  if (amt < 0.002) return;
  const c2 = tmp2.getContext("2d");
  reset(c2);
  c2.drawImage((ctx as any).canvas, 0, 0);
  const cx = W / 2,
    cy = H / 2;
  for (let k = 1; k <= 6; k++) {
    ctx.globalAlpha = 1 / (k + 1);
    const s = 1 + (amt * k) / 6;
    ctx.drawImage(tmp2, cx - cx * s, cy - cy * s, W * s, H * s);
  }
  ctx.globalAlpha = 1;
}

function bloom(ctx: Ctx) {
  const b1 = bl1.getContext("2d");
  reset(b1);
  b1.drawImage((ctx as any).canvas, 0, 0, 480, 270);
  const b3 = bl3.getContext("2d");
  reset(b3);
  b3.drawImage(bl1, 0, 0);
  b3.globalCompositeOperation = "multiply";
  b3.drawImage(bl1, 0, 0);
  b3.globalCompositeOperation = "source-over";
  const b2 = bl2.getContext("2d");
  reset(b2);
  b2.clearRect(0, 0, 160, 90);
  if (caps.filter) b2.filter = "blur(1.5px)";
  b2.drawImage(bl3, 0, 0, 160, 90);
  if (caps.filter) b2.filter = "none";
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.34;
  (ctx as any).imageSmoothingQuality = "high";
  ctx.drawImage(bl2, 0, 0, W, H);
  ctx.restore();
}

function post(ctx: Ctx, t: number) {
  bloom(ctx);
  // وینیت
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // گرین فیلم
  if (grainPat) {
    const fr = Math.floor(t * 24);
    const ox = Math.floor(hash(fr * 1.7) * 256),
      oy = Math.floor(hash(fr * 3.1) * 256);
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.globalCompositeOperation = "overlay";
    ctx.translate(-ox, -oy);
    ctx.fillStyle = grainPat;
    ctx.fillRect(0, 0, W + 256, H + 256);
    ctx.restore();
  }
  // محو آغازین
  const fi = 1 - smooth(seg(t, 0, 0.9));
  if (fi > 0.003) {
    ctx.fillStyle = `rgba(0,0,0,${fi})`;
    ctx.fillRect(0, 0, W, H);
  }
}

export function renderFrame(ctx: Ctx, tIn: number) {
  init(ctx);
  caps.filter = "filter" in ctx;
  const t = clamp(tIn, 0, TOTAL - 0.001);
  let i = 0;
  for (let k = 0; k < 6; k++) if (t >= SC[k]) i = k;
  const lt = t - SC[i];
  reset(ctx);

  if (i > 0 && lt < TR[i]) {
    const w = lt / TR[i];
    scenes[i - 1](ctx, DUR[i - 1] + lt);
    reset(ctx);
    const tc = tmp.getContext("2d");
    reset(tc);
    scenes[i](tc, lt);
    reset(tc);
    if (KIND[i] === "liquid") {
      const p = easeInOut(w);
      const r = p * 2700;
      const [cx, cy] = CENTER[i];
      ctx.save();
      blobPath(ctx, cx, cy, r, i * 1.3, t * 0.9, 0.13 * (1 - p * 0.6));
      ctx.clip();
      ctx.drawImage(tmp, 0, 0);
      ctx.restore();
      if (p > 0.01 && p < 0.985) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const hue0 = i * 70 + t * 40;
        for (let k = 0; k < 4; k++) {
          blobPath(ctx, cx, cy, r + k * 14 - 6, i * 1.3, t * 0.9, 0.13 * (1 - p * 0.6));
          ctx.strokeStyle = spec(hue0 + k * 55, [0.9, 0.55, 0.35, 0.2][k] * Math.sin(Math.PI * p) ** 0.5, 62);
          ctx.lineWidth = [10, 12, 14, 16][k];
          ctx.stroke();
        }
        ctx.restore();
      }
    } else {
      const a = smooth(seg(w, 0.25, 0.8));
      ctx.globalAlpha = a;
      ctx.drawImage(tmp, 0, 0);
      ctx.globalAlpha = 1;
      zoomBlur(ctx, 0.11 * (1 - smooth(seg(w, 0.55, 1))));
      // فلاش عبور
      const fl = Math.pow(Math.sin(Math.PI * clamp((w - 0.15) / 0.7)), 2);
      if (fl > 0.01) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 900);
        g.addColorStop(0, `rgba(190,240,255,${0.5 * fl})`);
        g.addColorStop(1, "rgba(60,160,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    }
  } else {
    scenes[i](ctx, lt);
    reset(ctx);
    if (i === 3 && lt > 19.6) zoomBlur(ctx, 0.11 * smooth(seg(lt, 19.6, 21)));
  }
  reset(ctx);
  post(ctx, t);
  reset(ctx);
}
