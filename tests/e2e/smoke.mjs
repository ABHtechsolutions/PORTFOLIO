// Click-through smoke test against the running app + LOCAL db. Usage: BASE=http://localhost:3000 node tests/e2e/smoke.mjs
const BASE = process.env.BASE ?? "http://localhost:3000";
import { chromium } from "@playwright/test";
import pg from "pg";
const db = new pg.Client({ host: "127.0.0.1", port: 54322, user: "postgres", password: "postgres", database: "sectionvault" });
await db.connect();
const fav = async (t) => (await db.query("select is_favourite f from library_items where title=$1", [t])).rows[0].f;

const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
const p = await ctx.newPage();
await p.goto(BASE + "/", { waitUntil: "networkidle" });

const card = p.locator("#featured article", { hasText: "Soft noise background" });
await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(1200);
const before = await fav("Soft noise background");
await card.getByRole("button", { name: /favourites/ }).click();
await p.waitForTimeout(1500);
console.log("favourite toggled in DB:", before, "->", await fav("Soft noise background"));
await card.getByRole("button", { name: /favourites/ }).click(); await p.waitForTimeout(1200); // restore
console.log("restored:", await fav("Soft noise background"));

const hero = p.locator("#featured article", { hasText: "Editorial split hero" });
await hero.getByRole("button", { name: /Copy prompt/ }).click();
await p.waitForTimeout(800);
console.log("button label:", (await hero.getByRole("button", { name: /Copied|Copy prompt/ }).first().innerText()).trim());
console.log("clipboard:", JSON.stringify((await p.evaluate(() => navigator.clipboard.readText())).slice(0, 60)));
await p.waitForTimeout(2000);
await card.getByRole("button", { name: /Copy prompt/ }).click(); await p.waitForTimeout(800);
console.log("no-prompt item label:", (await card.locator("button").nth(0).innerText()).trim());

// drag the Recently added row
const row = p.locator("#recent [role=region]"); await row.scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
const box = await row.boundingBox(); const s0 = await row.evaluate((e) => e.scrollLeft);
await p.mouse.move(box.x + 600, box.y + 100); await p.mouse.down(); await p.mouse.move(box.x + 200, box.y + 100, { steps: 10 }); await p.mouse.up();
console.log("drag scrolled row by px:", Math.round((await row.evaluate((e) => e.scrollLeft)) - s0), "| url unchanged:", p.url().endsWith("/"));

// preview link opens real item page
await p.goto(BASE + "/", { waitUntil: "networkidle" });
await p.locator("#featured article", { hasText: "Editorial split hero" }).getByRole("link", { name: "Preview" }).first().click();
await p.waitForURL(/\/library\//); console.log("preview ->", new URL(p.url()).pathname.startsWith("/library/"), "| h1:", await p.locator("h1").innerText());
await p.getByRole("link", { name: "Prompt", exact: true }).click(); await p.waitForURL(/tab=prompt/);
console.log("prompt tab shows text:", (await p.locator("pre").first().innerText()).slice(0, 40));
await p.screenshot({ path: ".local/shots/item.png" });

const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const mp = await m.newPage(); await mp.goto(BASE + "/", { waitUntil: "networkidle" }); await mp.waitForTimeout(1800);
console.log("mobile horizontal overflow:", await mp.evaluate(() => document.documentElement.scrollWidth > innerWidth));
await mp.getByRole("button", { name: "Menu" }).click(); await mp.waitForTimeout(300);
await mp.screenshot({ path: ".local/shots/mobile-menu.png" });
await b.close(); await db.end();
