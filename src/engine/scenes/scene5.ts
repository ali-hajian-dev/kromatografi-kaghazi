/* eslint-disable @typescript-eslint/no-explicit-any */
// پردهٔ ۵: سفر به دل کاغذ — فاز ساکن، فاز متحرک و مسابقهٔ مولکول‌ها
import {
  A, C, Ctx, H, W, caps, clamp, drawCover, easeOutCubic, easeOutExpo, fa, infoPanel, lerp, makeCanvas, mulberry, ramp, seg, smooth, text,
} from "../util";

const LW = 2400,
  LH = 2200;
let layers: any[] | null = null;

type Bez = number[]; // x0,y0,x1,y1,x2,y2,x3,y3

function bez(c: Ctx, p: Bez, dx = 0, dy = 0) {
  c.beginPath();
  c.moveTo(p[0] + dx, p[1] + dy);
  c.bezierCurveTo(p[2] + dx, p[3] + dy, p[4] + dx, p[5] + dy, p[6] + dx, p[7] + dy);
}
function bezAt(p: Bez, u: number) {
  const k = 1 - u;
  const a = k * k * k,
    b = 3 * k * k * u,
    c = 3 * k * u * u,
    d = u * u * u;
  return [a * p[0] + b * p[2] + c * p[4] + d * p[6], a * p[1] + b * p[3] + c * p[5] + d * p[7]];
}
function shadedFiber(c: Ctx, p: Bez, w: number, a: number) {
  c.lineCap = "round";
  c.setLineDash([]);
  bez(c, p);
  c.lineWidth = w + 5;
  c.strokeStyle = `rgba(3,26,42,${a})`;
  c.stroke();
  bez(c, p);
  c.lineWidth = w;
  c.strokeStyle = `rgba(22,112,142,${a * 0.95})`;
  c.stroke();
  bez(c, p, -w * 0.1, -w * 0.1);
  c.lineWidth = w * 0.55;
  c.strokeStyle = `rgba(70,190,210,${a * 0.85})`;
  c.stroke();
  bez(c, p, -w * 0.2, -w * 0.2);
  c.lineWidth = Math.max(1.2, w * 0.16);
  c.strokeStyle = `rgba(225,255,255,${a * 0.9})`;
  c.stroke();
  if (w > 10) {
    bez(c, p);
    c.setLineDash([2, Math.max(8, w * 0.45)]);
    c.lineWidth = w * 0.9;
    c.strokeStyle = `rgba(0,20,30,${0.14 * a})`;
    c.stroke();
    c.setLineDash([]);
  }
}

function buildLayer(seed: number, count: number, wmin: number, wmax: number, alpha: number, blur: number) {
  const cv = makeCanvas(LW, LH);
  const c: Ctx = cv.getContext("2d");
  const r = mulberry(seed);
  const mk = (): Bez => {
    const x0 = r() * LW,
      y0 = r() * LH,
      a = r() * Math.PI,
      L = 900 + r() * 1500;
    const dx = Math.cos(a),
      dy = Math.sin(a);
    const nx = -dy,
      ny = dx;
    const o1 = (r() - 0.5) * L * 0.5,
      o2 = (r() - 0.5) * L * 0.5;
    return [x0, y0, x0 + dx * L * 0.33 + nx * o1, y0 + dy * L * 0.33 + ny * o1, x0 + dx * L * 0.66 + nx * o2, y0 + dy * L * 0.66 + ny * o2, x0 + dx * L, y0 + dy * L];
  };
  for (let i = 0; i < count; i++) shadedFiber(c, mk(), wmin + r() * (wmax - wmin), alpha);
  for (let i = 0; i < count * 4; i++) {
    const p = mk();
    c.lineCap = "round";
    bez(c, p);
    c.lineWidth = 1.5 + r() * 2.5;
    c.strokeStyle = `rgba(120,215,230,${alpha * 0.28})`;
    c.stroke();
  }
  if (blur > 0 && caps.filter) {
    const out = makeCanvas(LW, LH);
    const oc: any = out.getContext("2d");
    oc.filter = `blur(${blur}px)`;
    oc.drawImage(cv, 0, 0);
    return out;
  }
  return cv;
}
function ensure() {
  if (layers) return;
  layers = [buildLayer(1, 40, 7, 15, 0.55, 5), buildLayer(2, 22, 16, 34, 0.85, 0.8), buildLayer(3, 7, 60, 120, 0.9, 14)];
}

