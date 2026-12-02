/* eslint-disable @typescript-eslint/no-explicit-any */
// پردهٔ ۴: شبیه‌سازی مرحله‌به‌مرحلهٔ آزمایش
import { BK, beakerBack, beakerFront, beakerWaterFront, drawMarker, drawPencil } from "../objects";
import {
  A, C, Ctx, H, W, clamp, drawCover, dust, easeInCubic, easeInOut, easeOutCubic, fa, infoPanel, lerp, makeCanvas, mulberry, rr, seg, smooth, softBlob, text,
} from "../util";

const R = 3;
const PW = 280,
  PH = 682;
const T_CONTACT = 11.9;
const S0 = 0.082;
const BASE_Y = 262;
const WATER_Y = 330;

const BANDS = [
  { name: "زرد", col: [255, 198, 30], D: 285, w: 30 },
  { name: "قرمز", col: [240, 45, 95], D: 205, w: 34 },
  { name: "آبی", col: [45, 95, 235], D: 125, w: 38 },
  { name: "فیروزه‌ای", col: [15, 175, 195], D: 58, w: 42 },
];
const NG = 240;
let GRAINS: { f: number; xr: number; r: number; a: number }[][] | null = null;
let paperBase: any = null;
let paperCv: any = null;

function ensure() {
  if (paperCv) return;
  paperCv = makeCanvas(PW * R, PH * R);
  paperBase = makeCanvas(PW * R, PH * R);
  const c: Ctx = paperBase.getContext("2d");
  c.fillStyle = "#e6e0cd";
  c.fillRect(0, 0, PW * R, PH * R);
  if (A.paper) {
    c.globalCompositeOperation = "multiply";
    c.globalAlpha = 0.62;
    drawCover(c, A.paper, 0, 0, PW * R, PH * R, 1.5);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
  }
  const r = mulberry(5);
  for (let i = 0; i < 700; i++) {
    const x = r() * PW * R,
      y = r() * PH * R,
      a = r() * 6.28,
      l = 6 + r() * 20;
    c.strokeStyle = `rgba(${110 + r() * 40},${100 + r() * 40},${80 + r() * 30},${0.04 + r() * 0.07})`;
    c.lineWidth = 1 + r() * 1.4;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 3, y + Math.sin(a) * l * 0.5 - 3, x + Math.cos(a) * l, y + Math.sin(a) * l);
    c.stroke();
  }
  const eg = c.createLinearGradient(0, 0, PW * R, 0);
  eg.addColorStop(0, "rgba(90,80,60,0.22)");
  eg.addColorStop(0.08, "rgba(90,80,60,0)");
  eg.addColorStop(0.92, "rgba(90,80,60,0)");
  eg.addColorStop(1, "rgba(90,80,60,0.26)");
  c.fillStyle = eg;
  c.fillRect(0, 0, PW * R, PH * R);

  const rn = (k: number) => {
    const rr2 = mulberry(100 + k);
    const g = () => (rr2() + rr2() + rr2() - 1.5) * 1.15;
    const arr = [];
    for (let i = 0; i < NG; i++) arr.push({ f: Math.pow(rr2(), 1.7), xr: g(), r: 1.6 + rr2() * 4.4, a: 0.05 + rr2() * 0.09 });
    return arr;
  };
  GRAINS = BANDS.map((_, i) => rn(i));
}

/** نسبت پیشروی آب (۰ تا ۱) */
const sOf = (lt: number) => clamp((lt - T_CONTACT) / 7.1);
const frontOf = (s: number) => WATER_Y - 400 * Math.pow(s, 0.75);
const gOf = (s: number) => Math.pow(clamp((s - S0) / (1 - S0)), 0.8);

