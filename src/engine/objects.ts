/* eslint-disable @typescript-eslint/no-explicit-any */
// اشیای آزمایشگاهی برداری: لیوان شیشه‌ای، مداد، ماژیک، بطری آب
import { Ctx, rr } from "./util";

export const BK = { hw: 280, top: -110, bot: 470, r: 34 };
const RY = 22;

function bodyPath(ctx: Ctx, close: boolean) {
  const g = BK;
  ctx.beginPath();
  ctx.moveTo(-g.hw, g.top);
  ctx.lineTo(-g.hw, g.bot - g.r);
  ctx.quadraticCurveTo(-g.hw, g.bot, -g.hw + g.r, g.bot);
  ctx.lineTo(g.hw - g.r, g.bot);
  ctx.quadraticCurveTo(g.hw, g.bot, g.hw, g.bot - g.r);
  ctx.lineTo(g.hw, g.top);
  if (close) ctx.closePath();
}

export function beakerBack(ctx: Ctx, waterY: number, t: number, ripple?: { x: number; age: number }) {
  const g = BK;
  ctx.save();
  // بدنهٔ شیشه
  bodyPath(ctx, true);
  const gl = ctx.createLinearGradient(-g.hw, 0, g.hw, 0);
  gl.addColorStop(0, "rgba(170,215,255,0.16)");
  gl.addColorStop(0.5, "rgba(150,200,255,0.04)");
  gl.addColorStop(1, "rgba(170,215,255,0.14)");
  ctx.fillStyle = gl;
  ctx.fill();
  // آب
  if (waterY < g.bot) {
    ctx.save();
    bodyPath(ctx, true);
    ctx.clip();
    const wg = ctx.createLinearGradient(0, waterY, 0, g.bot);
    wg.addColorStop(0, "rgba(70,170,255,0.42)");
    wg.addColorStop(1, "rgba(20,90,200,0.66)");
    ctx.fillStyle = wg;
    ctx.fillRect(-g.hw, waterY, g.hw * 2, g.bot - waterY + 4);
    // سطح آب
    ctx.beginPath();
    ctx.ellipse(0, waterY, g.hw - 4, 20, 0, 0, Math.PI * 2);
    const sg = ctx.createLinearGradient(-g.hw, 0, g.hw, 0);
    sg.addColorStop(0, "rgba(120,205,255,0.5)");
    sg.addColorStop(0.5, "rgba(190,235,255,0.65)");
    sg.addColorStop(1, "rgba(120,205,255,0.5)");
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.strokeStyle = "rgba(210,242,255,0.8)";
    ctx.lineWidth = 2;
    ctx.stroke();
    // موج‌های ظریف
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 1.5;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.ellipse(Math.sin(t * 0.6 + k) * 60, waterY + 1, 90 + k * 55 + Math.sin(t + k) * 6, 8 + k * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (ripple) {
      for (let k = 0; k < 3; k++) {
        const a = ripple.age - k * 0.28;
        if (a > 0 && a < 2.2) {
          const rad = 14 + a * 60;
          ctx.strokeStyle = `rgba(235,250,255,${(1 - a / 2.2) * 0.75})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(ripple.x, waterY, rad, rad * 0.14, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
  // لبهٔ پشتی
  ctx.strokeStyle = "rgba(220,240,255,0.38)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, g.top, g.hw, RY, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function beakerWaterFront(ctx: Ctx, waterY: number) {
  const g = BK;
  if (waterY >= g.bot) return;
  ctx.save();
  bodyPath(ctx, true);
  ctx.clip();
  const wg = ctx.createLinearGradient(0, waterY, 0, g.bot);
  wg.addColorStop(0, "rgba(50,140,235,0.20)");
  wg.addColorStop(1, "rgba(15,80,190,0.32)");
  ctx.fillStyle = wg;
  ctx.fillRect(-g.hw, waterY, g.hw * 2, g.bot - waterY + 4);
  ctx.strokeStyle = "rgba(200,240,255,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, waterY, g.hw - 4, 20, 0, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
}

export function beakerFront(ctx: Ctx, t: number) {
  const g = BK;
  ctx.save();
  // دیواره‌ها
  ctx.lineJoin = "round";
  bodyPath(ctx, false);
  ctx.strokeStyle = "rgba(225,245,255,0.6)";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.save();
  ctx.translate(0, -12);
  bodyPath(ctx, false);
  ctx.strokeStyle = "rgba(200,230,255,0.2)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  // لبهٔ جلویی
  ctx.strokeStyle = "rgba(255,255,255,0.78)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, g.top, g.hw, RY, 0, 0, Math.PI);
  ctx.stroke();
  // انعکاس‌ها
  const h1 = ctx.createLinearGradient(0, g.top, 0, g.bot);
  h1.addColorStop(0, "rgba(255,255,255,0.0)");
  h1.addColorStop(0.15, "rgba(255,255,255,0.5)");
  h1.addColorStop(0.8, "rgba(255,255,255,0.28)");
  h1.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = h1;
  rr(ctx, -g.hw + 26, g.top + 30, 18, (g.bot - g.top) * 0.78, 9);
  ctx.fill();
  rr(ctx, -g.hw + 54, g.top + 60, 6, (g.bot - g.top) * 0.55, 3);
  ctx.fill();
  rr(ctx, g.hw - 42, g.top + 40, 8, (g.bot - g.top) * 0.7, 4);
  ctx.fill();
  // درجه‌بندی
  ctx.strokeStyle = "rgba(255,255,255,0.42)";
  ctx.lineWidth = 2.5;
  for (let k = 0; k < 6; k++) {
    const y = g.top + 90 + k * 62;
    const l = k % 2 === 0 ? 62 : 38;
    ctx.beginPath();
    ctx.moveTo(g.hw - 70, y);
    ctx.lineTo(g.hw - 70 + l, y);
    ctx.stroke();
  }
  // درخشش ته لیوان
  ctx.globalCompositeOperation = "lighter";
  const cg = ctx.createRadialGradient(0, g.bot + 6, 0, 0, g.bot + 6, 320);
  cg.addColorStop(0, `rgba(110,210,255,${0.28 + 0.05 * Math.sin(t * 1.4)})`);
  cg.addColorStop(1, "rgba(110,210,255,0)");
  ctx.fillStyle = cg;
  ctx.save();
  ctx.translate(0, g.bot + 6);
  ctx.scale(1, 0.18);
  ctx.translate(0, -(g.bot + 6));
  ctx.beginPath();
  ctx.arc(0, g.bot + 6, 320, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

export function drawPencil(ctx: Ctx, x: number, y: number, angle: number, len = 300, r = 15) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const tipL = 72;
  // چوب
  const wg = ctx.createLinearGradient(-r, 0, r, 0);
  wg.addColorStop(0, "#c9a070");
  wg.addColorStop(0.5, "#f1d3a4");
  wg.addColorStop(1, "#b88a58");
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-r, -tipL);
  ctx.lineTo(r, -tipL);
  ctx.closePath();
  ctx.fill();
  // گرافیت
  ctx.fillStyle = "#2a2d34";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-r * 0.3, -22);
  ctx.lineTo(r * 0.3, -22);
  ctx.closePath();
  ctx.fill();
  // بدنه
  const bg = ctx.createLinearGradient(-r, 0, r, 0);
  bg.addColorStop(0, "#b87a00");
  bg.addColorStop(0.25, "#ffd641");
  bg.addColorStop(0.55, "#ffbd1c");
  bg.addColorStop(0.85, "#dc9400");
  bg.addColorStop(1, "#8f5c00");
  ctx.fillStyle = bg;
  ctx.fillRect(-r, -tipL - len, r * 2, len);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillRect(-r * 0.55, -tipL - len, r * 0.18, len);
  // بست فلزی
  const fg = ctx.createLinearGradient(-r, 0, r, 0);
  fg.addColorStop(0, "#7d8794");
  fg.addColorStop(0.4, "#eef2f7");
  fg.addColorStop(1, "#6a7480");
  ctx.fillStyle = fg;
  ctx.fillRect(-r, -tipL - len - 34, r * 2, 34);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  for (let k = 1; k < 4; k++) ctx.fillRect(-r, -tipL - len - k * 8.5, r * 2, 1.6);
  // پاک‌کن
  rr(ctx, -r + 1, -tipL - len - 34 - 48, r * 2 - 2, 52, 8);
  const eg = ctx.createLinearGradient(-r, 0, r, 0);
  eg.addColorStop(0, "#d46a7c");
  eg.addColorStop(0.5, "#ffa3b2");
  eg.addColorStop(1, "#c05366");
  ctx.fillStyle = eg;
  ctx.fill();
  ctx.restore();
}

export function drawMarker(ctx: Ctx, x: number, y: number, angle: number, color = "#1c2430", len = 330, r = 19) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // نوک نمدی
  ctx.fillStyle = "#16181d";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-r * 0.32, -34);
  ctx.lineTo(r * 0.32, -34);
  ctx.closePath();
  ctx.fill();
  // مخروط
  const cg = ctx.createLinearGradient(-r, 0, r, 0);
  cg.addColorStop(0, "#9aa6b6");
  cg.addColorStop(0.45, "#f4f7fb");
  cg.addColorStop(1, "#8794a6");
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(-r * 0.32, -34);
  ctx.lineTo(-r * 0.86, -100);
  ctx.lineTo(r * 0.86, -100);
  ctx.lineTo(r * 0.32, -34);
  ctx.closePath();
  ctx.fill();
  // بدنه
  const bg = ctx.createLinearGradient(-r, 0, r, 0);
  bg.addColorStop(0, "#161c26");
  bg.addColorStop(0.3, "#4a566a");
  bg.addColorStop(0.6, "#262f3d");
  bg.addColorStop(1, "#10151d");
  rr(ctx, -r, -100 - len, r * 2, len, 10);
  ctx.fillStyle = bg;
  ctx.fill();
  // نوار رنگی
  ctx.fillStyle = color === "#1c2430" ? "#3fd0ff" : color;
  ctx.fillRect(-r, -100 - 70, r * 2, 26);
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.fillRect(-r * 0.6, -100 - len + 10, r * 0.2, len - 20);
  ctx.restore();
}

export function drawBottle(ctx: Ctx, cx: number, baseY: number, h: number, t: number) {
  const bw = h * 0.42,
    nw = h * 0.17;
  const yTop = baseY - h;
  const capH = h * 0.075;
  const shoulderTop = baseY - h * 0.72;
  const neckTop = yTop + capH;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(cx - nw / 2, neckTop);
    ctx.lineTo(cx - nw / 2, shoulderTop - h * 0.1);
    ctx.quadraticCurveTo(cx - nw / 2, shoulderTop, cx - bw / 2, shoulderTop + h * 0.06);
    ctx.lineTo(cx - bw / 2, baseY - 22);
    ctx.quadraticCurveTo(cx - bw / 2, baseY, cx - bw / 2 + 22, baseY);
    ctx.lineTo(cx + bw / 2 - 22, baseY);
    ctx.quadraticCurveTo(cx + bw / 2, baseY, cx + bw / 2, baseY - 22);
    ctx.lineTo(cx + bw / 2, shoulderTop + h * 0.06);
    ctx.quadraticCurveTo(cx + bw / 2, shoulderTop, cx + nw / 2, shoulderTop - h * 0.1);
    ctx.lineTo(cx + nw / 2, neckTop);
    ctx.closePath();
  };
  ctx.save();
  path();
  ctx.fillStyle = "rgba(190,225,255,0.10)";
  ctx.fill();
  ctx.save();
  path();
  ctx.clip();
  const level = baseY - h * 0.56;
  const wg = ctx.createLinearGradient(0, level, 0, baseY);
  wg.addColorStop(0, "rgba(90,185,255,0.62)");
  wg.addColorStop(1, "rgba(25,100,210,0.82)");
  ctx.fillStyle = wg;
  ctx.fillRect(cx - bw, level + Math.sin(t * 2) * 2, bw * 2, h);
  ctx.strokeStyle = "rgba(220,245,255,0.8)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - bw / 2, level + Math.sin(t * 2) * 2);
  ctx.lineTo(cx + bw / 2, level - Math.sin(t * 2) * 2);
  ctx.stroke();
  // نوار برچسب
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(cx - bw, baseY - h * 0.4, bw * 2, h * 0.16);
  ctx.restore();
  path();
  ctx.strokeStyle = "rgba(230,246,255,0.62)";
  ctx.lineWidth = 4;
  ctx.stroke();
  // درپوش
  const cg = ctx.createLinearGradient(cx - nw / 2, 0, cx + nw / 2, 0);
  cg.addColorStop(0, "#1c64c8");
  cg.addColorStop(0.45, "#69b4ff");
  cg.addColorStop(1, "#154a96");
  rr(ctx, cx - nw / 2 - 6, yTop, nw + 12, capH, 8);
  ctx.fillStyle = cg;
  ctx.fill();
  // انعکاس
  const hg = ctx.createLinearGradient(0, shoulderTop, 0, baseY);
  hg.addColorStop(0, "rgba(255,255,255,0.55)");
  hg.addColorStop(1, "rgba(255,255,255,0.05)");
  ctx.fillStyle = hg;
  rr(ctx, cx - bw / 2 + 14, shoulderTop + h * 0.1, 12, h * 0.55, 6);
  ctx.fill();
  ctx.restore();
}
