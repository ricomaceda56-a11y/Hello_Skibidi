// Canvas fireworks: rockets, additive glow, gravity, friction, fading trails.
const COLORS = [[120,190,255],[200,225,255],[255,255,255],[190,200,215],[232,200,114],[90,150,235]];
let cv, ctx, W, H, rockets = [], sparks = [], raf = 0, last = 0, nextLaunch = 0, running = false, mobile = false;
const rnd = (a, b) => a + Math.random() * (b - a);
function resize() {
  const d = Math.min(window.devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.fillStyle = "#050a1e"; ctx.fillRect(0, 0, W, H);
}
function launch(x) {
  rockets.push({ x: x ?? rnd(W * .15, W * .85), y: H, vx: rnd(-.6, .6), vy: -rnd(H * .011, H * .016), ty: rnd(H * .12, H * .5), c: COLORS[(Math.random() * COLORS.length) | 0] });
}
function burst(x, y, c) {
  const n = mobile ? 70 : 130, ring = Math.random() < .35, pal = Math.random() < .3 ? COLORS[(Math.random() * COLORS.length) | 0] : c;
  const sp = rnd(2.2, 4.4);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, s = ring ? sp : sp * Math.random();
    sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, decay: rnd(.008, .016), c: Math.random() < .2 ? [255,255,255] : pal, size: rnd(1, 2.2) });
  }
}
function frame(t) {
  if (!running) return;
  const dt = Math.min((t - last) / 16.67, 2.5); last = t;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "rgba(5,10,30,0.22)"; ctx.fillRect(0, 0, W, H);   // fading trails
  ctx.globalCompositeOperation = "lighter";
  if (t > nextLaunch) { launch(); if (Math.random() < .4) launch(); nextLaunch = t + rnd(350, 900); }
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i]; r.x += r.vx * dt; r.y += r.vy * dt; r.vy += .06 * dt;
    ctx.fillStyle = `rgba(${r.c},0.9)`.replace("rgba(", "rgba(").replace(/\((\d+),(\d+),(\d+)/, "($1,$2,$3");
    ctx.beginPath(); ctx.arc(r.x, r.y, 1.8, 0, 7); ctx.fill();
    if (Math.random() < .6) sparks.push({ x: r.x, y: r.y, vx: rnd(-.3, .3), vy: rnd(.2, .8), life: .6, decay: .04, c: [255,230,170], size: 1 });
    if (r.vy >= -1.2 || r.y <= r.ty) { burst(r.x, r.y, r.c); rockets.splice(i, 1); }
  }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i]; s.vx *= Math.pow(.985, dt); s.vy = s.vy * Math.pow(.985, dt) + .035 * dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= s.decay * dt;
    if (s.life <= 0) { sparks.splice(i, 1); continue; }
    const a = s.life * s.life, [r, g, b] = s.c;
    ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.size * (.5 + s.life), 0, 7); ctx.fill();
    ctx.fillStyle = `rgba(${r},${g},${b},${a * .12})`;           // soft glow
    ctx.beginPath(); ctx.arc(s.x, s.y, s.size * 4 * s.life, 0, 7); ctx.fill();
  }
  if (sparks.length > 2500) sparks.splice(0, sparks.length - 2500);
  raf = requestAnimationFrame(frame);
}
export function startFireworks(canvas) {
  cv = canvas; ctx = cv.getContext("2d"); mobile = innerWidth < 700;
  resize(); addEventListener("resize", resize);
  cv.classList.add("on"); running = true; last = performance.now(); nextLaunch = 0; rockets = []; sparks = [];
  for (let i = 0; i < 3; i++) setTimeout(() => launch(), i * 250);
  raf = requestAnimationFrame(frame);
}
export function stopFireworks() { running = false; cancelAnimationFrame(raf); cv && cv.classList.remove("on"); }
