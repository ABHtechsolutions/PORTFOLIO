// Photographs the 3D characters for the menu: public/characters/rope/<id>.webp, all frames of src/components/rope/frames.ts side by side.
// Run it while the site runs: node scripts/rope.mjs http://localhost:3001 [id …]
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const [base = "http://localhost:3001", ...some] = process.argv.slice(2), COUNT = 18, W = 136, H = 240;
const ids = some.length ? some : "shop-owner restaurant college startup doctor teacher trainer salon fashion real-estate travel photographer events manufacturer developer ui-designer it-company data other".split(" ");
mkdirSync("public/characters/rope", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--use-gl=angle", "--ignore-gpu-blocklist"] });
async function shoot(id) {
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  await page.addInitScript((id) => { localStorage.setItem("abh-audience", id); const mark = () => document.documentElement && (document.documentElement.dataset.shoot = ""); mark(); new MutationObserver(mark).observe(document, { childList: true }); }, id);
  await page.goto(`${base}/characters?rope=${id}`); await page.waitForSelector(".rope-studio[data-ready=true]", { timeout: 40000 }); await page.waitForTimeout(900);
  const cells = [];
  for (let n = 0; n < COUNT; n++) {
    const url = await page.evaluate((n) => new Promise((done) => { document.documentElement.dataset.frame = String(n); let k = 0; const f = () => (++k > 5 ? done(document.querySelector(".rope-studio canvas").toDataURL("image/png")) : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
    cells.push({ input: await sharp(Buffer.from(url.split(",")[1], "base64")).resize(W, H, { fit: "fill" }).png().toBuffer(), left: n * W, top: 0 });
  }
  await sharp({ create: { width: W * COUNT, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(cells).webp({ quality: 80, alphaQuality: 90 }).toFile(`public/characters/rope/${id}.webp`); await page.close();
}
await Promise.all([0, 1, 2].map(async () => { for (let id; (id = ids.shift());) await shoot(id).catch((e) => { console.error(id, e.message.split("\n")[0]); process.exitCode = 1; }); }));
await browser.close();
