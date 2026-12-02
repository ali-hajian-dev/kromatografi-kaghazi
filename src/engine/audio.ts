/* eslint-disable @typescript-eslint/no-explicit-any */
// طراحی صوتی اختصاصی با Web Audio API (رندر آفلاین، قطعی و هم‌زمان با تصویر)
import { SC, TOTAL } from "./timeline";
import { mulberry } from "./util";

export const SR = 48000;
const midi = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

const CH = [
  { root: 45, notes: [57, 64, 67, 71, 72] }, // Am9
  { root: 41, notes: [53, 60, 64, 69] }, // Fmaj7
  { root: 48, notes: [55, 60, 64, 67, 71] }, // Cmaj7
  { root: 43, notes: [55, 59, 62, 64, 69] }, // G6
  { root: 45, notes: [57, 64, 67, 71, 72] }, // Am9
  { root: 41, notes: [53, 60, 64, 69, 72] }, // Fmaj7
  { root: 38, notes: [50, 57, 60, 64, 65] }, // Dm9
  { root: 43, notes: [55, 59, 62, 64, 69] }, // G6
  { root: 48, notes: [55, 59, 64, 67, 74] }, // Cmaj9
];
const PENT = [57, 60, 62, 64, 67];

export async function renderAudio(): Promise<AudioBuffer> {
  const OAC = (window as any).OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  const ctx = new OAC(2, Math.ceil((TOTAL + 1) * SR), SR) as OfflineAudioContext;
  build(ctx);
  const buf = await ctx.startRendering();
  let peak = 0;
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  }
  if (peak > 0) {
    const k = 0.92 / peak;
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] *= k;
    }
  }
  return buf;
}

