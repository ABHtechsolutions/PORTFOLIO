// Photographs the 3D people for phones, reduced motion and devices without 3D:
//   public/characters/hero/<id>.webp        the character in the hero
//   public/characters/foot/five-<id>.webp   the group in the footer, with this character pointing at the button
// Run it while the site runs: node scripts/stills.mjs http://localhost:3001 [hero|five] [id …]
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const [base = "http://localhost:3001", only = "", ...some] = process.argv.slice(2);
const IDS = "shop-owner restaurant college startup doctor teacher trainer salon fashion real-estate travel photographer events manufacturer developer ui-designer it-company data other".split(" ");
const ids = some.length ? some : IDS;
mkdirSync("public/characters/hero", { recursive: true }); mkdirSync("public/characters/foot", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--use-gl=angle", "--ignore-gpu-blocklist"] });

async function shoot(kind, id) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.addInitScript((id) => { localStorage.setItem("abh-audience", id); localStorage.setItem("abh-story-seen", "1"); sessionStorage.setItem("abh-hero-seen", "1"); const mark = () => document.documentElement && (document.documentElement.dataset.shoot = ""); mark(); new MutationObserver(mark).observe(document, { childList: true }); }, id);
  await page.goto(`${base}${kind === "hero" ? `/for/${id}` : "/contact"}`);
  const box = kind === "hero" ? ".hero-man" : ".foot-art";
  if (kind === "hero") await page.addStyleTag({ content: ".hero-man{width:1060px!important;height:900px!important;margin:0!important;right:0!important}" });
  await page.locator(box).scrollIntoViewIfNeeded(); await page.waitForSelector(kind === "hero" ? ".hero-man [data-drawn=true]" : ".foot-art[data-drawn=true]", { timeout: 40000 });
  await page.waitForTimeout(1200); // reflections and textures
  const url = await page.evaluate((box) => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(document.querySelector(`${box} canvas`).toDataURL("image/png"))))), box);
  const file = kind === "hero" ? `hero/${id}` : `foot/${kind}-${id}`;
  await sharp(Buffer.from(url.split(",")[1], "base64")).webp({ quality: 82, alphaQuality: 90 }).toFile(`public/characters/${file}.webp`); await page.close();
}
const jobs = ["hero", "five"].filter((k) => !only || k === only).flatMap((k) => ids.map((id) => [k, id]));
await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift());) await shoot(...j).catch((e) => { console.error(j.join(" "), e.message.split("\n")[0]); process.exitCode = 1; }); }));
await browser.close();
