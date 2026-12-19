import { db, auth } from "./firebase-config.js";
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, query, orderBy, onSnapshot, doc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let unsub = null, first = true;

$("#login").addEventListener("submit", async e => {
  e.preventDefault(); $("#lerr").textContent = "";
  try { await signInWithEmailAndPassword(auth, $("#em").value, $("#pw").value); }
  catch { $("#lerr").textContent = "Sign-in failed. Check your email and password."; }
});
$("#out").addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, user => {
  $("#login").classList.toggle("hidden", !!user); $("#dash").classList.toggle("hidden", !user);
  unsub && unsub(); if (!user) return;
  if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
  first = true;
  unsub = onSnapshot(query(collection(db, "submissions"), orderBy("createdAt", "desc")), snap => {
    $("#derr").textContent = snap.empty ? "No submissions yet." : "";
    if (!first) snap.docChanges().forEach(c => c.type === "added" && notify());
    first = false;
    $("#list").innerHTML = snap.docs.map(d => render(d.id, d.data())).join("");
  }, err => { $("#derr").textContent = err.code === "permission-denied" ? "This account is not authorized as admin." : "Failed to load: " + err.message; });
});

function render(id, d) {
  const x = d.delivery || {}, when = d.createdAt?.toDate ? d.createdAt.toDate().toLocaleString() : "…";
  const gifts = [...(d.gifts || []), ...(d.otherGift ? ["Other: " + d.otherGift] : [])].map(esc).join(", ");
  return `<div class="glass sub-card"><span class="badge ${esc(d.status)}">${esc(d.status)}</span> <small>${esc(when)}</small>
   <p class="k">Selected gifts</p><p>${gifts}</p><p class="k">Delivery</p>
   <p>${esc(x.fullName)}<br>${esc(x.address)}, ${esc(x.city)}, ${esc(x.province)}<br>${esc(x.email)}${x.phone ? " · " + esc(x.phone) : ""}</p>
   ${x.notes ? `<p class="k">Instructions</p><p>${esc(x.notes)}</p>` : ""}
   <p class="k">Status</p><select data-id="${esc(id)}">${["pending", "processing", "completed"].map(s => `<option ${s === d.status ? "selected" : ""}>${s}</option>`).join("")}</select></div>`;
}
$("#list").addEventListener("change", async e => {
  if (e.target.matches("select")) try { await updateDoc(doc(db, "submissions", e.target.dataset.id), { status: e.target.value }); } catch { $("#derr").textContent = "Could not update status."; }
});
function notify() {
  const t = document.createElement("div"); t.className = "toast"; t.textContent = "New Christmas wishlist submitted!"; document.body.append(t); setTimeout(() => t.remove(), 6000);
  if ("Notification" in window && Notification.permission === "granted") new Notification("Skibidi submitted her wishlist");
}
