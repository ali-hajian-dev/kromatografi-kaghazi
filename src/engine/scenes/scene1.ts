/* eslint-disable @typescript-eslint/no-explicit-any */
// پردهٔ ۱: تیتراژ آغازین سینمایی
import { A, C, Ctx, H, W, clamp, drawCover, dust, easeOutCubic, easeOutExpo, lerp, seg, smooth, spec, text, words } from "../util";

export const specFill = (ctx: Ctx, t: number) => (x0: number, x1: number) => {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, spec(i * 48 + t * 45, 1, 64));
  return g;
};

function ribbons(ctx: Ctx, lt: number) {
  const n = 9;
  const conv = smooth(seg(lt, 5.6, 8.6));
  const sweep = easeOutCubic(seg(lt, 0.2, 3.4));
  const xmin = W + 60 - (W + 120) * sweep;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let k = 0; k < n; k++) {
    const hue = (k / (n - 1)) * 275;
    const ph = k * 0.9;
    const A1 = 150 + 40 * Math.sin(k * 1.3);
    const pts: [number, number][] = [];
    for (let x = -60; x <= W + 60; x += 30) {
      if (x < xmin) continue;
      const u = x / W;
      const yb = lerp(H * 0.5 + (k - 4) * 16, H * 0.82 + (k - 4) * 7.5, conv);
      const amp = (1 - conv) * A1 * (0.6 + 0.4 * Math.sin(u * 3 + ph)) + conv * 1.5;
      const y = yb + amp * Math.sin(u * 5.5 + lt * 0.7 + ph) + (1 - conv) * 80 * Math.sin(u * 2.1 - lt * 0.45 + ph * 1.7);
      pts.push([x, y]);
    }
    if (pts.length < 2) continue;
    const w = lerp(15, 5.5, conv);
    const fadeIn = smooth(seg(lt, 0.1, 1.2));
    const passes: [number, number][] = [
      [w * 3.2, 0.06],
      [w * 1.7, 0.15],
      [w * 0.6, 0.85],
    ];
    for (const [lw, al] of passes) {
      ctx.strokeStyle = spec(hue, al * fadeIn, 58);
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2,
          my = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function scene1(ctx: Ctx, lt: number) {
  ctx.fillStyle = "#02050b";
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  const z = 1 + lt * 0.005;
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -H / 2);

  // پس‌زمینهٔ جوهر در آب
  if (A.ink) {
    ctx.save();
    ctx.globalAlpha = 0.6 * smooth(seg(lt, 0, 3.2)) * (1 - 0.25 * smooth(seg(lt, 5, 8)));
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.03 + lt * 0.003);
    const s = 1.12 + lt * 0.012;
    ctx.scale(s, s);
    ctx.translate(-W / 2, -H / 2);
    drawCover(ctx, A.ink, 0, 0, W, H, 1);
    ctx.restore();
  }
  // تیره‌سازی مرکز برای خوانایی متن
  const g = ctx.createRadialGradient(W / 2, H * 0.47, 100, W / 2, H * 0.47, 980);
  g.addColorStop(0, "rgba(2,5,11,0.74)");
  g.addColorStop(1, "rgba(2,5,11,0.05)");
  ctx.fillStyle = g;
  ctx.fillRect(-100, -100, W + 200, H + 200);

  ribbons(ctx, lt);
  dust(ctx, lt, { n: 150, seed: 11, alpha: 0.75, speed: 16 });

  // پروژکتور لنز (شعله‌ی آناموفیک)
  const fp = seg(lt, 4.45, 5.7);
  if (fp > 0 && fp < 1) {
    const a = Math.sin(Math.PI * fp);
    const wdt = W * 1.3 * easeOutExpo(fp);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const fg = ctx.createLinearGradient(W / 2 - wdt / 2, 0, W / 2 + wdt / 2, 0);
    fg.addColorStop(0, "rgba(120,200,255,0)");
    fg.addColorStop(0.5, `rgba(255,255,255,${a})`);
    fg.addColorStop(1, "rgba(255,120,200,0)");
    ctx.fillStyle = fg;
    ctx.fillRect(W / 2 - wdt / 2, H * 0.455 - 2, wdt, 4);
    ctx.globalAlpha = 0.28 * a;
    ctx.fillRect(W / 2 - wdt / 2, H * 0.455 - 22, wdt, 44);
    ctx.restore();
  }

  // --- متن الف: هفته آزمایشگاه ---
  const exA = 3.95;
  words(ctx, "هفته آزمایشگاه", W / 2, 465, 158, 900, lt, { delay: 0.9, stagger: 0.28, dur: 1.0, glow: "rgba(79,216,255,0.8)", glowBlur: 40, exitAt: exA, exitDur: 0.7 });
  {
    const p = easeOutCubic(seg(lt, 1.9, 2.9)) * (1 - smooth(seg(lt, exA, exA + 0.6)));
    if (p > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const lw = 560 * p;
      const lg = ctx.createLinearGradient(W / 2 + 280, 0, W / 2 - 280, 0);
      lg.addColorStop(0, "rgba(255,200,60,0.0)");
      lg.addColorStop(0.2, "rgba(255,200,60,1)");
      lg.addColorStop(0.5, "rgba(255,70,140,1)");
      lg.addColorStop(0.8, "rgba(80,210,255,1)");
      lg.addColorStop(1, "rgba(80,210,255,0)");
      ctx.fillStyle = lg;
      ctx.fillRect(W / 2 + 280 - lw, 560, lw, 4);
      ctx.restore();
    }
  }
  words(ctx, "علم، جست‌وجو، آینده روشن", W / 2, 640, 60, 400, lt, { delay: 2.3, stagger: 0.2, dur: 0.9, color: "rgba(222,236,255,0.95)", exitAt: exA, exitDur: 0.6 });

  // --- متن ب: عنوان اصلی ---
  words(ctx, "هفته آزمایشگاه", W / 2, 292, 44, 600, lt, { delay: 5.9, stagger: 0.15, dur: 0.8, color: "rgba(180,215,245,0.85)" });
  words(ctx, "کروماتوگرافی کاغذی", W / 2, 440, 172, 900, lt, { delay: 5.0, stagger: 0.34, dur: 1.1, glow: "rgba(110,190,255,0.75)", glowBlur: 46, rise: 70 });
  words(ctx, "راز پنهان رنگ‌ها", W / 2, 628, 112, 800, lt, { delay: 6.4, stagger: 0.3, dur: 1.1, fill: specFill(ctx, lt), glow: "rgba(255,120,200,0.5)", glowBlur: 34, rise: 60 });

  // نوار طیف: برچسب
  const lab = smooth(seg(lt, 8.6, 9.6));
  text(ctx, "طیف نور  ·  رنگ‌های پنهان", W / 2, H * 0.82 + 70, { size: 30, color: C.mute, alpha: lab * 0.8 });
  ctx.restore();
  void clamp;
}
