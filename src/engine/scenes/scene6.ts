/* eslint-disable @typescript-eslint/no-explicit-any */
// پردهٔ ۶: کاربردهای واقعی و تیتراژ پایانی
import { A, C, Ctx, H, W, clamp, drawCover, dust, easeInOut, easeOutCubic, glass, lerp, rr, seg, smooth, softBlob, spec, text, words, wrap } from "../util";
import { specFill } from "./scene1";

function peaks(ctx: Ctx, cx: number, cy: number, w: number, h: number, p: number, col: string, ps: [number, number, number][]) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy + h / 2);
  ctx.lineTo(cx + w / 2, cy + h / 2);
  ctx.stroke();
  ctx.beginPath();
  const n = 120;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    if (u > p) break;
    let v = 0;
    for (const [c0, a, s] of ps) v += a * Math.exp(-Math.pow((u - c0) / s, 2));
    const x = cx - w / 2 + u * w;
    const y = cy + h / 2 - v * h;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = col;
  ctx.lineWidth = 12;
  ctx.globalAlpha = 0.2;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.restore();
}

function iconMedical(ctx: Ctx, cx: number, cy: number, p: number, t: number) {
  ctx.save();
  ctx.translate(cx, cy - 20);
  ctx.globalAlpha = p;
  // کپسول
  ctx.save();
  ctx.rotate(-0.55 + Math.sin(t * 1.2) * 0.04);
  const pw = 210,
    ph = 86;
  rr(ctx, -pw / 2, -ph / 2, pw / 2, ph, ph / 2);
  const g1 = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2);
  g1.addColorStop(0, "#7fe6ff");
  g1.addColorStop(1, "#1a90c8");
  ctx.fillStyle = g1;
  ctx.fill();
  rr(ctx, 0, -ph / 2, pw / 2, ph, ph / 2);
  const g2 = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2);
  g2.addColorStop(0, "#ffffff");
  g2.addColorStop(1, "#b6c4d6");
  ctx.fillStyle = g2;
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.fillRect(-pw / 2 + 24, -ph / 2 + 10, pw - 48, 8);
  ctx.restore();
  // صلیب
  ctx.translate(112, -78);
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, 6.2832);
  ctx.fillStyle = "rgba(255,70,100,0.95)";
  ctx.shadowColor = "rgba(255,70,100,0.8)";
  ctx.shadowBlur = 26;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#fff";
  ctx.fillRect(-6, -22, 12, 44);
  ctx.fillRect(-22, -6, 44, 12);
  ctx.restore();
}
function iconFood(ctx: Ctx, cx: number, cy: number, p: number, t: number) {
  const cols = ["#ff4d6d", "#ffd23f", "#4fd8ff", "#7dff7a", "#b57bff"];
  const pos = [
    [-100, 20],
    [-30, -50],
    [50, 10],
    [-20, 50],
    [100, -40],
  ];
  ctx.save();
  ctx.globalAlpha = p;
  pos.forEach((q, i) => {
    const bob = Math.sin(t * 1.5 + i) * 5;
    const x = cx + q[0],
      y = cy - 20 + q[1] + bob;
    const g = ctx.createRadialGradient(x - 14, y - 16, 4, x, y, 46);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.25, cols[i]);
    g.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = g;
    ctx.shadowColor = cols[i];
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(x, y, 44 - (i % 2) * 6, 0, 6.2832);
    ctx.fill();
  });
  ctx.restore();
}
function iconEnv(ctx: Ctx, cx: number, cy: number, p: number, t: number) {
  ctx.save();
  ctx.translate(cx, cy - 20);
  ctx.globalAlpha = p;
  // قطره
  ctx.beginPath();
  ctx.moveTo(0, -100);
  ctx.bezierCurveTo(46, -40, 76, -6, 76, 34);
  ctx.arc(0, 34, 76, 0, Math.PI, false);
  ctx.bezierCurveTo(-76, -6, -46, -40, 0, -100);
  const g = ctx.createLinearGradient(0, -100, 0, 110);
  g.addColorStop(0, "rgba(110,225,255,0.95)");
  g.addColorStop(1, "rgba(20,110,220,0.95)");
  ctx.fillStyle = g;
  ctx.shadowColor = "rgba(80,200,255,0.8)";
  ctx.shadowBlur = 30;
  ctx.fill();
  ctx.shadowBlur = 0;
  // برگ
  ctx.save();
  ctx.rotate(0.3 + Math.sin(t) * 0.03);
  ctx.beginPath();
  ctx.moveTo(-6, 70);
  ctx.bezierCurveTo(-50, 30, -30, -20, 30, -34);
  ctx.bezierCurveTo(44, 20, 20, 62, -6, 70);
  ctx.fillStyle = "rgba(190,255,170,0.95)";
  ctx.fill();
  ctx.strokeStyle = "rgba(20,100,60,0.7)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-6, 70);
  ctx.quadraticCurveTo(0, 20, 28, -30);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

const CARDS = [
  { t: "پزشکی", b: "شناسایی دارو و مواد در نمونه‌های آزمایشگاهی", icon: iconMedical, col: "#ff6a8a", cc: "rgba(255,106,138,0.95)" },
  { t: "صنایع غذایی", b: "تشخیص رنگ‌های افزودنی در شکلات و نوشیدنی", icon: iconFood, col: "#ffd23f", cc: "rgba(255,210,63,0.95)" },
  { t: "محیط زیست", b: "بررسی آلودگی آب و کنترل کیفیت مواد", icon: iconEnv, col: "#4fd8ff", cc: "rgba(79,216,255,0.95)" },
];
const PEAKS: [number, number, number][][] = [
  [[0.18, 0.5, 0.04], [0.38, 0.95, 0.035], [0.6, 0.65, 0.05], [0.82, 0.35, 0.04]],
  [[0.12, 0.9, 0.03], [0.3, 0.45, 0.04], [0.55, 0.8, 0.04], [0.75, 0.5, 0.03], [0.9, 0.3, 0.03]],
  [[0.25, 0.4, 0.05], [0.45, 0.7, 0.04], [0.7, 1.0, 0.045], [0.88, 0.3, 0.03]],
];

function strip(ctx: Ctx, cx: number, lt: number, flip: number) {
  const w = 190,
    h = 760,
    top = 160;
  const a = smooth(seg(lt, 8.0, 9.0));
  if (a < 0.01) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(0, (1 - easeOutCubic(seg(lt, 8.0, 9.2))) * 120);
  rr(ctx, cx - w / 2, top, w, h, 8);
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 40;
  ctx.fillStyle = "#efe9d8";
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.save();
  rr(ctx, cx - w / 2, top, w, h, 8);
  ctx.clip();
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = a * 0.5;
  drawCover(ctx, A.paper, cx - w / 2, top, w, h, 1.4);
  ctx.globalAlpha = a;
  const cols = [
    [255, 198, 30, 520],
    [240, 45, 95, 400],
    [45, 95, 235, 280],
    [15, 175, 195, 150],
  ];
  const prog = easeOutCubic(seg(lt, 8.6, 13.5));
  cols.forEach((c, i) => {
    const D = c[3] * prog * (flip ? 1 : 0.97);
    const yb = top + h - 130;
    const y = yb - D;
    const g = ctx.createLinearGradient(0, yb, 0, y);
    g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},0.0)`);
    g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0.5)`);
    ctx.fillStyle = g;
    ctx.fillRect(cx - 24 - i * 3, y, 48 + i * 6, yb - y);
    softBlob(ctx, cx, y, 54 + i * 6, 26, [c[0], c[1], c[2]], 0.75);
  });
  ctx.restore();
  ctx.restore();
}