function drawLayer(ctx: Ctx, l: any, px: number, py: number, s: number, a: number) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(W / 2 + px, H / 2 + py);
  ctx.scale(s, s);
  ctx.drawImage(l, -LW / 2, -LH / 2);
  ctx.restore();
}

// ---- ذرات آب ----
const NW = 340;
const WP = (() => {
  const r = mulberry(77);
  const a = [];
  for (let i = 0; i < NW; i++) a.push({ x: 60 + r() * 1140, y: r() * (H + 200), v: 130 + r() * 200, s: 1.6 + r() * 2.8, ph: r() * 6.28, sw: 10 + r() * 30, k: r() });
  return a;
})();
const NH = 22;
const H2O = (() => {
  const r = mulberry(78);
  const a = [];
  for (let i = 0; i < NH; i++) a.push({ x: 90 + r() * 1080, y: r() * (H + 300), v: 120 + r() * 140, ph: r() * 6.28, sw: 14 + r() * 24 });
  return a;
})();

function flowPhase(lt: number) {
  // انتگرال سرعت جریان (آرام → روان)
  const u = clamp((lt - 9.0) / 1.8);
  const integ = lt < 9 ? 0 : lt < 10.8 ? 1.8 * (u * u * u - (u * u * u * u) / 2) : 0.9 + (lt - 10.8);
  return 0.04 * lt + 0.96 * integ;
}

// ---- مولکول‌های رنگدانه ----
const TYPES = [
  { name: "زرد", sub: "انحلال‌پذیری بالا", col: [255, 214, 70], r: 11, D: 770, a: 0.2 },
  { name: "قرمز", sub: "انحلال‌پذیری خوب", col: [255, 78, 128], r: 13.5, D: 560, a: 0.45 },
  { name: "آبی", sub: "چسبندگی بیشتر", col: [100, 150, 255], r: 16.5, D: 345, a: 0.72 },
  { name: "فیروزه‌ای", sub: "بیشترین چسبندگی", col: [45, 230, 215], r: 19.5, D: 165, a: 0.93 },
];
const NMOL = 13;
const MOL = (() => {
  const r = mulberry(5150);
  const g = () => (r() + r() + r() - 1.5) * 1.2;
  return TYPES.map(() => {
    const a = [];
    for (let i = 0; i < NMOL; i++) a.push({ x: 560 + g() * 90, y: 915 + g() * 38, ph: r() * 6.28, om: 2.2 + r() * 2.2, k: 0.9 + r() * 0.18, d: r() * 0.9 });
    return a;
  });
})();
const f_of = (tt: number) => 1 - Math.pow(1 - clamp(tt / 8), 1.45);

const HERO: { p: Bez; w: number }[] = [
  { p: [-150, 860, 300, 560, 800, 760, 1300, 300], w: 66 },
  { p: [-100, 200, 400, 520, 700, 300, 1250, 720], w: 50 },
  { p: [200, 1250, 700, 900, 150, 500, 520, -150], w: 78 },
];

function sphere(ctx: Ctx, x: number, y: number, r: number, col: number[], a: number) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r);
  g.addColorStop(0, `rgba(${Math.min(255, col[0] + 90)},${Math.min(255, col[1] + 90)},${Math.min(255, col[2] + 90)},${a})`);
  g.addColorStop(0.55, `rgba(${col[0]},${col[1]},${col[2]},${a})`);
  g.addColorStop(1, `rgba(${col[0] * 0.45 | 0},${col[1] * 0.45 | 0},${col[2] * 0.45 | 0},${a})`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.2832);
  ctx.fill();
}

function corner(ctx: Ctx, x: number, y: number, sx: number, sy: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + sy * 70);
  ctx.lineTo(x, y);
  ctx.lineTo(x + sx * 70, y);
  ctx.stroke();
}

