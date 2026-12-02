/* eslint-disable @typescript-eslint/no-explicit-any */
// پردهٔ ۳: ابزارهای ساده و ایمنی حرفه‌ای
import { BK, beakerBack, beakerFront, beakerWaterFront, drawBottle, drawMarker, drawPencil } from "../objects";
import { A, C, Ctx, H, W, caps, dust, drawCover, easeOutCubic, glass, rr, seg, smooth, text, words, wrap } from "../util";

const BASE = 740;

function rsub(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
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

function strokeIcon(ctx: Ctx, build: () => void, p: number, color: string) {
  if (p <= 0.001) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const L = 760;
  ctx.setLineDash([L, L]);
  ctx.lineDashOffset = L * (1 - p);
  ctx.globalCompositeOperation = "lighter";
  build();
  ctx.strokeStyle = color.replace("A", "0.2");
  ctx.lineWidth = 18;
  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";
  build();
  ctx.strokeStyle = color.replace("A", "1");
  ctx.lineWidth = 6.5;
  ctx.stroke();
  ctx.restore();
}

function iconGoggles(ctx: Ctx, cx: number, cy: number, p: number) {
  ctx.save();
  ctx.translate(cx, cy);
  strokeIcon(
    ctx,
    () => {
      ctx.beginPath();
      rsub(ctx, -148, -52, 136, 104, 40);
      rsub(ctx, 12, -52, 136, 104, 40);
      ctx.moveTo(-12, -8);
      ctx.quadraticCurveTo(0, -30, 12, -8);
      ctx.moveTo(-148, -12);
      ctx.quadraticCurveTo(-182, -10, -196, 6);
      ctx.moveTo(148, -12);
      ctx.quadraticCurveTo(182, -10, 196, 6);
      ctx.moveTo(-112, -22);
      ctx.lineTo(-84, -34);
      ctx.moveTo(48, -22);
      ctx.lineTo(76, -34);
    },
    p,
    "rgba(79,216,255,A)"
  );
  ctx.restore();
}
function iconGlass(ctx: Ctx, cx: number, cy: number, p: number) {
  ctx.save();
  ctx.translate(cx, cy);
  strokeIcon(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(-70, -92);
      ctx.lineTo(-70, 70);
      ctx.quadraticCurveTo(-70, 92, -48, 92);
      ctx.lineTo(48, 92);
      ctx.quadraticCurveTo(70, 92, 70, 70);
      ctx.lineTo(70, -92);
      ctx.moveTo(-82, -92);
      ctx.lineTo(82, -92);
      ctx.moveTo(-70, 20);
      ctx.lineTo(70, 20);
    },
    p,
    "rgba(255,200,80,A)"
  );
  strokeIcon(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(6, -92);
      ctx.lineTo(-14, -50);
      ctx.lineTo(18, -22);
      ctx.lineTo(-6, 20);
      ctx.lineTo(16, 50);
    },
    Math.max(0, p * 1.4 - 0.4),
    "rgba(255,90,120,A)"
  );
  ctx.restore();
}
function iconHands(ctx: Ctx, cx: number, cy: number, p: number) {
  ctx.save();
  ctx.translate(cx, cy);
  strokeIcon(
    ctx,
    () => {
      ctx.beginPath();
      ctx.moveTo(0, -96);
      ctx.bezierCurveTo(30, -48, 62, -12, 62, 26);
      ctx.arc(0, 26, 62, 0, Math.PI, false);
      ctx.bezierCurveTo(-62, -12, -30, -48, 0, -96);
      ctx.moveTo(-26, 30);
      ctx.lineTo(-6, 52);
      ctx.lineTo(30, 6);
      ctx.moveTo(108, -42);
      ctx.arc(94, -42, 14, 0, 6.2832);
      ctx.moveTo(-72, -58);
      ctx.arc(-84, -58, 11, 0, 6.2832);
      ctx.moveTo(120, 40);
      ctx.arc(112, 40, 8, 0, 6.2832);
    },
    p,
    "rgba(141,255,122,A)"
  );
  ctx.restore();
}