export function scene6(ctx: Ctx, lt: number) {
  ctx.fillStyle = "#030912";
  ctx.fillRect(0, 0, W, H);
  const cardsA = 1 - smooth(seg(lt, 7.2, 8.2));
  const credA = smooth(seg(lt, 8.0, 9.0));

  ctx.save();
  const z = 1 + lt * 0.004;
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -H / 2);
  // پس‌زمینه
  ctx.save();
  ctx.globalAlpha = lerp(0.5, 0.32, credA);
  drawCover(ctx, A.ink, 0, 0, W, H, 1.1, Math.sin(lt * 0.2) * 40, 0);
  ctx.restore();
  const rg = ctx.createRadialGradient(W / 2, H / 2, 150, W / 2, H / 2, 1100);
  rg.addColorStop(0, "rgba(3,9,18,0.55)");
  rg.addColorStop(1, "rgba(3,9,18,0.9)");
  ctx.fillStyle = rg;
  ctx.fillRect(-60, -60, W + 120, H + 120);
  dust(ctx, lt, { n: 110, seed: 61, alpha: 0.6, speed: 12 });

  // ---- کاربردها ----
  if (cardsA > 0.003) {
    ctx.save();
    ctx.globalAlpha = cardsA;
    words(ctx, "کروماتوگرافی در دنیای واقعی", W / 2, 140, 84, 900, lt, { delay: 0.5, stagger: 0.22, glow: "rgba(79,216,255,0.45)", glowBlur: 30 });
    words(ctx, "از آزمایشگاه مدرسه تا صنعت", W / 2, 218, 40, 400, lt, { delay: 1.1, stagger: 0.15, color: C.mute });
    CARDS.forEach((cd, j) => {
      const cx = 1480 - j * 520;
      const t0 = 1.0 + j * 1.5;
      const p = easeOutCubic(seg(lt, t0, t0 + 0.9));
      if (p < 0.003) return;
      ctx.save();
      ctx.translate(cx, 600 + (1 - p) * 90);
      ctx.globalAlpha *= p;
      glass(ctx, -225, -290, 450, 600, { accent: cd.col });
      // نور رنگی پشت آیکن
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const og = ctx.createRadialGradient(0, -130, 0, 0, -130, 230);
      og.addColorStop(0, cd.col + "55");
      og.addColorStop(1, cd.col + "00");
      ctx.fillStyle = og;
      ctx.fillRect(-250, -360, 500, 460);
      ctx.restore();
      cd.icon(ctx, 0, -120, easeOutCubic(seg(lt, t0 + 0.2, t0 + 1.0)), lt);
      peaks(ctx, 0, 40, 340, 100, easeInOut(seg(lt, t0 + 0.5, t0 + 2.0)), cd.cc, PEAKS[j]);
      text(ctx, cd.t, 0, 150, { size: 54, weight: 900, glow: cd.col, glowBlur: 22 });
      const lines = wrap(ctx, cd.b, 370, 32, 400);
      lines.forEach((l, i) => text(ctx, l, 0, 215 + i * 46, { size: 32, color: "rgba(226,238,252,0.92)", alpha: smooth(seg(lt, t0 + 0.6 + i * 0.1, t0 + 1.2 + i * 0.1)) }));
      ctx.restore();
    });
    ctx.restore();
  }

  // ---- تیتراژ پایانی ----
  if (credA > 0.003) {
    ctx.save();
    ctx.globalAlpha = credA;
    strip(ctx, 250, lt, 0);
    strip(ctx, W - 250, lt, 1);
    // نوار نور عبوری
    const sw = seg(lt, 7.3, 8.9);
    if (sw > 0 && sw < 1) {
      const x = lerp(W + 200, -200, easeInOut(sw));
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const g = ctx.createLinearGradient(x - 160, 0, x + 160, 0);
      g.addColorStop(0, "rgba(255,60,140,0)");
      g.addColorStop(0.35, "rgba(255,200,60,0.4)");
      g.addColorStop(0.5, "rgba(255,255,255,0.75)");
      g.addColorStop(0.65, "rgba(80,210,255,0.4)");
      g.addColorStop(1, "rgba(80,100,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - 160, 0, 320, H);
      ctx.restore();
    }
    const T0 = 8.6;
    words(ctx, "هفته آزمایشگاه", W / 2, 118, 42, 600, lt, { delay: T0, stagger: 0.15, color: "rgba(180,215,245,0.9)" });
    words(ctx, "کروماتوگرافی کاغذی", W / 2, 232, 116, 900, lt, { delay: T0 + 0.3, stagger: 0.3, glow: "rgba(110,190,255,0.6)", glowBlur: 36 });
    words(ctx, "راز پنهان رنگ‌ها", W / 2, 345, 68, 800, lt, { delay: T0 + 0.9, stagger: 0.25, fill: specFill(ctx, lt) });
    // خط طیفی
    const lp = easeOutCubic(seg(lt, T0 + 1.3, T0 + 2.3));
    if (lp > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const lg = ctx.createLinearGradient(W / 2 - 360, 0, W / 2 + 360, 0);
      for (let i = 0; i <= 6; i++) lg.addColorStop(i / 6, spec(i * 50, 1, 60));
      ctx.fillStyle = lg;
      ctx.fillRect(W / 2 - 360 * lp, 410, 720 * lp, 4);
      ctx.restore();
    }
    const rows = [
      { l: "سازنده", v: "علی حاجیان", y: 520, d: T0 + 1.6 },
      { l: "دبیر راهنما", v: "آقای موسوی‌زاده", y: 695, d: T0 + 2.3 },
      { l: "مدرسه", v: "تیزهوشان استاد شهریار — ناحیه ۵ تبریز", y: 870, d: T0 + 3.0 },
    ];
    for (const r of rows) {
      words(ctx, r.l, W / 2, r.y, 36, 700, lt, { delay: r.d, stagger: 0.1, dur: 0.7, color: C.cyan, glow: "rgba(79,216,255,0.5)", glowBlur: 14, rise: 20 });
      words(ctx, r.v, W / 2, r.y + 68, r.v.length > 24 ? 62 : 74, 800, lt, { delay: r.d + 0.25, stagger: 0.16, dur: 0.9, glow: "rgba(255,255,255,0.25)", glowBlur: 20, rise: 40 });
    }
    // خط پایانی طیف
    const bp = smooth(seg(lt, T0 + 3.6, T0 + 4.8));
    if (bp > 0.01) {
      ctx.save();
      ctx.globalAlpha *= bp;
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = spec(i * 50, 0.95, 58);
        rr(ctx, W / 2 - 280 + i * 80, 1010, 70, 8, 4);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
  void H;
  void clamp;
}
