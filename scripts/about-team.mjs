// Cuts the three people out of public/about-team.png: node scripts/about-team.mjs
// Only the plain background and the soft shade on its floor are removed. The people themselves are not changed.
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
const [photo = "public/about-team.png", dir = "public/team", data = "src/data/team.ts"] = process.argv.slice(2);
const { data: px, info: { width: W, height: H } } = await sharp(photo).removeAlpha().raw().toBuffer({ resolveWithObject: true }), N = W * H;
const FLOOR = H * 0.925; // below the trouser legs: only shoes and their shade
// the background is not one flat colour, so a smooth surface is fitted through it, twice: first roughly, then without the people
const terms = (i) => { const x = (i % W) / W - 0.5, y = ((i / W) | 0) / H - 0.5; return [1, x, y, x * x, x * y, y * y, x * x * x, x * x * y, x * y * y, y * y * y]; };
function solve(a, b) { const n = b.length; for (let i = 0; i < n; i++) { let p = i; for (let r = i; r < n; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r; [a[i], a[p]] = [a[p], a[i]]; [b[i], b[p]] = [b[p], b[i]]; for (let r = 0; r < n; r++) if (r !== i) { const f = a[r][i] / a[i][i]; for (let c = i; c < n; c++) a[r][c] -= f * a[i][c]; b[r] -= f * b[i]; } } return b.map((v, i) => v / a[i][i]); }
let fit = null; const back = (i) => { const t = terms(i); return fit.map((k) => k.reduce((s, v, j) => s + v * t[j], 0)); };
for (let round = 0; round < 3; round++) {
  const A = Array.from({ length: 10 }, () => Array(10).fill(0)), B = [0, 1, 2].map(() => Array(10).fill(0));
  for (let i = 0; i < N; i += 7) {
    const c = [px[i * 3], px[i * 3 + 1], px[i * 3 + 2]], y = (i / W) | 0;
    if (y > FLOOR || c[1] - Math.max(c[0], c[2]) < 5 || c[1] < 150) continue;
    if (round) { const b = back(i); if (Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) > 14) continue; }
    const t = terms(i); for (let r = 0; r < 10; r++) { for (let k = 0; k < 10; k++) A[r][k] += t[r] * t[k]; for (let k = 0; k < 3; k++) B[k][r] += t[r] * c[k]; }
  }
  fit = B.map((b) => solve(A.map((r) => [...r]), b));
}
const bg = new Float32Array(N * 3), far = new Float32Array(N);
for (let i = 0; i < N; i++) {
  let b = back(i); const c = [px[i * 3], px[i * 3 + 1], px[i * 3 + 2]];
  if (i / W > FLOOR) { const k = (c[0] * b[0] + c[1] * b[1] + c[2] * b[2]) / (b[0] ** 2 + b[1] ** 2 + b[2] ** 2), q = Math.min(1.06, Math.max(0.3, k)); if (Math.hypot(c[0] - q * b[0], c[1] - q * b[1], c[2] - q * b[2]) < 11) b = b.map((v) => v * q); } // the shade on the floor is the same green, only darker
  if (i / W > H * 0.94 && c[0] + c[1] + c[2] < 370) b = c; // the black line of shade right under the pale soles
  bg.set(b, i * 3); far[i] = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
}
const around = (i, f) => { const x = i % W; if (x) f(i - 1); if (x < W - 1) f(i + 1); if (i >= W) f(i - W); if (i < N - W) f(i + W); };
// what is joined to the edge of the picture is background, and so are closed gaps of its colour, such as between an arm and the body
const NEAR = 13, out = new Uint8Array(N), seen = new Uint8Array(N);
for (let s = 0; s < N; s++) {
  if (seen[s] || far[s] >= NEAR) continue; const a = [s]; seen[s] = 1; let rim = false, sum = 0;
  for (let k = 0; k < a.length; k++) { const i = a[k], x = i % W; sum += far[i]; if (!x || x === W - 1 || i < W || i >= N - W) rim = true; around(i, (j) => { if (!seen[j] && far[j] < NEAR) { seen[j] = 1; a.push(j); } }); }
  if (rim || (a.length > 60 && sum / a.length < 6)) for (const i of a) out[i] = 1;
}
// how many pixels away from the background, up to 9: the inside of a person starts at 4
const deep = new Uint8Array(N).fill(9); let ring = []; for (let i = 0; i < N; i++) if (out[i]) { deep[i] = 0; ring.push(i); }
for (let d = 1; d < 9; d++) { const next = []; for (const i of ring) around(i, (j) => { if (deep[j] > d) { deep[j] = d; next.push(j); } }); ring = next; }
const rgba = Buffer.alloc(N * 4), HAIR = [34, 28, 27];
// between fine hairs the photo shows its background darkened by the hair in front: how dark says how much hair there is
const veil = (i) => { if (i / W > H * 0.5) return -1; const c = [px[i * 3], px[i * 3 + 1], px[i * 3 + 2]], b = [bg[i * 3], bg[i * 3 + 1], bg[i * 3 + 2]]; if (c[1] - Math.max(c[0], c[2]) < 1.5) return -1; const v = b.map((q, k) => q - HAIR[k]), t = v.reduce((s, q, k) => s + q * (c[k] - HAIR[k]), 0) / v.reduce((s, q) => s + q * q, 0); return t < 0.12 || t > 1.1 || Math.hypot(...c.map((q, k) => q - HAIR[k] - v[k] * t)) > 12 ? -1 : 1 - Math.min(1, t); };
for (let i = 0; i < N; i++) {
  const c = [px[i * 3], px[i * 3 + 1], px[i * 3 + 2]], b = [bg[i * 3], bg[i * 3 + 1], bg[i * 3 + 2]]; let a = 1, col = c;
  const hair = veil(i);
  if (!deep[i] && far[i] < 5) a = 0;
  else if (hair >= 0) { a = hair < 0.06 ? 0 : hair; col = HAIR; }
  else if (deep[i] < 4) { // an edge: how much of the person's own colour, taken from just inside, is mixed into the background here
    const x = i % W, y = (i / W) | 0; let n = 0, f = [0, 0, 0];
    for (let r = 2; r <= 8 && n < 3; r += 2) { n = 0; f = [0, 0, 0]; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (deep[j] >= 4) { n++; for (let k = 0; k < 3; k++) f[k] += px[j * 3 + k]; } } }
    f = n ? f.map((v) => v / n) : HAIR; const v = f.map((q, k) => q - b[k]), len = v[0] ** 2 + v[1] ** 2 + v[2] ** 2;
    a = Math.min(1, Math.max(0, ((c[0] - b[0]) * v[0] + (c[1] - b[1]) * v[1] + (c[2] - b[2]) * v[2]) / len)); if (a > 0.96) a = 1; if (a < 0.03) a = 0;
    if (a && a < 1) col = c.map((q, k) => { const own = (q - b[k] * (1 - a)) / a, t = Math.min(1, a * 1.2); return Math.min(255, Math.max(0, own * t + f[k] * (1 - t))); });
  }
  for (let k = 0; k < 3; k++) rgba[i * 4 + k] = Math.round(col[k]); rgba[i * 4 + 3] = Math.round(a * 255);
}
// the three largest shapes are the people; loose hairs go to the nearest one, and specks nobody owns are dropped
const label = new Int32Array(N).fill(-1), blobs = [];
for (let s = 0; s < N; s++) if (label[s] < 0 && rgba[s * 4 + 3] > 20) { const id = blobs.length, a = [s]; label[s] = id; let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let k = 0; k < a.length; k++) { const i = a[k], x = i % W, y = (i / W) | 0; if (rgba[i * 4 + 3] > 90) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } around(i, (j) => { if (label[j] < 0 && rgba[j * 4 + 3] > 20) { label[j] = id; a.push(j); } }); } blobs.push({ id, n: a.length, x0, x1, y0, y1 }); }
const people = [...blobs].sort((a, b) => b.n - a.n).slice(0, 3).sort((a, b) => a.x0 - b.x0);
if (people.length < 3 || people.some((p) => p.n < people[1].n * 0.3)) throw new Error("The three people touch each other in the photo, so they cannot be separated cleanly.");
const PAD = 5, owner = blobs.map((b) => { const k = people.indexOf(b); if (k >= 0) return k; if (b.n < 12) return -1; const x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2; return people.findIndex((p) => x > p.x0 - 12 && x < p.x1 + 12 && y > p.y0 - 12 && y < p.y1); });
const tallest = Math.max(...people.map((p) => p.y1 - p.y0)), ground = Math.max(...people.map((p) => p.y1)), list = []; mkdirSync(dir, { recursive: true });
for (const [k, p] of people.entries()) {
  const x0 = Math.max(0, p.x0 - PAD), x1 = Math.min(W - 1, p.x1 + PAD), y0 = Math.max(0, p.y0 - PAD), y1 = p.y1, w = x1 - x0 + 1, h = y1 - y0 + 1, img = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y + y0) * W + x + x0; if (label[i] < 0 || owner[label[i]] !== k) continue; rgba.copy(img, (y * w + x) * 4, i * 4, i * 4 + 4); }
  const name = `${["left", "middle", "right"][k]}.webp`, file = await sharp(img, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 86, alphaQuality: 95, effort: 6 }).toFile(`${dir}/${name}`);
  list.push({ src: `/${dir.replace(/^public\//, "")}/${name}`, w, h, x: x0, y: y0 }); console.log(name, `${w} x ${h}`, `${Math.round(file.size / 1024)} KB`);
}
// where each of them stands in the photo, so together they are exactly the photo again
const left = Math.min(...list.map((p) => p.x)), right = Math.max(...list.map((p) => p.x + p.w)), top = Math.min(...list.map((p) => p.y));
writeFileSync(data, `/** The three people of public/about-team.png, left to right, with their places in that photo. Written by scripts/about-team.mjs. */\nexport const TEAM = ${JSON.stringify({ w: right - left, h: ground - top + 1, people: list.map((p) => ({ ...p, x: p.x - left, y: p.y - top })) }, null, 2)};\n`);
console.log("tallest", tallest);
