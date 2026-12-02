/* eslint-disable @typescript-eslint/no-explicit-any */
import "@fontsource/vazirmatn/arabic-400.css";
import "@fontsource/vazirmatn/arabic-700.css";
import "@fontsource/vazirmatn/arabic-900.css";
import "@fontsource/vazirmatn/latin-400.css";
import "@fontsource/vazirmatn/latin-700.css";
import "@fontsource/vazirmatn/latin-900.css";
import bgUrl from "../assets/bg-lab.jpg";
import paperUrl from "../assets/paper.jpg";
import fibersUrl from "../assets/fibers.jpg";
import inkUrl from "../assets/ink.jpg";
import { A } from "./assets";

function img(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}

export async function loadAssets() {
  const sample = "هفته آزمایشگاه کروماتوگرافی ۰۱۲۳۴۵۶۷۸۹ — × ،؟";
  await Promise.all([400, 700, 800, 900].map((w) => document.fonts.load(`${w} 48px Vazirmatn`, sample)));
  await document.fonts.ready;
  const [bg, paper, fibers, ink] = await Promise.all([img(bgUrl), img(paperUrl), img(fibersUrl), img(inkUrl)]);
  A.bg = bg;
  A.paper = paper;
  A.fibers = fibers;
  A.ink = ink;
}