function itemPaper(ctx: Ctx, cx: number) {
  const w = 170,
    h = 340;
  ctx.save();
  ctx.translate(cx, BASE);
  ctx.rotate(-0.035);
  rr(ctx, -w / 2, -h, w, h, 8);
  ctx.fillStyle = "#efe9d9";
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 30;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.save();
  rr(ctx, -w / 2, -h, w, h, 8);
  ctx.clip();
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = 0.55;
  drawCover(ctx, A.paper, -w / 2, -h, w, h, 1.3);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, "rgba(0,0,0,0.18)");
  g.addColorStop(0.3, "rgba(255,255,255,0.12)");
  g.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = g;
  ctx.fillRect(-w / 2, -h, w, h);
  ctx.restore();
  ctx.restore();
}
function itemBeaker(ctx: Ctx, cx: number, t: number) {
  const s = 0.6;
  ctx.save();
  ctx.translate(cx, BASE - BK.bot * s);
  ctx.scale(s, s);
  beakerBack(ctx, 300, t);
  beakerWaterFront(ctx, 300);
  beakerFront(ctx, t);
  ctx.restore();
}
function itemPencil(ctx: Ctx, cx: number) {
  drawPencil(ctx, cx, BASE - 410, Math.PI, 300, 17);
}
function itemMarker(ctx: Ctx, cx: number) {
  drawMarker(ctx, cx, BASE - 440, Math.PI, "#3fd0ff", 330, 21);
}
function itemBottle(ctx: Ctx, cx: number, t: number) {
  drawBottle(ctx, cx, BASE, 400, t);
}

const ITEMS = [
  { n: "کاغذ صافی", s: "فاز ساکن", draw: (c: Ctx, x: number) => itemPaper(c, x) },
  { n: "لیوان شیشه‌ای", s: "ظرف حلال", draw: (c: Ctx, x: number, t: number) => itemBeaker(c, x, t) },
  { n: "مداد", s: "رسم خط مبنا", draw: (c: Ctx, x: number) => itemPencil(c, x) },
  { n: "ماژیک پایه‌آب", s: "نمونهٔ رنگی", draw: (c: Ctx, x: number) => itemMarker(c, x) },
  { n: "آب", s: "فاز متحرک", draw: (c: Ctx, x: number, t: number) => itemBottle(c, x, t) },
];

const SAFE = [
  { t: "عینک و روپوش", b: "همیشه از عینک ایمنی و روپوش آزمایشگاه استفاده کنید.", icon: iconGoggles, col: "#4fd8ff" },
  { t: "ظرف شیشه‌ای", b: "آن را با احتیاط جابه‌جا کنید و شکستگی را به معلم خبر دهید.", icon: iconGlass, col: "#ffc83d" },
  { t: "بهداشت دست‌ها", b: "هیچ ماده‌ای را نچشید و پس از آزمایش دست‌ها را بشویید.", icon: iconHands, col: "#8dff7a" },
];