function build(ctx: OfflineAudioContext) {
  const rnd = mulberry(2024);
  const master = ctx.createGain();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.knee.value = 18;
  comp.ratio.value = 3.5;
  comp.attack.value = 0.01;
  comp.release.value = 0.25;
  master.connect(comp);
  comp.connect(ctx.destination);
  master.gain.setValueAtTime(0, 0);
  master.gain.linearRampToValueAtTime(1, 1.2);
  master.gain.setValueAtTime(1, TOTAL - 2.6);
  master.gain.linearRampToValueAtTime(0, TOTAL - 0.1);

  // --- ریورب ---
  const irLen = Math.floor(SR * 3.6);
  const ir = ctx.createBuffer(2, irLen, SR);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let y = 0;
    for (let i = 0; i < irLen; i++) {
      const u = i / irLen;
      y += ((rnd() * 2 - 1) - y) * (0.7 - 0.62 * u);
      d[i] = y * Math.pow(1 - u, 2.6) * 1.6;
    }
  }
  const conv = ctx.createConvolver();
  conv.buffer = ir;
  const wet = ctx.createGain();
  wet.gain.value = 0.85;
  conv.connect(wet);
  wet.connect(master);
  const dry = ctx.createGain();
  dry.gain.value = 0.9;
  dry.connect(master);
  // --- دیلی ---
  const dlyIn = ctx.createGain();
  const dly = ctx.createDelay(2);
  dly.delayTime.value = 0.46875;
  const fb = ctx.createGain();
  fb.gain.value = 0.36;
  const dlp = ctx.createBiquadFilter();
  dlp.type = "lowpass";
  dlp.frequency.value = 2400;
  const dOut = ctx.createGain();
  dOut.gain.value = 0.55;
  dlyIn.connect(dly);
  dly.connect(dlp);
  dlp.connect(fb);
  fb.connect(dly);
  dlp.connect(dOut);
  dOut.connect(master);
  dOut.connect(conv);

  const bus = (n: AudioNode, rev = 0, dl = 0, pan = 0) => {
    let out: AudioNode = n;
    if (pan !== 0 && (ctx as any).createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      n.connect(p);
      out = p;
    }
    out.connect(dry);
    if (rev > 0) {
      const s = ctx.createGain();
      s.gain.value = rev;
      out.connect(s);
      s.connect(conv);
    }
    if (dl > 0) {
      const s = ctx.createGain();
      s.gain.value = dl;
      out.connect(s);
      s.connect(dlyIn);
    }
  };

  // --- نویز ---
  const nb = ctx.createBuffer(1, SR * 3, SR);
  {
    const d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
  }
  interface TO {
    f: number;
    t: number;
    d: number;
    type?: OscillatorType;
    g?: number;
    a?: number;
    rev?: number;
    dl?: number;
    f2?: number;
    det?: number;
    pan?: number;
    harm?: number;
  }
  const tone = (o: TO) => {
    const os = ctx.createOscillator();
    os.type = o.type ?? "sine";
    os.frequency.setValueAtTime(o.f, o.t);
    if (o.f2) os.frequency.exponentialRampToValueAtTime(o.f2, o.t + o.d);
    if (o.det) os.detune.value = o.det;
    const g = ctx.createGain();
    const a = o.a ?? 0.008;
    g.gain.setValueAtTime(0.0001, o.t);
    g.gain.linearRampToValueAtTime(o.g ?? 0.1, o.t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, o.t + o.d);
    os.connect(g);
    bus(g, o.rev ?? 0.3, o.dl ?? 0, o.pan ?? 0);
    os.start(o.t);
    os.stop(o.t + o.d + 0.05);
  };
  interface NO {
    t: number;
    d: number;
    type?: BiquadFilterType;
    f: number;
    f2?: number;
    q?: number;
    g?: number;
    a?: number;
    rev?: number;
    dl?: number;
    pan?: number;
  }
  const noise = (o: NO) => {
    const s = ctx.createBufferSource();
    s.buffer = nb;
    s.loop = true;
    const fl = ctx.createBiquadFilter();
    fl.type = o.type ?? "bandpass";
    fl.frequency.setValueAtTime(o.f, o.t);
    if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, o.t + o.d);
    fl.Q.value = o.q ?? 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, o.t);
    g.gain.linearRampToValueAtTime(o.g ?? 0.1, o.t + (o.a ?? 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, o.t + o.d);
    s.connect(fl);
    fl.connect(g);
    bus(g, o.rev ?? 0.2, o.dl ?? 0, o.pan ?? 0);
    s.start(o.t, rnd() * 1.5);
    s.stop(o.t + o.d + 0.05);
  };

  // --- جلوه‌های ترکیبی ---
  const bell = (t: number, m: number, g = 0.05, d = 2.2) => {
    const f = midi(m);
    tone({ f, t, d, g, rev: 0.85, dl: 0.35, a: 0.004 });
    tone({ f: f * 2.76, t, d: d * 0.5, g: g * 0.22, rev: 0.8, a: 0.003 });
    tone({ f: f * 5.4, t, d: d * 0.25, g: g * 0.08, rev: 0.8, a: 0.003 });
  };
  const tick = (t: number, f = 1800, g = 0.035) => tone({ f, t, d: 0.05, g, rev: 0.15, a: 0.002 });
  const whoosh = (t: number, d: number, f1: number, f2: number, g = 0.15, pan = 0) =>
    noise({ t, d, type: "bandpass", f: f1, f2, q: 1.1, g, a: d * 0.45, rev: 0.5, pan });
  const kick = (t: number, g = 0.3) => {
    tone({ f: 130, f2: 42, t, d: 0.34, g, rev: 0.05, a: 0.003 });
  };
  const impact = (t: number, g = 0.5) => {
    tone({ f: 72, f2: 30, t, d: 2.2, g, rev: 0.5, a: 0.006 });
    noise({ t, d: 1.9, type: "lowpass", f: 600, f2: 120, q: 0.7, g: g * 0.55, a: 0.005, rev: 0.7 });
    noise({ t, d: 1.2, type: "highpass", f: 3500, q: 0.5, g: g * 0.18, a: 0.005, rev: 0.8 });
  };
  const chime2 = (t: number, g = 0.05) => {
    tone({ f: 880, t, d: 0.5, g, rev: 0.6, a: 0.004 });
    tone({ f: 1318, t: t + 0.11, d: 0.7, g: g * 0.9, rev: 0.7, a: 0.004 });
  };

  // ===== موسیقی =====
  const padBus = ctx.createGain();
  padBus.gain.setValueAtTime(0.0001, 0);
  [
    [2, 0.55],
    [11, 0.75],
    [34, 0.85],
    [55, 0.97],
    [74, 0.8],
    [80, 0.95],
    [TOTAL, 0.7],
  ].forEach(([t, v]) => padBus.gain.linearRampToValueAtTime(v, t));
  bus(padBus, 0.6, 0);
  CH.forEach((ch, k) => {
    const t0 = k * 10;
    ch.notes.forEach((m, ni) => {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.Q.value = 0.6;
      lp.frequency.setValueAtTime(450, t0);
      lp.frequency.linearRampToValueAtTime(1500, t0 + 5);
      lp.frequency.linearRampToValueAtTime(550, t0 + 12.5);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.02, t0 + 3);
      g.gain.setValueAtTime(0.02, t0 + 10);
      g.gain.linearRampToValueAtTime(0, t0 + 13.5);
      lp.connect(g);
      g.connect(padBus);
      for (const det of [-7, 7]) {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = midi(m);
        o.detune.value = det + ni;
        o.connect(lp);
        o.start(t0);
        o.stop(t0 + 14);
      }
    });
    // باس
    const bf = midi(ch.root - 12);
    for (const [type, gg] of [
      ["sine", 0.2],
      ["triangle", 0.05],
    ] as [OscillatorType, number][]) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = type === "sine" ? bf : bf * 2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t0 + 0.05);
      g.gain.linearRampToValueAtTime(gg, t0 + 1.3);
      g.gain.setValueAtTime(gg, t0 + 9.3);
      g.gain.linearRampToValueAtTime(0, t0 + 11);
      o.connect(g);
      bus(g, 0.1);
      o.start(t0);
      o.stop(t0 + 11.1);
    }
  });

  // زنگوله‌های آغازین
  for (let t = 3; t < 11; t += 1.25) {
    const ch = CH[0];
    bell(t, ch.notes[Math.floor(rnd() * ch.notes.length)] + 24, 0.03, 2.6);
  }
  // آرپژ
  const step = 0.3125;
  const lvl = (t: number) => (t < 11 ? 0 : t < 21 ? 0.5 : t < 34 ? 0.6 : t < 55 ? 0.75 : t < 74 ? 1 : t < 81 ? 0.6 : 0.3);
  let pi = 3;
  for (let t = 11, idx = 0; t < 86; t += step, idx++) {
    const ch = CH[Math.min(8, Math.floor(t / 10))];
    const n = ch.notes.length;
    pi = (pi + [1, 1, -1, 2, -2, 1][Math.floor(rnd() * 6)] + n * 2) % (n * 2);
    if (t >= 81 && idx % 2) continue;
    const L = lvl(t);
    if (L <= 0) continue;
    const note = ch.notes[pi % n] + 12 * Math.floor(pi / n) + 12;
    const acc = idx % 4 === 0 ? 1 : 0.62;
    const f = midi(note);
    tone({ f, t, d: 0.95, g: 0.05 * L * acc, type: "triangle", rev: 0.5, dl: 0.5, a: 0.005, pan: Math.sin(idx) * 0.4 });
    tone({ f: f * 2, t, d: 0.5, g: 0.016 * L * acc, rev: 0.5, dl: 0.4, a: 0.004 });
  }
  // ضرب و هت
  const beat = 0.625;
  for (let t = 21, i = 0; t < 81; t += beat, i++) {
    if (t < 55) {
      if (i % 2 === 0) kick(t, 0.2);
      if (t >= 34) tone({ f: 9000, t, d: 0.03, g: 0.01, type: "square", rev: 0.05, a: 0.001 });
    } else if (t < 74) {
      kick(t, 0.3);
      kick(t + 0.19, 0.16);
      noise({ t: t + beat / 2, d: 0.05, type: "highpass", f: 7500, g: 0.025, a: 0.002, rev: 0.1 });
    } else if (i % 2 === 0) kick(t, 0.2);
  }

  // ===== پردهٔ ۱ =====
  whoosh(0.5, 1.9, 200, 2800, 0.09);
  bell(0.95, 76, 0.05);
  for (let i = 0; i < 4; i++) tick(0.9 + i * 0.28, 1500 + i * 120, 0.025);
  for (let i = 0; i < 5; i++) tick(2.3 + i * 0.2, 2000, 0.02);
  whoosh(3.9, 0.9, 1800, 300, 0.1);
  whoosh(4.2, 0.9, 300, 4200, 0.16);
  impact(5.0, 0.55);
  [72, 76, 79, 83, 88].forEach((m, i) => bell(5.0 + i * 0.09, m, 0.045, 2.8));
  [5.34, 5.68].forEach((t, i) => tick(t + i * 0.3, 1400, 0.03));
  bell(6.4, 79, 0.04);
  bell(6.7, 83, 0.04);
  bell(7.0, 88, 0.035, 3.2);

  // ===== انتقال‌ها =====
  [SC[1], SC[2], SC[3], SC[5]].forEach((b, i) => {
    whoosh(b - 0.2, 1.5, 300, 4200, 0.2, i % 2 ? 0.3 : -0.3);
    tone({ f: 100, f2: 40, t: b + 0.4, d: 0.6, g: 0.15, rev: 0.4, a: 0.01 });
    bell(b + 0.5, 91, 0.03, 2);
  });

  // ===== پردهٔ ۲ =====
  const s2 = SC[1];
  tone({ f: 1400, f2: 480, t: s2 + 2.4, d: 0.16, g: 0.16, rev: 0.5, a: 0.004 });
  whoosh(s2 + 2.5, 0.9, 2600, 250, 0.2);
  kick(s2 + 3.8, 0.45);
  kick(s2 + 4.0, 0.25);
  for (let i = 0; i < 4; i++) tick(s2 + 4.6 + i * 0.22, 1500, 0.03);
  for (let i = 0; i < 4; i++) tick(s2 + 5.2 + i * 0.28, 1700, 0.03);
  [0, 1].forEach((k) => {
    const f = k ? 98 : 73.4;
    tone({ f, t: s2 + 3.6, d: 6.6, g: 0.07, a: 2.4, rev: 0.5 });
    tone({ f: f * 1.5, t: s2 + 3.9 + k, d: 6, g: 0.025, a: 2.5, rev: 0.6, type: "triangle" });
  });
  [64, 67, 71, 74, 76, 79, 83].forEach((m, i) => bell(s2 + 6.8 + i * 0.28, m, 0.05, 2.8));
  [s2 + 6.9, s2 + 8.9].forEach((t) => tone({ f: 1760, f2: 1500, t, d: 1.1, g: 0.03, rev: 0.9, a: 0.01 }));
  for (let i = 0; i < 4; i++) tick(s2 + 7.1 + i * 0.2, 1900 + i * 100, 0.025);

  // ===== پردهٔ ۳ =====
  const s3 = SC[2];
  const pops = [
    () => noise({ t: s3 + 1.2, d: 0.15, type: "highpass", f: 4000, g: 0.05, rev: 0.3 }),
    () => bell(s3 + 2.0, 91, 0.05, 2),
    () => noise({ t: s3 + 2.8, d: 0.08, type: "bandpass", f: 1400, q: 3, g: 0.12, rev: 0.2 }),
    () => {
      tone({ f: 1600, t: s3 + 3.6, d: 0.04, g: 0.1, type: "square", rev: 0.2 });
      tone({ f: 1100, t: s3 + 3.64, d: 0.05, g: 0.08, type: "square", rev: 0.2 });
    },
    () => tone({ f: 520, f2: 900, t: s3 + 4.4, d: 0.18, g: 0.1, rev: 0.5, a: 0.01 }),
  ];
  pops.forEach((fn, i) => {
    fn();
    tone({ f: 520 + i * 90, f2: 880 + i * 90, t: s3 + 1.2 + i * 0.8, d: 0.09, g: 0.06, rev: 0.3 });
    bell(s3 + 1.3 + i * 0.8, 84 + i * 2, 0.025, 1.6);
  });
  whoosh(s3 + 6.9, 0.9, 2200, 300, 0.12);
  bell(s3 + 7.8, 79, 0.05, 2.5);
  bell(s3 + 7.95, 83, 0.04, 2.5);
  for (let j = 0; j < 3; j++) {
    const t = s3 + 8.4 + j * 0.8;
    noise({ t: t + 0.2, d: 0.9, type: "highpass", f: 5500, g: 0.035, a: 0.4, rev: 0.6 });
    chime2(t + 0.8, 0.045);
  }
  tone({ f: 784, t: s3 + 11.0, d: 0.25, g: 0.07, rev: 0.4, a: 0.005 });
  tone({ f: 622, t: s3 + 11.27, d: 0.4, g: 0.07, rev: 0.4, a: 0.005 });

  // ===== پردهٔ ۴ =====
  const s4 = SC[3];
  whoosh(s4 + 0.2, 0.8, 300, 2400, 0.1);
  kick(s4 + 0.95, 0.12);
  for (let u = 1.0; u < 3.2; u += 0.11) {
    noise({ t: s4 + u, d: 0.1, type: "bandpass", f: 2800 + rnd() * 2200, q: 1.4, g: 0.11 * (0.5 + rnd() * 0.5), a: 0.012, rev: 0.12, pan: Math.sin(u * 3) * 0.3 });
  }
  whoosh(s4 + 3.4, 0.9, 2000, 250, 0.1);
  [4.2, 8.2, 12.2].forEach((u) => chime2(s4 + u, 0.055));
  whoosh(s4 + 4.4, 0.9, 300, 2200, 0.1);
  tone({ f: 200, f2: 80, t: s4 + 5.3, d: 0.1, g: 0.16, rev: 0.2, a: 0.002 });
  noise({ t: s4 + 5.3, d: 0.06, type: "highpass", f: 3000, g: 0.1 });
  tone({ f: 2200, f2: 1500, t: s4 + 5.5, d: 0.4, g: 0.02, rev: 0.3, a: 0.02 });
  noise({ t: s4 + 5.5, d: 1.9, type: "lowpass", f: 700, q: 0.6, g: 0.06, a: 0.9, rev: 0.4 });
  whoosh(s4 + 7.3, 0.9, 1800, 300, 0.1);
  whoosh(s4 + 8.4, 1.0, 300, 2500, 0.12);
  noise({ t: s4 + 8.8, d: 1.6, type: "bandpass", f: 1500, f2: 2600, q: 0.7, g: 0.15, a: 0.3, rev: 0.4 });
  for (let u = 8.9; u < 10.4; u += 0.09) {
    const f = 400 + (u - 8.9) * 420 + rnd() * 300;
    tone({ f, f2: f * 1.5, t: s4 + u, d: 0.07, g: 0.03, rev: 0.3, a: 0.004, pan: rnd() - 0.5 });
  }
  whoosh(s4 + 10.5, 1.4, 2200, 350, 0.12);
  tone({ f: 650, f2: 160, t: s4 + 11.9, d: 0.32, g: 0.26, rev: 0.6, a: 0.004 });
  noise({ t: s4 + 11.9, d: 0.28, type: "bandpass", f: 900, q: 0.8, g: 0.09, rev: 0.4 });
  noise({ t: s4 + 12.3, d: 6.8, type: "highpass", f: 6000, g: 0.035, a: 3.2, rev: 0.6 });
  for (let i = 0; i < 14; i++) {
    const m = PENT[i % 5] + 12 * Math.floor(i / 5) + 12;
    bell(s4 + 12.5 + i * 0.46, m, 0.032 + i * 0.002, 2.4);
  }
  for (let i = 0; i < 4; i++) tick(s4 + 17.0 + i * 0.4, 2400, 0.03);
  noise({ t: s4 + 17.8, d: 2.1, type: "bandpass", f: 250, f2: 7000, q: 1.2, g: 0.3, a: 2.0, rev: 0.5 });
  tone({ f: 120, f2: 1500, t: s4 + 17.8, d: 2.1, g: 0.1, type: "triangle", a: 2.0, rev: 0.5 });

  // ===== پردهٔ ۵ =====
  const s5 = SC[4];
  impact(s5, 0.6);
  whoosh(s5, 2.4, 5000, 300, 0.2);
  for (let k = 0; k < 30; k++) tick(s5 + 3.2 * Math.pow(k / 30, 0.7), 1500 + k * 45, 0.03);
  [1.9, 5.7, 9.9, 13.7].forEach((u) => {
    bell(s5 + u, 83, 0.05, 2.4);
    bell(s5 + u + 0.12, 88, 0.04, 2.4);
  });
  tone({ f: 220, t: s5 + 5.5, d: 4, g: 0.05, a: 1.5, rev: 0.6 });
  noise({ t: s5 + 9.0, d: 4.8, type: "bandpass", f: 700, f2: 1600, q: 0.6, g: 0.07, a: 2.0, rev: 0.5 });
  for (let i = 0, t = s5 + 10.5; t < s5 + 18.3; t += 0.15625, i++) {
    const m = PENT[(i * 3) % 5] + 12 * (Math.floor(i / 5) % 3) + 24;
    tone({ f: midi(m), t, d: 0.35, g: 0.026 + 0.01 * Math.min(1, i / 40), type: "triangle", rev: 0.4, dl: 0.3, a: 0.003, pan: Math.sin(i * 0.7) * 0.5 });
  }
  for (let i = 0; i < 4; i++) tick(s5 + 15.6 + i * 0.35, 2200, 0.03);
  [57, 64, 67, 71, 76, 83].forEach((m, i) => bell(s5 + 18.4 + i * 0.05, m, 0.05, 3.5));
  noise({ t: s5 + 18.4, d: 2.2, type: "highpass", f: 4000, f2: 9000, q: 0.5, g: 0.06, a: 0.05, rev: 0.8 });
  tone({ f: 70, f2: 35, t: s5 + 18.4, d: 1.6, g: 0.3, rev: 0.4, a: 0.01 });

  // ===== پردهٔ ۶ =====
  const s6 = SC[5];
  [0, 1, 2].forEach((j) => {
    const t = s6 + 1.0 + j * 1.5;
    whoosh(t - 0.1, 0.7, 1500, 3000, 0.08);
    bell(t + 0.2, [79, 84, 88][j], 0.05, 2.4);
    bell(t + 0.35, [83, 88, 91][j], 0.035, 2.4);
  });
  whoosh(s6 + 7.2, 1.7, 400, 6000, 0.2);
  [72, 76, 79, 83, 86, 91].forEach((m, i) => bell(s6 + 8.6 + i * 0.13, m, 0.045, 3.6));
  [s6 + 10.2, s6 + 10.9, s6 + 11.6].forEach((t, i) => bell(t, 84 + i * 3, 0.035, 3));
  bell(s6 + 13.4, 96, 0.03, 3.4);
  tone({ f: 130.8, t: s6 + 8.0, d: 6.6, g: 0.05, a: 1.8, rev: 0.6 });
}