export function scene5(ctx: Ctx, lt: number) {
  ensure();
  const L = layers!;
  const plunge = 1 + 2.2 * (1 - easeOutExpo(seg(lt, 0, 3.0)));
  const travel = lt * 20;
  const wob = (d: number) => Math.sin(lt * 0.25) * 40 * d;

  ctx.fillStyle = "#020c16";
  ctx.fillRect(0, 0, W, H);
  // پس‌زمینهٔ الیاف
  ctx.save();
  ctx.translate(W / 2, H / 2);
  const bs = Math.pow(plunge, 0.25) * (1.08 + lt * 0.004);
  ctx.scale(bs, bs);
  ctx.translate(-W / 2, -H / 2);
  ctx.globalAlpha = 0.85;
  drawCover(ctx, A.fibers, 0, 0, W, H, 1.1, wob(0.3), travel * 0.1);
  ctx.restore();
  ctx.fillStyle = "rgba(1,10,20,0.55)";
  ctx.fillRect(0, 0, W, H);

  drawLayer(ctx, L[0], wob(0.25), travel * 0.25, Math.pow(plunge, 0.5) * 1.0, 0.9);
  drawLayer(ctx, L[1], wob(0.55), travel * 0.55, plunge * 1.0, 0.8);

  // الیاف قهرمان (فاز ساکن)
  const hl = ramp(lt, 5.6, 6.4, 9.2, 9.8);
  const hs = Math.pow(plunge, 0.9);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(hs, hs);
  ctx.translate(-W / 2, -H / 2 + travel * 0.7 * 0.5);
  const heroPts: Bez[] = HERO.map((h, i) => {
    const sw = Math.sin(lt * 0.5 + i * 2) * 14;
    const p = h.p.slice();
    p[2] += sw;
    p[5] -= sw;
    return p;
  });
  HERO.forEach((h, i) => {
    shadedFiber(ctx, heroPts[i], h.w, 0.95);
    if (i === 0 && hl > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      bez(ctx, heroPts[0]);
      ctx.lineWidth = h.w + 18;
      ctx.lineCap = "round";
      ctx.strokeStyle = `rgba(255,190,80,${0.3 * hl * (0.75 + 0.25 * Math.sin(lt * 4))})`;
      ctx.stroke();
      bez(ctx, heroPts[0]);
      ctx.lineWidth = h.w * 0.4;
      ctx.strokeStyle = `rgba(255,230,170,${0.25 * hl})`;
      ctx.stroke();
      ctx.restore();
    }
  });
  ctx.restore();

  // ---- آب: ذرات جاری ----
  const fp = flowPhase(lt);
  const wa = smooth(seg(lt, 2.4, 3.6));
  const flowA = smooth(seg(lt, 9.0, 10.8));
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const p of WP) {
    const y = H + 100 - ((fp * p.v + p.y) % (H + 200));
    const x = p.x + p.sw * Math.sin(lt * 0.9 + p.ph);
    const a = (0.28 + 0.55 * flowA) * wa * (0.5 + 0.5 * p.k);
    ctx.fillStyle = `rgba(120,210,255,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, p.s, 0, 6.2832);
    ctx.fill();
    if (flowA > 0.2 && p.k > 0.55) {
      ctx.fillStyle = `rgba(120,210,255,${(a * 0.18 * flowA).toFixed(3)})`;
      ctx.fillRect(x - p.s * 0.5, y, p.s, p.v * 0.12);
    }
  }
  ctx.restore();
  // مولکول‌های آب
  ctx.save();
  for (const m of H2O) {
    const y = H + 150 - ((fp * m.v + m.y) % (H + 300));
    const x = m.x + m.sw * Math.sin(lt * 0.7 + m.ph);
    const ang = lt * 0.8 + m.ph;
    const a = 0.45 * wa * (0.5 + 0.5 * flowA);
    for (const s of [-1, 1]) {
      const ax = x + Math.cos(ang + s * 0.91) * 15;
      const ay = y + Math.sin(ang + s * 0.91) * 15;
      ctx.strokeStyle = `rgba(200,235,255,${a * 0.5})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(ax, ay);
      ctx.stroke();
      sphere(ctx, ax, ay, 5.5, [230,245,255], a);
    }
    sphere(ctx, x, y, 9.5, [90, 170, 255], a);
  }
  ctx.restore();

  // ---- رنگدانه‌ها ----
  const tt = lt - 10.5;
  const mAppear = smooth(seg(lt, 7.6, 8.6));
  if (mAppear > 0.01) {
    // ردها
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    TYPES.forEach((T, ti) => {
      const f = tt > 0 ? f_of(tt) : 0;
      MOL[ti].forEach((m) => {
        const y = m.y - T.D * f * m.k;
        const x = m.x + (m.x - 560) * 0.25 * f;
        const g = ctx.createLinearGradient(0, m.y, 0, y);
        g.addColorStop(0, `rgba(${T.col.join(",")},0)`);
        g.addColorStop(1, `rgba(${T.col.join(",")},${0.1 * mAppear})`);
        ctx.fillStyle = g;
        ctx.fillRect(x - T.r * 0.7, Math.min(y, m.y), T.r * 1.4, Math.abs(m.y - y));
      });
    });
    ctx.restore();
    for (let ti = TYPES.length - 1; ti >= 0; ti--) {
      const T = TYPES[ti];
      const f = tt > 0 ? f_of(tt) : 0;
      MOL[ti].forEach((m) => {
        const appear = smooth(seg(lt, 7.6 + m.d * 0.8, 8.6 + m.d * 0.8));
        const pulse = 0.5 + 0.5 * Math.sin(m.om * Math.max(0, tt) + m.ph);
        const stuck = tt > 0 ? T.a * Math.pow(pulse, 4) : 0;
        const y = m.y - T.D * f * m.k * (1 - 0.07 * T.a * pulse) + 7 * Math.sin(lt * 1.3 + m.ph);
        const x = m.x + (m.x - 560) * 0.25 * f + 12 * Math.sin(lt * 1.2 + m.ph);
        const r = T.r * (0.5 + 0.5 * appear) * (1 + 0.04 * Math.sin(lt * 3 + m.ph));
        ctx.save();
        ctx.globalAlpha = appear;
        // درخشش
        ctx.globalCompositeOperation = "lighter";
        const gg = ctx.createRadialGradient(x, y, 0, x, y, r * 2.7);
        gg.addColorStop(0, `rgba(${T.col.join(",")},0.38)`);
        gg.addColorStop(1, `rgba(${T.col.join(",")},0)`);
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(x, y, r * 2.7, 0, 6.2832);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
        // اتم‌های اقماری
        const ang = lt * 0.8 + m.ph;
        for (let s = 0; s < 2; s++) {
          const ax = x + Math.cos(ang + s * 2.5) * r * 1.4;
          const ay = y + Math.sin(ang + s * 2.5) * r * 1.4;
          ctx.strokeStyle = `rgba(${T.col.join(",")},0.5)`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(ax, ay);
          ctx.stroke();
          sphere(ctx, ax, ay, r * 0.4, T.col, 0.95);
        }
        sphere(ctx, x, y, r, T.col, 1);
        if (stuck > 0.18) {
          ctx.strokeStyle = `rgba(255,200,90,${stuck * 0.8})`;
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 6]);
          ctx.beginPath();
          ctx.arc(x, y, r * (1.7 + stuck * 0.5), 0, 6.2832);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
      });
    }
  }

  // لایهٔ نزدیک (عمق میدان)
  drawLayer(ctx, L[2], wob(1.0), travel * 1.0, Math.pow(plunge, 1.5), 0.62);

  // ---- پیکان‌های جریان (فاز متحرک) ----
  const fa3 = ramp(lt, 9.8, 10.6, 13.0, 13.8);
  if (fa3 > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let k = 0; k < 5; k++) {
      const y = H + 100 - ((lt * 150 + k * 210) % (H + 200));
      const e = Math.sin(Math.PI * clamp((H + 100 - y) / (H + 100)));
      ctx.strokeStyle = `rgba(110,215,255,${0.85 * fa3 * e})`;
      ctx.lineWidth = 11;
      ctx.shadowColor = "#4fd8ff";
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.moveTo(1090, y + 18);
      ctx.lineTo(1120, y - 14);
      ctx.lineTo(1150, y + 18);
      ctx.stroke();
    }
    ctx.restore();
    text(ctx, "جهت جریان آب", 1120, 120, { size: 32, weight: 700, color: C.cyan, alpha: fa3 });
  }

  // ---- برچسب رنگ‌ها ----
  TYPES.forEach((T, i) => {
    const p = smooth(seg(lt, 15.6 + i * 0.35, 16.3 + i * 0.35));
    if (p < 0.01) return;
    const f = f_of(tt);
    const ym = MOL[i].reduce((s, m) => s + (m.y - T.D * f * m.k), 0) / NMOL;
    const xm = 560 + 170 + T.r * 2;
    ctx.save();
    ctx.globalAlpha = p;
    ctx.strokeStyle = `rgba(${T.col.join(",")},0.8)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(xm + 40, ym);
    ctx.lineTo(xm + 130, ym);
    ctx.stroke();
    ctx.fillStyle = `rgb(${T.col.join(",")})`;
    ctx.beginPath();
    ctx.arc(xm + 130, ym, 5, 0, 6.2832);
    ctx.fill();
    text(ctx, T.name, xm + 148, ym - 18, { size: 40, weight: 800, align: "left", color: `rgb(${T.col.join(",")})`, glow: "#000", glowBlur: 14 });
    text(ctx, T.sub, xm + 148, ym + 22, { size: 29, align: "left", color: "rgba(226,238,252,0.9)", glow: "#000", glowBlur: 10 });
    ctx.restore();
  });

  // ---- هدایت‌گر فاز ساکن ----
  if (hl > 0.01) {
    const pt = bezAt(heroPts[0], 0.8);
    const px = (pt[0] - W / 2) * hs + W / 2;
    const py2 = (pt[1] + travel * 0.35 - H / 2) * hs + H / 2;
    ctx.save();
    ctx.globalAlpha = hl;
    ctx.strokeStyle = "rgba(255,200,100,0.9)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(px, py2);
    ctx.lineTo(1200, 560);
    ctx.stroke();
    ctx.fillStyle = "#ffc864";
    ctx.beginPath();
    ctx.arc(px, py2, 8, 0, 6.2832);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,200,100,0.6)";
    ctx.beginPath();
    ctx.arc(px, py2, 16 + 10 * ((lt * 1.2) % 1), 0, 6.2832);
    ctx.stroke();
    ctx.restore();
  }

  // ---- رابط میکروسکوپ ----
  const hud = smooth(seg(lt, 0.4, 1.2));
  ctx.save();
  ctx.globalAlpha = hud * 0.55;
  ctx.strokeStyle = "#8fe3ff";
  ctx.lineWidth = 3;
  corner(ctx, 60, 60, 1, 1);
  corner(ctx, W - 60, 60, -1, 1);
  corner(ctx, 60, H - 60, 1, -1);
  corner(ctx, W - 60, H - 60, -1, -1);
  ctx.restore();
  const mag = Math.round(8 * Math.pow(50, easeOutCubic(seg(lt, 0, 3.4))));
  text(ctx, "نمای میکروسکوپی", 100, 100, { size: 30, weight: 600, align: "left", color: C.mute, alpha: hud });
  text(ctx, `بزرگنمایی: ${fa(mag)} برابر`, 100, 150, { size: 44, weight: 800, align: "left", color: C.cyan, alpha: hud, glow: "rgba(79,216,255,0.6)", glowBlur: 20 });
  // خط‌کش مقیاس
  ctx.save();
  ctx.globalAlpha = hud * 0.9;
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(100, 975);
  ctx.lineTo(300, 975);
  ctx.moveTo(100, 963);
  ctx.lineTo(100, 987);
  ctx.moveTo(300, 963);
  ctx.lineTo(300, 987);
  ctx.stroke();
  ctx.restore();
  text(ctx, "۵۰ میکرومتر", 100, 1012, { size: 28, align: "left", color: "rgba(255,255,255,0.9)", alpha: hud });

  // ---- پنل‌ها ----
  infoPanel(ctx, { x: 1240, cy: 540, w: 590, kicker: "نمای میکروسکوپی", title: "درون کاغذ صافی", body: "کاغذ صافی شبکه‌ای از الیاف درهم‌تنیدهٔ سلولز است؛ میان این الیاف، مجراهای بسیار ریزی وجود دارد.", accent: "#8f6bff", p: seg(lt, 1.9, 2.7), out: seg(lt, 5.0, 5.5) });
  infoPanel(ctx, { x: 1240, cy: 540, w: 590, kicker: "عنصر نخست", title: "فاز ساکن", body: "الیاف سلولزِ کاغذ ثابت می‌مانند و مولکول‌ها را تا اندازه‌ای به خود می‌چسبانند.", accent: "#ffb347", p: seg(lt, 5.7, 6.5), out: seg(lt, 9.2, 9.7) });
  infoPanel(ctx, { x: 1240, cy: 540, w: 590, kicker: "عنصر دوم", title: "فاز متحرک", body: "آب، حلال ماست؛ با نیروی مویینگی بالا می‌رود و رنگدانه‌ها را با خود می‌برد.", accent: "#4fd8ff", p: seg(lt, 9.9, 10.7), out: seg(lt, 13.0, 13.5) });
  infoPanel(ctx, {
    x: 1240,
    cy: 540,
    w: 590,
    kicker: "رازِ جداسازی",
    title: "مسابقهٔ مولکول‌ها",
    body: "هر رنگدانه‌ای که در آب بهتر حل شود و کمتر به کاغذ بچسبد، سریع‌تر و بالاتر می‌رود.",
    note: { title: "نتیجه", body: "هر رنگدانه جایگاه مخصوص خودش را پیدا می‌کند." },
    accent: "#ff6aa8",
    p: seg(lt, 13.7, 14.5),
  });
  void lerp;
}
