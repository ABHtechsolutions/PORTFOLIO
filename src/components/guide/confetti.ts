import type { Box } from "@/lib/free-space";

/** A short burst around the guide. Pieces are not drawn where they would pass over text, buttons or fields. */
export function confetti(x: number, y: number, colors: string[], solids: () => Box[], count = 110) {
  const c = document.createElement("canvas"), d = Math.min(2, devicePixelRatio), W = innerWidth, H = innerHeight, g = c.getContext("2d"); if (!g) return;
  Object.assign(c.style, { position: "fixed", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: "44" }); c.width = W * d; c.height = H * d; c.dataset.confetti = ""; c.setAttribute("aria-hidden", "true"); document.body.appendChild(c); g.scale(d, d);
  const bits = Array.from({ length: count }, (_, i) => { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.1, v = 260 + Math.random() * 420; return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, s: 5 + Math.random() * 6, c: colors[i % colors.length], w: 4 + Math.random() * 7 }; });
  let last = performance.now(), age = 0, blocked = solids(), check = 0;
  const step = (now: number) => {
    const dt = Math.min(0.04, (now - last) / 1000); last = now; age += dt; check += dt; if (check > 0.12) { blocked = solids(); check = 0; }
    g.clearRect(0, 0, W, H); g.globalAlpha = Math.min(1, Math.max(0, (2.4 - age) / 0.6));
    for (const b of bits) {
      b.vy += 620 * dt; b.vx *= 1 - 1.1 * dt; b.vy *= 1 - 0.7 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.w * dt;
      if (blocked.some((s) => b.x > s.l - 7 && b.x < s.r + 7 && b.y > s.t - 7 && b.y < s.b + 7)) continue;
      g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; g.beginPath(); g.roundRect(-b.s / 2, (-b.s / 2) * Math.abs(Math.cos(b.r * 1.7)), b.s, Math.max(1.5, b.s * Math.abs(Math.cos(b.r * 1.7))), 1.5); g.fill(); g.restore();
    }
    if (age < 2.4) requestAnimationFrame(step); else c.remove();
  };
  requestAnimationFrame(step);
}