export function scene3(ctx: Ctx, lt: number) {
  ctx.fillStyle = "#040a15";
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  const zz = 1.0 + lt * 0.004;
  ctx.translate(W / 2, H / 2);
  ctx.scale(zz, zz);
  ctx.translate(-W / 2, -H / 2);
  drawCover(ctx, A.bg, 0, 0, W, H, 1.2, Math.sin(lt * 0.3) * 20, 0);
  ctx.fillStyle = "rgba(2,6,16,0.66)";
  ctx.fillRect(-60, -60, W + 120, H + 120);

  // سطح میز
  const dg = ctx.createLinearGradient(0, BASE - 10, 0, H);
  dg.addColorStop(0, "rgba(40,70,110,0.55)");
  dg.addColorStop(0.18, "rgba(12,22,42,0.9)");
  dg.addColorStop(1, "rgba(3,7,15,1)");
  ctx.fillStyle = dg;
  ctx.fillRect(-60, BASE, W + 120, H - BASE + 60);
  ctx.fillStyle = "rgba(140,200,255,0.35)";
  ctx.fillRect(-60, BASE - 1, W + 120, 2);
  // نور مرکزی
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const sp = ctx.createRadialGradient(W / 2, BASE - 200, 0, W / 2, BASE - 200, 1000);
  sp.addColorStop(0, "rgba(60,140,200,0.22)");
  sp.addColorStop(1, "rgba(60,140,200,0)");
  ctx.fillStyle = sp;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  dust(ctx, lt, { n: 90, seed: 31, alpha: 0.5, speed: 10 });

  // ---- ابزارها ----
  const exTools = easeOutCubic(seg(lt, 6.9, 7.8));
  if (lt < 8) {
    words(ctx, "ابزارهای ساده و در دسترس", W / 2, 130, 76, 800, lt, { delay: 0.3, stagger: 0.22, exitAt: 6.8, exitDur: 0.6, glow: "rgba(79,216,255,0.4)" });
    words(ctx, "همه‌چیز قابل اجرا در کلاس درس", W / 2, 205, 40, 400, lt, { delay: 0.9, stagger: 0.15, color: C.mute, exitAt: 6.8, exitDur: 0.6 });
    for (let i = 0; i < 5; i++) {
      const cx = 1640 - i * 340;
      const t0 = 1.2 + i * 0.8;
      const p = easeOutCubic(seg(lt, t0, t0 + 0.9));
      if (p <= 0.003) continue;
      ctx.save();
      const a = p * (1 - exTools);
      ctx.globalAlpha = a;
      // درخشش کف
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.translate(cx, BASE + 6);
      ctx.scale(1, 0.14);
      const eg = ctx.createRadialGradient(0, 0, 0, 0, 0, 200);
      eg.addColorStop(0, "rgba(90,200,255,0.5)");
      eg.addColorStop(1, "rgba(90,200,255,0)");
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(0, 0, 200, 0, 6.2832);
      ctx.fill();
      ctx.restore();
      ctx.translate(0, (1 - p) * 90 + exTools * 60);
      if (caps.filter && p < 0.98) (ctx as any).filter = `blur(${((1 - p) * 12).toFixed(1)}px)`;
      ITEMS[i].draw(ctx, cx, lt);
      (ctx as any).filter = "none";
      ctx.restore();
      // جرقهٔ ورود
      const fl = 1 - seg(lt, t0, t0 + 0.5);
      if (fl > 0 && fl < 1) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const fg = ctx.createRadialGradient(cx, BASE - 190, 0, cx, BASE - 190, 320);
        fg.addColorStop(0, `rgba(160,225,255,${0.45 * fl})`);
        fg.addColorStop(1, "rgba(160,225,255,0)");
        ctx.fillStyle = fg;
        ctx.fillRect(cx - 320, BASE - 510, 640, 640);
        ctx.restore();
      }
      // برچسب
      const la = smooth(seg(lt, t0 + 0.4, t0 + 1.1)) * (1 - exTools);
      text(ctx, ITEMS[i].n, cx, BASE + 105, { size: 46, weight: 800, alpha: la, glow: "rgba(79,216,255,0.35)", glowBlur: 20 });
      text(ctx, ITEMS[i].s, cx, BASE + 165, { size: 33, color: C.cyan, alpha: la * 0.95 });
    }
  }

  // ---- ایمنی ----
  if (lt > 7.3) {
    words(ctx, "ایمنی؛ پیش از هر آزمایش", W / 2, 130, 84, 900, lt, { delay: 7.8, stagger: 0.24, glow: "rgba(255,200,80,0.45)", glowBlur: 34 });
    words(ctx, "نخستین قانون آزمایشگاه", W / 2, 210, 40, 400, lt, { delay: 8.5, stagger: 0.15, color: C.mute });
    for (let j = 0; j < 3; j++) {
      const cx = 1480 - j * 520;
      const t0 = 8.4 + j * 0.8;
      const p = easeOutCubic(seg(lt, t0, t0 + 0.9));
      if (p <= 0.003) continue;
      ctx.save();
      ctx.translate(cx, 560 + (1 - p) * 70);
      ctx.globalAlpha = p;
      glass(ctx, -235, -250, 470, 520, { accent: SAFE[j].col });
      SAFE[j].icon(ctx, 0, -120, easeOutCubic(seg(lt, t0 + 0.3, t0 + 1.7)));
      text(ctx, SAFE[j].t, 0, 20, { size: 50, weight: 800, glow: SAFE[j].col, glowBlur: 20 });
      const lines = wrap(ctx, SAFE[j].b, 390, 33, 400);
      lines.forEach((l, i) => text(ctx, l, 0, 100 + i * 50, { size: 33, color: "rgba(226,238,252,0.92)", alpha: smooth(seg(lt, t0 + 0.7 + i * 0.12, t0 + 1.3 + i * 0.12)) }));
      ctx.restore();
    }
    // بنر معلم
    const bp = easeOutCubic(seg(lt, 11.0, 11.9));
    if (bp > 0.003) {
      ctx.save();
      ctx.globalAlpha = bp;
      ctx.translate(0, (1 - bp) * 40);
      glass(ctx, W / 2 - 620, 880, 1240, 100, { r: 50, fill: "rgba(70,45,0,0.55)" });
      ctx.strokeStyle = "rgba(255,200,80,0.7)";
      rr(ctx, W / 2 - 620, 880, 1240, 100, 50);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // مثلث هشدار
      const tx = W / 2 + 545,
        ty = 930;
      ctx.beginPath();
      ctx.moveTo(tx, ty - 30);
      ctx.lineTo(tx + 32, ty + 24);
      ctx.lineTo(tx - 32, ty + 24);
      ctx.closePath();
      ctx.lineJoin = "round";
      ctx.strokeStyle = C.amber;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = C.amber;
      ctx.fillRect(tx - 3, ty - 12, 6, 20);
      ctx.beginPath();
      ctx.arc(tx, ty + 16, 3.5, 0, 6.2832);
      ctx.fill();
      text(ctx, "آزمایش را همیشه زیر نظر معلم انجام دهید", W / 2 - 20, 932, { size: 46, weight: 700, color: "#fff4d6" });
      ctx.restore();
    }
  }
  ctx.restore();
  void H;
}
