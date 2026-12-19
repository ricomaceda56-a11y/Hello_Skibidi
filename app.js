import { db } from "./firebase-config.js";
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { startFireworks, stopFireworks } from "./fireworks.js";
import { LETTER } from "./letter.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const SUBMISSION_ID = "skibidi";   // fixed ID => Firestore rules allow only ONE create (no duplicates)

/* ---------- screens ---------- */
function show(id) {
  $$(".screen").forEach(s => s.classList.toggle("active", s.id === id));
  if (id === "done") celebrate(); else stopFireworks();
}
document.addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b) show(b.dataset.go); });

/* ---------- snow ---------- */
(function snow() {
  const c = $("#snow"), x = c.getContext("2d"); let W, H, f = [];
  const size = () => { W = c.width = innerWidth; H = c.height = innerHeight; };
  size(); addEventListener("resize", size);
  const n = innerWidth < 700 ? 60 : 120;
  for (let i = 0; i < n; i++) f.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.2 + .6, s: Math.random() * .8 + .3, d: Math.random() * 6 });
  (function loop() {
    x.clearRect(0, 0, W, H); x.fillStyle = "rgba(255,255,255,.8)";
    f.forEach(p => { p.y += p.s; p.d += .01; p.x += Math.sin(p.d) * .4; if (p.y > H) { p.y = -5; p.x = Math.random() * W; }
      x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); });
    requestAnimationFrame(loop);
  })();
})();

/* ---------- gift box ---------- */
const box = $("#giftbox");
function openBox() { if (box.classList.contains("open")) return; box.classList.add("open"); $("#giftHint").classList.add("hidden"); setTimeout(() => $("#giftMsg").classList.remove("hidden"), 900); }
box.addEventListener("click", openBox);
box.addEventListener("keydown", e => (e.key === "Enter" || e.key === " ") && openBox());

/* ---------- wishlist ---------- */
// To use real photos, set img: "img/bracelet.jpg" (the emoji is the fallback).
const GIFTS = [
  { name: "Bracelet", e: "📿" }, { name: "Flowers / Bouquet", e: "💐" }, { name: "Necklace", e: "💎" },
  { name: "Teddy Bear", e: "🧸" }, { name: "Chocolates", e: "🍫" }, { name: "Perfume", e: "🌸" },
  { name: "Stuffed Toy", e: "🐰" }, { name: "Personalized Gift", e: "🎁" }, { name: "Surprise Me!", e: "✨" }
];
const selected = new Set();
$("#gifts").innerHTML = GIFTS.map(g => `<button type="button" class="card" data-name="${g.name}" aria-pressed="false">
  <div class="pic" ${g.img ? `style="background-image:url(${g.img})"` : ""}>${g.img ? "" : g.e}</div><span>${g.name}</span></button>`).join("");
$("#gifts").addEventListener("click", e => {
  const c = e.target.closest(".card"); if (!c) return;
  const n = c.dataset.name; selected.has(n) ? selected.delete(n) : selected.add(n);
  c.classList.toggle("sel", selected.has(n)); c.setAttribute("aria-pressed", selected.has(n)); $("#giftErr").textContent = "";
});
$("#toDelivery").addEventListener("click", () => {
  if (!selected.size && !$("#otherText").value.trim()) { $("#giftErr").textContent = "Please choose at least one gift, or tell us your own idea."; return; }
  show("delivery");
});

/* ---------- delivery form ---------- */
const form = $("#form");
const RULES = {
  fullName: v => v.length >= 2 || "Please enter your full name.",
  address: v => v.length >= 5 || "Please enter your complete delivery address.",
  city: v => v.length >= 2 || "Please enter your city or municipality.",
  province: v => v.length >= 2 || "Please enter your province.",
  phone: v => !v || /^[0-9+\-\s()]{7,15}$/.test(v) || "Enter a valid contact number (7–15 digits).",
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || "Enter a valid email address."
};
function validate() {
  let ok = true;
  for (const [k, rule] of Object.entries(RULES)) {
    const el = form.elements[k], r = rule(el.value.trim());
    el.parentElement.querySelector(".err").textContent = r === true ? "" : r; if (r !== true) ok = false;
  }
  return ok;
}
$$("input", form).forEach(i => i.addEventListener("input", () => i.parentElement.querySelector(".err") && (i.parentElement.querySelector(".err").textContent = "")));

form.addEventListener("submit", async e => {
  e.preventDefault();
  if (!validate()) { $("#formErr").textContent = "Please fix the highlighted fields."; return; }
  if (localStorage.getItem("skibidi_submitted")) { show("done"); return; }
  const btn = $("#submitBtn"); btn.disabled = true; btn.textContent = "Sending…"; $("#formErr").textContent = "";
  const f = k => form.elements[k].value.trim();
  const payload = {
    gifts: [...selected], otherGift: $("#otherText").value.trim(),
    delivery: { fullName: f("fullName"), address: f("address"), city: f("city"), province: f("province"), phone: f("phone"), email: f("email"), notes: f("notes") },
    status: "pending", createdAt: serverTimestamp()
  };
  try {
    await setDoc(doc(db, "submissions", SUBMISSION_ID), payload);
    localStorage.setItem("skibidi_submitted", "1"); show("done");
  } catch (err) {
    if (err.code === "permission-denied") { localStorage.setItem("skibidi_submitted", "1"); show("done"); }  // already submitted earlier
    else { $("#formErr").textContent = "Something went wrong while sending. Please check your connection and try again."; console.error(err); }
  } finally { btn.disabled = false; btn.textContent = "Send My Wishes"; }
});

/* ---------- fireworks sequence ---------- */
function celebrate() {
  ["#d1", "#d2", "#d3"].forEach(s => $(s).classList.remove("in"));
  startFireworks($("#fw"));
  [600, 3000, 5200].forEach((t, i) => setTimeout(() => $(["#d1", "#d2", "#d3"][i]).classList.add("in"), t));
}

/* ---------- letter ---------- */
$("#letterText").textContent = LETTER;
const env = $("#env");
function openEnv() { if (env.classList.toggle("open")) $("#envHint").classList.add("hidden"); }
env.addEventListener("click", openEnv);
env.addEventListener("keydown", e => (e.key === "Enter" || e.key === " ") && openEnv());
