/* eslint-disable @typescript-eslint/no-explicit-any */
// پردهٔ ۲: طرح معمای علمی — یک قطرهٔ جوهر
import { A, C, Ctx, H, W, bgLoop, blobPath, clamp, dust, easeInCubic, easeInOut, easeOutCubic, lerp, rr, seg, smooth, spec, text, words } from "../util";
import { specFill } from "./scene1";

function dropShine(ctx: Ctx, r: number) {
  // انعکاس پنجره و نقطهٔ نور
  ctx.save();
  ctx.rotate(-0.45);
  rr(ctx, -r * 0.62, -r * 0.62, r * 0.42, r * 0.2, r * 0.07);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(r * 0.42, r * 0.48, r * 0.08, 0, 6.2832);
  ctx.fillStyle = "rgba(190,230,255,0.35)";
  ctx.fill();
}

function inkFill(ctx: Ctx, r: number) {
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.05, 0, 0, r * 1.08);
  g.addColorStop(0, "#222b3a");
  g.addColorStop(0.5, "#080b13");
  g.addColorStop(1, "#010206");
  ctx.fillStyle = g;
}

function bigDrop(ctx: Ctx, x: number, y: number, r: number, t: number, reveal: number, stretch: number) {
  // هالهٔ رنگی
  if (reveal > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const hg = ctx.createRadialGradient(x, y, r * 0.9, x, y, r * 2.2);
    hg.addColorStop(0, spec(t * 40, 0.22 * reveal, 55));
    hg.addColorStop(0.5, spec(t * 40 + 120, 0.08 * reveal, 55));
    hg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.2, 0, 6.2832);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, stretch);
  const wob = 0.25 + 1.2 * reveal;
  blobPath(ctx, 0, 0, r, 1.7, t, 0.012 * wob);
  inkFill(ctx, r);
  ctx.fill();
  // رنگ‌های درونی
  if (reveal > 0.01) {
    ctx.save();
    blobPath(ctx, 0, 0, r, 1.7, t, 0.012 * wob);
    ctx.clip();
    ctx.globalCompositeOperation = "lighter";
    const cols = [
      [255, 200, 40],
      [255, 50, 120],
      [70, 120, 255],
      [30, 220, 205],
    ];
    for (let k = 0; k < 4; k++) {
      const ang = t * (0.35 + 0.12 * k) + k * 1.57;
      const rad = r * (0.28 + 0.28 * Math.sin(t * 0.6 + k * 1.3));
      const bx = Math.cos(ang) * rad,
        by = Math.sin(ang) * rad * 0.9;
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, r * 0.62);
      const c = cols[k];
      g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${0.62 * reveal})`);
      g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, r * 0.62, 0, 6.2832);
      ctx.fill();
    }
    ctx.restore();
  }
  // لبهٔ فرنل
  blobPath(ctx, 0, 0, r, 1.7, t, 0.012 * wob);
  ctx.strokeStyle = "rgba(170,215,255,0.28)";
  ctx.lineWidth = 3;
  ctx.stroke();
  // لبهٔ رنگین‌کمانی
  if (reveal > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineWidth = 9;
    const S = 56;
    for (let s = 0; s < S; s++) {
      const a0 = (s / S) * Math.PI * 2;
      const al = (0.25 + 0.5 * (0.5 + 0.5 * Math.sin(a0 * 2 - t * 1.5))) * reveal;
      ctx.strokeStyle = spec((s / S) * 360 + t * 50, al, 60);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.985, a0, a0 + (Math.PI * 2) / S + 0.03);
      ctx.stroke();
    }
    ctx.restore();
  }
  dropShine(ctx, r);
  ctx.restore();
}

function dropper(ctx: Ctx, cx: number, tipY: number) {
  // حباب لاستیکی
  const bg = ctx.createLinearGradient(cx - 52, 0, cx + 52, 0);
  bg.addColorStop(0, "#2a0a12");
  bg.addColorStop(0.35, "#9a2a40");
  bg.addColorStop(1, "#2a0a12");
  rr(ctx, cx - 52, tipY - 700, 104, 300, 48);
  ctx.fillStyle = bg;
  ctx.fill();
  rr(ctx, cx - 30, tipY - 660, 12, 190, 6);
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.fill();
  // یقه
  const cg = ctx.createLinearGradient(cx - 62, 0, cx + 62, 0);
  cg.addColorStop(0, "#4b5565");
  cg.addColorStop(0.4, "#d8dee8");
  cg.addColorStop(1, "#3d4552");
  rr(ctx, cx - 62, tipY - 410, 124, 52, 12);
  ctx.fillStyle = cg;
  ctx.fill();
  // لولهٔ شیشه‌ای
  const glassPath = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 40, tipY - 360);
    ctx.lineTo(cx - 40, tipY - 160);
    ctx.bezierCurveTo(cx - 40, tipY - 60, cx - 9, tipY - 70, cx - 7, tipY);
    ctx.lineTo(cx + 7, tipY);
    ctx.bezierCurveTo(cx + 9, tipY - 70, cx + 40, tipY - 60, cx + 40, tipY - 160);
    ctx.lineTo(cx + 40, tipY - 360);
    ctx.closePath();
  };
  glassPath();
  ctx.fillStyle = "rgba(200,230,255,0.10)";
  ctx.fill();
  ctx.save();
  glassPath();
  ctx.clip();
  const ig = ctx.createLinearGradient(cx - 40, 0, cx + 40, 0);
  ig.addColorStop(0, "#0a0e16");
  ig.addColorStop(0.3, "#222c3c");
  ig.addColorStop(1, "#05070b");
  ctx.fillStyle = ig;
  ctx.fillRect(cx - 50, tipY - 250, 100, 260);
  ctx.restore();
  glassPath();
  ctx.strokeStyle = "rgba(230,245,255,0.62)";
  ctx.lineWidth = 3;
  ctx.stroke();
  rr(ctx, cx - 30, tipY - 340, 8, 220, 4);
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.fill();
}

function attachedDrop(ctx: Ctx, cx: number, tipY: number, r: number, t: number) {
  const cy = tipY + r * 1.05;
  ctx.beginPath();
  ctx.moveTo(cx - 6, tipY);
  ctx.quadraticCurveTo(cx - 6, cy - r * 1.0, cx - 0.64 * r, cy - 0.77 * r);
  ctx.arc(cx, cy, r, (-130 * Math.PI) / 180, (-50 * Math.PI) / 180, true);
  ctx.quadraticCurveTo(cx + 6, cy - r * 1.0, cx + 6, tipY);
  ctx.closePath();
  ctx.save();
  ctx.translate(cx, cy);
  inkFill(ctx, r);
  ctx.translate(-cx, -cy);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(170,215,255,0.3)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.save();
  ctx.translate(cx, cy);
  dropShine(ctx, r * (1 + Math.sin(t * 3) * 0.02));
  ctx.restore();
}

export function scene2(ctx: Ctx, lt: number) {
  ctx.fillStyle = "#030813";
  ctx.fillRect(0, 0, W, H);
  const bgOy = -1800 * easeInOut(seg(lt, 2.4, 4.4));
  bgLoop(ctx, A.bg, bgOy, 1.15 + lt * 0.006);
  ctx.fillStyle = "rgba(2,6,16,0.58)";
  ctx.fillRect(0, 0, W, H);

  const reveal = smooth(seg(lt, 6.8, 9.3));
  const dx = lt < 4.3 ? 960 : lerp(960, 620, easeInOut(seg(lt, 4.3, 5.6)));

  // نورپردازی پشت قطره
  {
    const a = smooth(seg(lt, 2.8, 4.6));
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(dx, 540, 0, dx, 540, 760);
    g.addColorStop(0, `rgba(40,120,170,${0.30 * a})`);
    g.addColorStop(1, "rgba(40,120,170,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  dust(ctx, lt, { n: 130, seed: 23, alpha: 0.6, speed: 14, camY: -bgOy * 0.8 });

  // ---- نمای الف: قطره‌چکان ----
  if (lt < 3.3) {
    const oyA = -1500 * easeInCubic(seg(lt, 2.5, 3.2));
    ctx.save();
    const z = 1 + lt * 0.018;
    ctx.translate(960, 560);
    ctx.scale(z, z);
    ctx.translate(-960, -560 + oyA);
    const tipY = 420;
    dropper(ctx, 960, tipY);
    const r = 6 + 26 * easeInOut(seg(lt, 0.6, 2.4));
    if (lt < 2.4) {
      attachedDrop(ctx, 960, tipY, r, lt);
    } else {
      const dt = lt - 2.4;
      const cy = tipY + r * 1.05 + 0.5 * 3600 * dt * dt;
      const st = 1 + Math.min(dt * 1.2, 0.5);
      ctx.save();
      ctx.translate(960, cy);
      ctx.scale(1, st);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, 6.2832);
      inkFill(ctx, r);
      ctx.fill();
      ctx.strokeStyle = "rgba(170,215,255,0.3)";
      ctx.lineWidth = 2;
      ctx.stroke();
      dropShine(ctx, r);
      ctx.restore();
    }
    ctx.restore();
    words(ctx, "یک قطره جوهر مشکی", 960, 930, 88, 800, lt, { delay: 0.5, stagger: 0.25, dur: 0.9, glow: "rgba(90,200,255,0.5)", glowBlur: 30, exitAt: 2.1, exitDur: 0.5 });
  }

  // ---- نمای ب: قطرهٔ غول‌پیکر ----
  if (lt > 2.7) {
    const p = easeOutCubic(seg(lt, 2.75, 4.3));
    const y = lerp(-340, 540, p) + Math.sin(lt * 1.1) * 6 * p;
    const r = lerp(150, 190, p) * (1 + 0.012 * Math.sin(lt * 2));
    const stretch = 1 + 1.3 * Math.pow(1 - p, 2.2);
    // رد حرکت
    if (p < 0.95) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const g = ctx.createLinearGradient(0, y - r * 5, 0, y);
      g.addColorStop(0, "rgba(120,200,255,0)");
      g.addColorStop(1, `rgba(120,200,255,${0.22 * (1 - p)})`);
      ctx.fillStyle = g;
      ctx.fillRect(dx - r * 0.9, y - r * 5, r * 1.8, r * 5);
      ctx.restore();
    }
    bigDrop(ctx, dx, y, r, lt, reveal, stretch);
    // حلقه‌های سونار
    if (reveal > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let k = 0; k < 3; k++) {
        const ph = (lt * 0.5 + k / 3) % 1;
        ctx.strokeStyle = spec(lt * 50 + k * 90, (1 - ph) * 0.4 * reveal, 62);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(dx, y, r * (1.1 + ph * 1.1), 0, 6.2832);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // ---- متن ----
  if (lt > 4.2) {
    // علامت سؤال محو
    const qa = smooth(seg(lt, 7.6, 9)) * 0.07;
    text(ctx, "؟", 1480, 560, { size: 760, weight: 900, color: "#fff", alpha: qa });
    const dim = 1 - 0.45 * smooth(seg(lt, 7.0, 7.8));
    words(ctx, "آیا این قطره واقعاً", 1800, 365, 72, 600, lt, { delay: 4.6, stagger: 0.22, dur: 0.9, align: "right", color: "rgba(226,238,252,0.95)", alpha: dim });
    words(ctx, "فقط یک رنگ است؟", 1800, 490, 112, 900, lt, { delay: 5.2, stagger: 0.28, dur: 1.0, align: "right", glow: "rgba(90,200,255,0.55)", glowBlur: 36, alpha: dim });
    words(ctx, "یا دنیایی از رنگدانه‌های متفاوت", 1800, 650, 60, 700, lt, { delay: 7.1, stagger: 0.2, dur: 0.9, align: "right", fill: specFill(ctx, lt) });
    words(ctx, "در دل آن پنهان شده است؟", 1800, 730, 60, 400, lt, { delay: 7.9, stagger: 0.2, dur: 0.9, align: "right", color: "rgba(226,238,252,0.9)" });
  }
  void clamp;
  void C;
}