function paintPaper(lt: number) {
  const c: Ctx = paperCv.getContext("2d");
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "source-over";
  c.globalAlpha = 1;
  c.drawImage(paperBase, 0, 0);
  c.setTransform(R, 0, 0, R, 0, 0);
  const X = (x: number) => x + 140;
  const Y = (y: number) => y + 260;
  const s = sOf(lt);
  const wet = lt >= T_CONTACT;
  const front = frontOf(s);

  if (wet) {
    const top = Y(front);
    const gy = c.createLinearGradient(0, top - 5, 0, top + 16);
    gy.addColorStop(0, "rgba(100,150,190,0)");
    gy.addColorStop(1, "rgba(70,120,175,0.42)");
    c.fillStyle = gy;
    c.fillRect(0, top - 5, PW, 21);
    c.fillStyle = "rgba(70,120,175,0.42)";
    c.fillRect(0, top + 16, PW, PH - top);
  }
  // خط مبنا با مداد
  const p1 = easeInOut(seg(lt, 1.0, 3.2));
  if (p1 > 0.001) {
    c.globalCompositeOperation = "multiply";
    c.lineCap = "round";
    c.lineJoin = "round";
    const x1 = -112 + 224 * p1;
    for (const [lw, col] of [
      [4.6, "rgba(120,125,135,0.35)"],
      [2.4, "rgba(60,64,74,0.85)"],
    ] as [number, string][]) {
      c.strokeStyle = col;
      c.lineWidth = lw;
      c.beginPath();
      for (let x = -112; x <= x1; x += 3) {
        const y = BASE_Y + 0.9 * Math.sin(x * 0.45) + 0.6 * Math.sin(x * 1.3 + 2);
        if (x === -112) c.moveTo(X(x), Y(y));
        else c.lineTo(X(x), Y(y));
      }
      c.stroke();
    }
  }
  c.globalCompositeOperation = "multiply";
  // نقطهٔ جوهر
  const rd = easeOutCubic(seg(lt, 5.5, 7.2)) * 11;
  const g0 = s > S0 ? gOf(s) : 0;
  const dotA = 1 - 0.92 * clamp(g0 * 3);
  if (rd > 0.2 && dotA > 0.01) {
    const gg = c.createRadialGradient(X(0), Y(BASE_Y), 0, X(0), Y(BASE_Y), rd * 1.35);
    gg.addColorStop(0, `rgba(14,17,22,${0.97 * dotA})`);
    gg.addColorStop(0.7, `rgba(24,30,36,${0.9 * dotA})`);
    gg.addColorStop(1, "rgba(30,36,44,0)");
    c.fillStyle = gg;
    c.beginPath();
    c.arc(X(0), Y(BASE_Y), rd * 1.35, 0, 6.2832);
    c.fill();
  }
  // رنگدانه‌ها
  if (s > S0 && GRAINS) {
    BANDS.forEach((b, i) => {
      const g = gOf(s);
      const head = Math.max(BASE_Y - b.D * g, front + 12);
      const len = BASE_Y - head;
      if (len < 1) return;
      const wd = lerp(14, b.w, Math.min(1, g * 1.4));
      const col = b.col;
      // رد
      const tg = c.createLinearGradient(0, Y(BASE_Y), 0, Y(head));
      tg.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},0.03)`);
      tg.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0.22)`);
      c.fillStyle = tg;
      c.fillRect(X(0) - wd * 0.3, Y(head), wd * 0.6, len);
      softBlob(c, X(0), Y(head), wd * 1.15, 11 + 6 * g, col, 0.7);
      // دانه‌ها
      c.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
      for (const gr of GRAINS![i]) {
        const y = head + gr.f * len;
        const x = X(0) + gr.xr * wd * (0.35 + 0.6 * (1 - gr.f));
        c.globalAlpha = gr.a;
        c.beginPath();
        c.arc(x, Y(y), gr.r, 0, 6.2832);
        c.fill();
      }
      c.globalAlpha = 1;
    });
  }
  // جبهه‌ی خیس
  if (wet && s < 0.999) {
    c.globalCompositeOperation = "source-over";
    c.strokeStyle = "rgba(255,255,255,0.55)";
    c.lineWidth = 1.4;
    c.beginPath();
    for (let x = 0; x <= PW; x += 4) {
      const y = Y(front) + 1.6 * Math.sin(x * 0.13 + lt * 2.2) + 2.1 * Math.sin(x * 0.31 - lt * 1.4);
      if (x === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
  c.globalCompositeOperation = "source-over";
  c.setTransform(1, 0, 0, 1, 0, 0);
}

const KEYS = [
  { t: 0, z: 2.1, x: 120, y: 245 },
  { t: 4.2, z: 2.5, x: 142, y: 262 },
  { t: 8.2, z: 3.05, x: 150, y: 266 },
  { t: 9.5, z: 1.1, x: 190, y: 170 },
  { t: 12.0, z: 1.3, x: 190, y: 150 },
  { t: 13.2, z: 1.8, x: 215, y: 125 },
  { t: 19.4, z: 2.05, x: 225, y: 95 },
];
function camAt(lt: number) {
  let z: number, x: number, y: number;
  if (lt >= 19.4) {
    const u = lt - 19.4;
    z = 2.05 * Math.exp(0.92 * u);
    const k = smooth(u / 2.6);
    x = lerp(225, 0, k);
    y = lerp(95, 60, k);
  } else {
    let i = 0;
    while (i < KEYS.length - 2 && lt >= KEYS[i + 1].t) i++;
    const a = KEYS[i],
      b = KEYS[i + 1];
    const k = smooth(seg(lt, a.t, b.t));
    z = Math.exp(lerp(Math.log(a.z), Math.log(b.z), k));
    x = lerp(a.x, b.x, k);
    y = lerp(a.y, b.y, k);
  }
  x += 3 * Math.sin(lt * 0.9);
  y += 3 * Math.sin(lt * 1.3 + 1);
  return { z, x, y };
}

const STEPS = [
  { s: 0, e: 4.2, k: "مرحله ۱", t: "رسم خط مبنا", b: "با مداد، حدود دو سانتی‌متر بالاتر از لبهٔ پایین کاغذ یک خط نازک بکشید.", note: { title: "چرا خودکار نه؟", body: "جوهر خودکار در آب حل می‌شود و همراه رنگ‌ها بالا می‌رود؛ اما گرافیتِ مداد حرکت نمی‌کند." }, col: "#ffc83d" },
  { s: 4.2, e: 8.2, k: "مرحله ۲", t: "نقطه‌گذاری دقیق", b: "با ماژیک پایه‌آب، یک نقطهٔ کوچک و فشرده روی خط مبنا بگذارید و بگذارید خشک شود.", col: "#ff3f8e" },
  { s: 8.2, e: 12.2, k: "مرحله ۳", t: "تماس با حلال", b: "لبهٔ پایین کاغذ را در آب فرو ببرید؛ نقطهٔ جوهر باید بالاتر از سطح آب بماند.", col: "#4fd8ff" },
  { s: 12.2, e: 19.4, k: "مرحله ۴", t: "صعود مویینگی", b: "آب از میان الیاف بالا می‌رود و رنگدانه‌ها را با خود می‌برد؛ هر رنگ با سرعتی متفاوت جدا می‌شود.", col: "#8dff7a" },
];

export function scene4(ctx: Ctx, lt: number) {
  ensure();
  paintPaper(lt);
  const cam = camAt(lt);

  ctx.fillStyle = "#030813";
  ctx.fillRect(0, 0, W, H);
  drawCover(ctx, A.bg, 0, 0, W, H, 1.25, -cam.x * 0.06, -cam.y * 0.04);
  ctx.fillStyle = "rgba(2,6,16,0.68)";
  ctx.fillRect(0, 0, W, H);

  const sx = (wx: number) => (wx - cam.x) * cam.z + W / 2;
  const sy = (wy: number) => (wy - cam.y) * cam.z + H / 2;
  // نور استودیویی پشت صحنه
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const lg = ctx.createRadialGradient(sx(0), sy(120), 0, sx(0), sy(120), 900 * Math.max(0.6, cam.z * 0.6));
  lg.addColorStop(0, "rgba(70,150,210,0.30)");
  lg.addColorStop(1, "rgba(70,150,210,0)");
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  dust(ctx, lt, { n: 90, seed: 41, alpha: 0.45, speed: 8, camX: cam.x * cam.z, camY: cam.y * cam.z });

  // ------- دنیای سه‌بعدی -------
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.x, -cam.y);

  const py = lt < 8.4 ? 0 : lt < 9.6 ? -1150 * easeInCubic(seg(lt, 8.4, 9.6)) : lt < 10.5 ? -1150 : -1150 * (1 - easeOutCubic(seg(lt, 10.5, 12.0)));
  const ba = smooth(seg(lt, 8.4, 9.2));
  const wl = lt < 8.8 ? BK.bot : lerp(BK.bot, WATER_Y, easeInOut(seg(lt, 8.8, 10.4)));
  const ripple = lt >= T_CONTACT ? { x: 0, age: lt - T_CONTACT } : undefined;

  if (ba > 0.003) {
    ctx.save();
    ctx.globalAlpha = ba;
    ctx.translate(0, (1 - ba) * 80);
    beakerBack(ctx, wl, lt, ripple);
    ctx.restore();
  }
  // ورقهٔ کاغذ
  ctx.save();
  ctx.translate(-140, -260 + py);
  ctx.save();
  rr(ctx, 0, 0, PW, PH, 5);
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = "#e9e4d3";
  ctx.fill();
  ctx.restore();
  ctx.save();
  rr(ctx, 0, 0, PW, PH, 5);
  ctx.clip();
  ctx.drawImage(paperCv, 0, 0, PW, PH);
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1.2;
  rr(ctx, 0, 0, PW, PH, 5);
  ctx.stroke();
  ctx.restore();

  if (ba > 0.003) {
    ctx.save();
    ctx.globalAlpha = ba;
    ctx.translate(0, (1 - ba) * 80);
    // جریان آب
    if (lt > 8.7 && lt < 10.6) {
      const sw = 15 * smooth(seg(lt, 8.7, 8.95)) * (1 - smooth(seg(lt, 10.1, 10.5)));
      if (sw > 0.3) {
        const x = -110;
        const sg = ctx.createLinearGradient(x - sw, 0, x + sw, 0);
        sg.addColorStop(0, "rgba(120,200,255,0.5)");
        sg.addColorStop(0.5, "rgba(235,250,255,0.85)");
        sg.addColorStop(1, "rgba(120,200,255,0.5)");
        ctx.fillStyle = sg;
        ctx.fillRect(x - sw + Math.sin(lt * 20) * 1.5, -520, sw * 2, wl + 520);
        ctx.strokeStyle = "rgba(255,255,255,0.7)";
        ctx.lineWidth = 2;
        for (let k = 0; k < 4; k++) {
          const rx = 20 + ((lt * 60 + k * 17) % 50);
          ctx.beginPath();
          ctx.ellipse(x, wl, rx, rx * 0.14, 0, 0, 6.2832);
          ctx.globalAlpha = ba * (1 - rx / 70) * 0.7;
          ctx.stroke();
        }
        ctx.globalAlpha = ba;
      }
    }
    beakerWaterFront(ctx, wl);
    beakerFront(ctx, lt);
    ctx.restore();
    // مدادِ آویز
    const pa = smooth(seg(lt, 9.8, 10.4));
    if (pa > 0.01) {
      ctx.save();
      ctx.globalAlpha = pa;
      drawPencil(ctx, -340, -118 + py, Math.PI / 2, 520, 14);
      ctx.restore();
    }
  }

  // ابزار: مداد (مرحله ۱)
  if (lt < 4.6) {
    const p1 = easeInOut(seg(lt, 1.0, 3.2));
    const enter = easeOutCubic(seg(lt, 0.2, 1.0));
    const exit = easeInCubic(seg(lt, 3.4, 4.4));
    const tipX = -112 + 224 * p1;
    const ox = (1 - enter) * 700 + exit * 900;
    const oy = -(1 - enter) * 120 - exit * 200;
    const jig = lt > 1.0 && lt < 3.2 ? Math.sin(lt * 25) * 1.2 : 0;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetX = 10;
    ctx.shadowOffsetY = 14;
    drawPencil(ctx, tipX + ox, BASE_Y + oy + jig, 0.5, 170, 15);
    ctx.restore();
  }
  // ابزار: ماژیک (مرحله ۲)
  if (lt > 4.3 && lt < 8.5) {
    const enter = easeOutCubic(seg(lt, 4.4, 5.3));
    const exit = easeInCubic(seg(lt, 7.3, 8.3));
    const ox = (1 - enter) * 650 + exit * 800;
    const oy = -(1 - enter) * 150 - exit * 260;
    const dab = lt > 5.3 && lt < 7.3 ? Math.sin(lt * 14) * 1.6 : 0;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetX = 10;
    ctx.shadowOffsetY = 14;
    drawMarker(ctx, ox, BASE_Y + oy + dab, 0.42, "#3fd0ff", 220, 20);
    ctx.restore();
  }

  // ------- برچسب‌های درون صحنه (مرحلهٔ ۳) -------
  const lab3 = smooth(seg(lt, 11.0, 11.7)) * (1 - smooth(seg(lt, 12.8, 13.4)));
  if (lab3 > 0.01) {
    const fs = 34 / cam.z;
    ctx.save();
    ctx.globalAlpha = lab3;
    ctx.lineWidth = 2.2 / cam.z;
    ctx.setLineDash([8 / cam.z, 7 / cam.z]);
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.beginPath();
    ctx.moveTo(-292, BASE_Y);
    ctx.lineTo(-18, BASE_Y);
    ctx.moveTo(-292, WATER_Y);
    ctx.lineTo(-146, WATER_Y);
    ctx.stroke();
    ctx.setLineDash([]);
    // پیکان دوطرفه
    const ax = -200;
    ctx.strokeStyle = C.amber;
    ctx.lineWidth = 3 / cam.z;
    ctx.beginPath();
    ctx.moveTo(ax, BASE_Y + 4);
    ctx.lineTo(ax, WATER_Y - 4);
    ctx.moveTo(ax - 6, BASE_Y + 12);
    ctx.lineTo(ax, BASE_Y + 3);
    ctx.lineTo(ax + 6, BASE_Y + 12);
    ctx.moveTo(ax - 6, WATER_Y - 12);
    ctx.lineTo(ax, WATER_Y - 3);
    ctx.lineTo(ax + 6, WATER_Y - 12);
    ctx.stroke();
    text(ctx, "نقطهٔ جوهر", -302, BASE_Y - 24 / cam.z, { size: fs, weight: 800, align: "right", color: "#fff", glow: "#000", glowBlur: 10 });
    text(ctx, "سطح آب", -302, WATER_Y + 28 / cam.z, { size: fs, weight: 800, align: "right", color: C.cyan, glow: "#000", glowBlur: 10 });
    ctx.restore();
  }
  // برچسب رنگ‌ها (مرحلهٔ ۴)
  BANDS.forEach((b, i) => {
    const p = smooth(seg(lt, 17.0 + i * 0.4, 17.7 + i * 0.4)) * (1 - smooth(seg(lt, 19.4, 19.9)));
    if (p < 0.01) return;
    const yEnd = BASE_Y - b.D;
    ctx.save();
    ctx.globalAlpha = p;
    ctx.strokeStyle = `rgb(${b.col.join(",")})`;
    ctx.lineWidth = 2.4 / cam.z;
    ctx.beginPath();
    ctx.moveTo(b.w * 0.9 + 6, yEnd);
    ctx.lineTo(166, yEnd);
    ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath();
    ctx.arc(166, yEnd, 4 / cam.z, 0, 6.2832);
    ctx.fill();
    text(ctx, b.name, 176, yEnd, { size: 34 / cam.z, weight: 800, align: "left", color: `rgb(${b.col.map((v) => Math.min(255, v + 40)).join(",")})`, glow: "#000", glowBlur: 12 });
    ctx.restore();
  });
  ctx.restore();

  // ------- رابط: مرحله و پنل‌ها -------
  const stepIdx = lt < 4.2 ? 0 : lt < 8.2 ? 1 : lt < 12.2 ? 2 : 3;
  const hudA = smooth(seg(lt, 0.3, 1.0)) * (1 - smooth(seg(lt, 19.4, 20.0)));
  if (hudA > 0.01) {
    ctx.save();
    ctx.globalAlpha = hudA;
    text(ctx, `مرحله ${fa(stepIdx + 1)} از ${fa(4)}`, 1830, 86, { size: 38, weight: 800, align: "right", color: STEPS[stepIdx].col, glow: STEPS[stepIdx].col, glowBlur: 16 });
    for (let k = 0; k < 4; k++) {
      const x = 1830 - (k + 1) * 128 + 12;
      rr(ctx, x, 120, 112, 7, 3.5);
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.fill();
      const fillP = k < stepIdx ? 1 : k === stepIdx ? clamp((lt - STEPS[k].s) / (STEPS[k].e - STEPS[k].s)) : 0;
      if (fillP > 0) {
        rr(ctx, x + 112 * (1 - fillP), 120, 112 * fillP, 7, 3.5);
        ctx.fillStyle = STEPS[k].col;
        ctx.fill();
      }
    }
    ctx.restore();
  }
  STEPS.forEach((st, i) => {
    const p = seg(lt, st.s + 0.35, st.s + 1.15);
    const out = i === 3 ? seg(lt, 19.0, 19.6) : seg(lt, st.e - 0.45, st.e);
    infoPanel(ctx, { x: 1240, cy: 560, w: 590, kicker: st.k, title: st.t, body: st.b, note: st.note, accent: st.col, p, out });
  });
  // نشان زمان تندشده
  const tb = smooth(seg(lt, 13.2, 13.9)) * (1 - smooth(seg(lt, 19.0, 19.5)));
  if (tb > 0.01) {
    ctx.save();
    ctx.globalAlpha = tb;
    glassBadge(ctx, 1830, 975, lt);
    ctx.restore();
  }
  void H;
}

function glassBadge(ctx: Ctx, rx: number, cy: number, lt: number) {
  const w = 430;
  rr(ctx, rx - w, cy - 36, w, 72, 36);
  ctx.fillStyle = "rgba(6,15,32,0.7)";
  ctx.fill();
  ctx.strokeStyle = "rgba(141,255,122,0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // ساعت
  const cx = rx - 40;
  ctx.strokeStyle = "#8dff7a";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 17, 0, 6.2832);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(lt * 6) * 12, cy + Math.sin(lt * 6) * 12);
  ctx.stroke();
  text(ctx, "زمان تندشده: ۱۲۰ برابر", rx - 72, cy + 1, { size: 33, weight: 700, align: "right", color: "#e8ffe4" });
}
