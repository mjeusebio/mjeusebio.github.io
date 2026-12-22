import { drawLight } from "./light.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = s => { const t = Math.max(0, Math.round(s || 0)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const icon = n => `<svg class="i" aria-hidden="true"><use href="#${n}"/></svg>`;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const mouse = matchMedia("(hover: hover)").matches;
let still = reduce.matches;

// filter name, label, service line, what it says. Order here is the order on the page.
const KINDS = [
  ["drama", "Drama", "AI drama ads", "Real acting, real back and forth and several sets, cut like a short film."],
  ["ugc", "UGC", "UGC avatar ads", "Realistic AI creators that talk to camera, with hook variations, captions and b roll."],
  ["3d", "3D animated", "3D story ads", "Pixar style, clay and crochet characters that carry a problem to its solution."],
  ["song", "Song ads", "Song ads", "An original track with one scene for every sung line."],
  ["vsl", "Health VSL", "Health VSLs", "Longer explainers with practitioners, X rays and 3D medical shots."],
  ["motion", "Doodle and motion", "Doodle and motion graphics", "Paper cut outs, stickmen, retro games and charts, animated in code."],
  ["recipe", "Recipe and home", "Recipe and home reels", "Told at the counter, with close b roll of every pour and several presenters."],
];
// the tumbling phones, in order; ads that aren't on the site yet are skipped
const FEATURED = ["got-this-one", "seawall", "skeleton-timeline", "night-shift", "paper-ben", "canceled-date", "crochet", "bedtime-simulator", "edge-back"];
const TINTS = ["#4f8fb3", "#a81a2b", "#2b5870", "#7fb4cf", "#8c1220", "#3d6f8c"];
const SPEND = [127683, 99778, 87586, 85139];

let ADS = [], ORDER = [], filter = "all";
const pick = {}, byId = id => ADS.find(a => a.id === id);
const cut = a => a.variants.find(v => v.key === pick[a.id]) || a.variants[0];

const SLABS = [-.42, -.21, 0, .21, .42].map(z => `<div class="slab" style="--z:${z}"></div>`).join("");
const phoneHTML = (a, i) => { const v = cut(a); return `<div class="phone c${i % 3}">${SLABS}
  <div class="left"><i></i><i></i><i></i></div><div class="right"><i></i></div><div class="top"></div><div class="bottom"><i></i></div>
  <div class="back"><div class="cam"><i></i><i></i><i></i><u></u></div><b>MJ.</b></div>
  <div class="front"><div class="screen"><img src="${v.poster}" alt="" decoding="async"><video muted loop playsinline preload="none" data-src="${v.prev}"></video><div class="now"><span>${esc(a.title)}</span><em>${fmt(v.length)}</em></div></div><div class="isle"></div><div class="shade"></div></div></div>`; };
function roll(v, on) { // start or stop a silent preview; its file loads only the first time it is needed
  if (!v) return;
  if (on && !still) { if (!v.src) v.src = v.dataset.src; if (v.paused) v.play().then(() => v.classList.add("on")).catch(() => {}); } else if (!v.paused) v.pause();
}

/* ---------- hero ring ---------- */
const ring = $("#ring"), ringStage = $("#ring-stage"), R = { a: 0, v: 0, drag: null, n: 0, faces: [], seen: true, tilt: 0 };
function buildRing() {
  const list = [...new Set([...FEATURED, "hand-arthritis", "coffee-song", "game-dopamine", "photo-quiz", "banana-chips", "liver-clay"])].map(byId).filter(Boolean).slice(0, innerWidth < 760 ? 8 : 10);
  R.n = list.length;
  ring.innerHTML = list.map((a, i) => phoneHTML(a, i)).join("");
  R.faces = $$(".phone", ring).map((el, i) => { el.dataset.id = list[i].id; return { el, v: $("video", el) }; });
  placeRing();
}
function placeRing() {
  const w = R.faces[0]?.el.offsetWidth || 0, r = Math.round(w * R.n / 5.4);
  R.faces.forEach((f, i) => { f.el.style.transform = `rotateY(${i * 360 / R.n}deg) translateZ(${r}px) rotateY(14deg)`; });
}
ringStage.addEventListener("pointerdown", e => { R.drag = { x: e.clientX, moved: 0 }; });
addEventListener("pointermove", e => { if (!R.drag) return; const d = e.clientX - R.drag.x; R.drag.x = e.clientX; R.drag.moved += Math.abs(d); R.v = d * .22; R.a += d * .22; });
addEventListener("pointerup", () => { if (R.drag) { ringStage.dataset.moved = R.drag.moved > 6 ? 1 : ""; R.drag = null; } });
addEventListener("pointercancel", () => { R.drag = null; });
ringStage.addEventListener("click", e => { const c = e.target.closest(".phone"); if (c && !ringStage.dataset.moved) openPlayer(c.dataset.id); });

/* ---------- featured panels ---------- */
let PANES = [], titleX = 0; const titles = $("#titles"), titleRow = titles.firstElementChild;
function buildFeatured() {
  const list = FEATURED.map(byId).filter(Boolean).slice(0, 8);
  titleRow.innerHTML = list.map((a, i) => `<button type="button" data-i="${i}">${esc(a.title)}</button>`).join("");
  $("#panes").innerHTML = list.map((a, i) => `<article class="pane" data-id="${a.id}" style="--tint:${TINTS[i % TINTS.length]}">
    <div class="scene"><img src="${a.scene || cut(a).poster}" alt="" loading="lazy" decoding="async"></div>
    <div class="shadow"></div><div class="stage">${phoneHTML(a, i)}</div>
    <div class="cap"><p><strong>${esc(a.type)}.</strong> ${esc(a.about.split(/(?<=\.)\s/)[0])}</p><button class="btn" type="button">${icon("play")}Watch<span class="sr"> ${esc(a.title)}</span></button></div></article>`).join("");
  PANES = $$(".pane").map((el, i) => ({ el, i, p: 1, box: $(".phone", el), sh: $(".shadow", el), img: $(".scene img", el), shade: $(".shade", el), v: $("video", el), t: titleRow.children[i], seen: false }));
  const io = new IntersectionObserver(es => es.forEach(e => { const p = PANES.find(x => x.el === e.target); p.seen = e.isIntersecting; if (!p.seen) roll(p.v, false); }), { rootMargin: "20% 0px" });
  PANES.forEach(p => { io.observe(p.el); p.el.addEventListener("click", e => { if (e.target.closest(".phone, .btn")) openPlayer(p.el.dataset.id); }); });
  titleRow.addEventListener("click", e => { const b = e.target.closest("button"); if (b) PANES[b.dataset.i].el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" }); });
}

/* ---------- the row of ads ---------- */
const rail = $("#rail"), grid = $("#all");
function adHTML(a, i) {
  const v = cut(a), kind = KINDS.find(k => k[0] === a.kind);
  return `<article class="ad${i === 0 && filter === "all" ? " big" : ""}" data-id="${a.id}">
    <div class="thumb"><img src="${v.poster}" alt="" loading="lazy" decoding="async" width="540" height="960"><video playsinline loop muted preload="none"></video>
      <button class="hit" type="button" aria-label="Play ${esc(a.title)}"></button>
      <span class="badge">${esc(kind ? kind[1] : a.type)}</span><span class="len num">${fmt(v.length)}</span><span class="go">${icon("play")}</span>
      <div class="ctl"><input type="range" min="0" max="1000" value="0" aria-label="Seek"><span class="num t">0:00</span><button type="button" data-a="mute" aria-label="Mute">${icon("sound")}</button><button type="button" data-a="big" aria-label="Open large">${icon("big")}</button></div></div>
    <h3 class="d h3">${esc(a.title)}</h3><p>${esc(a.about)}</p>${varsHTML(a)}</article>`;
}
const varsHTML = a => a.variants.length < 2 ? "" : `<div class="vars" role="group" aria-label="${esc(a.switch || "Version")}">${a.variants.map(v => `<button type="button" data-k="${esc(v.key)}" aria-pressed="${v === cut(a)}">${esc(v.label)}</button>`).join("")}</div>`;
function renderRail() {
  stopCard();
  const list = filter === "all" ? ORDER : ORDER.filter(a => a.kind === filter);
  rail.innerHTML = list.map(adHTML).join(""); rail.scrollLeft = 0; updRail();
  $$("#filters button").forEach(b => b.setAttribute("aria-pressed", b.dataset.f === filter));
}
function updRail() {
  const max = rail.scrollWidth - rail.clientWidth, f = max > 4 ? rail.scrollLeft / max : 1;
  $("#track").style.transform = `scaleX(${clamp(f, .03, 1)})`;
  $("#prev").disabled = rail.scrollLeft < 4; $("#next").disabled = rail.scrollLeft > max - 4;
}
rail.addEventListener("scroll", updRail, { passive: true });
const step = d => rail.scrollBy({ left: d * rail.clientWidth * .8, behavior: still ? "auto" : "smooth" });
$("#prev").onclick = () => step(-1); $("#next").onclick = () => step(1);
grid.onclick = () => { const on = rail.classList.toggle("all"); grid.setAttribute("aria-pressed", on); grid.textContent = on ? "Show as row" : "Show as grid"; $("#rail-foot").hidden = on; $("#rail-foot").style.display = on ? "none" : ""; updRail(); };
function setFilter(f) { filter = f; renderRail(); }

let live = null; // the one card that is playing with sound
function stopCard() { if (!live) return; const c = live; live = null; const v = $("video", c); v.pause(); v.removeAttribute("src"); v.load(); $(".thumb", c).classList.remove("live", "full", "playing"); $(".hit", c).setAttribute("aria-label", "Play " + byId(c.dataset.id).title); }
function playCard(c) {
  const v = $("video", c), t = $(".thumb", c), a = byId(c.dataset.id);
  if (live === c) { if (v.paused) v.play().catch(() => {}); else v.pause(); return; }
  stopCard(); live = c; v.loop = false; v.muted = false; v.poster = cut(a).poster; v.src = cut(a).watch; t.classList.add("live", "full");
  const inp = $("input", c), out = $(".t", c), hit = $(".hit", c);
  v.onplay = () => { t.classList.add("playing"); hit.setAttribute("aria-label", "Pause " + a.title); };
  v.onpause = () => { t.classList.remove("playing"); hit.setAttribute("aria-label", "Play " + a.title); };
  v.onended = () => { v.currentTime = 0; };
  v.ontimeupdate = () => { if (v.duration) { inp.value = v.currentTime / v.duration * 1000; out.textContent = `${fmt(v.currentTime)} / ${fmt(v.duration)}`; } };
  inp.oninput = () => { if (v.duration) v.currentTime = inp.value / 1000 * v.duration; };
  v.play().catch(() => {});
}
rail.addEventListener("click", e => {
  const c = e.target.closest(".ad"); if (!c) return; const a = byId(c.dataset.id), k = e.target.closest(".vars button"), act = e.target.closest("[data-a]");
  if (k) { pick[a.id] = k.dataset.k; const was = live === c; if (was) stopCard(); $$(".vars button", c).forEach(b => b.setAttribute("aria-pressed", b === k)); $("img", c).src = cut(a).poster; $(".len", c).textContent = fmt(cut(a).length); if (was) playCard(c); return; }
  if (act?.dataset.a === "mute") { const v = $("video", c); v.muted = !v.muted; act.innerHTML = icon(v.muted ? "mute" : "sound"); act.setAttribute("aria-label", v.muted ? "Unmute" : "Mute"); return; }
  if (act?.dataset.a === "big") return openPlayer(a.id, $("video", c).currentTime);
  if (e.target.closest(".hit")) playCard(c);
});
if (mouse) { // cards lean toward the pointer and play silently on hover
  let over = null;
  const leave = () => { if (!over) return; const t = $(".thumb", over); t.style.setProperty("--rx", "0deg"); t.style.setProperty("--ry", "0deg"); if (live !== over) { const v = $("video", over); v.pause(); t.classList.remove("live"); } over = null; };
  rail.addEventListener("pointerover", e => {
    const c = e.target.closest(".thumb")?.parentElement; if (c === over) return; leave(); if (!c || still) return; over = c;
    if (live !== c) { const v = $("video", c); v.muted = true; v.loop = true; v.src = cut(byId(c.dataset.id)).prev; v.play().then(() => { if (over === c) $(".thumb", c).classList.add("live"); }).catch(() => {}); }
  });
  rail.addEventListener("pointermove", e => { if (!over || still) return; const t = $(".thumb", over), b = over.getBoundingClientRect(); t.style.setProperty("--ry", ((e.clientX - b.left) / b.width - .5) * 14 + "deg"); t.style.setProperty("--rx", (.5 - clamp((e.clientY - b.top) / t.offsetHeight, 0, 1)) * 10 + "deg"); });
  rail.addEventListener("pointerleave", leave);
  let d = null; // drag the row with the mouse
  rail.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && !rail.classList.contains("all") && !e.target.closest("input, .vars, .ctl")) d = { x: e.clientX, s: rail.scrollLeft, on: false }; });
  addEventListener("pointermove", e => { if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 6) { d.on = true; rail.classList.add("drag"); } if (d.on) rail.scrollLeft = d.s - dx; });
  addEventListener("pointerup", () => { d = null; setTimeout(() => rail.classList.remove("drag")); });
  rail.addEventListener("dragstart", e => e.preventDefault());
}

/* ---------- player, with a link for every ad ---------- */
const dlg = $("#player"), pv = $("#pv");
function openPlayer(id, at = 0) {
  const a = byId(id); if (!a) return; stopCard(); const v = cut(a);
  $("#p-type").textContent = `${a.type}, ${fmt(v.length)}`; $("#p-title").textContent = a.title; $("#p-about").textContent = a.about; $("#p-vars").outerHTML = `<div class="vars" id="p-vars">${varsHTML(a)}</div>`;
  pv.poster = v.poster; pv.src = v.watch; if (at) pv.currentTime = at; dlg.dataset.id = id;
  if (!dlg.open) dlg.showModal(); pv.play().catch(() => {}); history.replaceState(null, "", "#ad=" + id);
}
dlg.addEventListener("click", e => { const k = e.target.closest("#p-vars [data-k]"); if (k) { pick[dlg.dataset.id] = k.dataset.k; openPlayer(dlg.dataset.id); } });
const hop = d => { const i = ORDER.findIndex(a => a.id === dlg.dataset.id); openPlayer(ORDER[(i + d + ORDER.length) % ORDER.length].id); };
$("#p-prev").onclick = () => hop(-1); $("#p-next").onclick = () => hop(1);
dlg.addEventListener("close", () => { pv.pause(); pv.removeAttribute("src"); pv.load(); history.replaceState(null, "", location.pathname + location.search); });
$$("dialog").forEach(d => d.addEventListener("click", e => { if (e.target.closest("[data-close]")) d.close(); }));

/* ---------- services with a phone that follows the pointer ---------- */
const float = $("#float"), F = { x: 0, y: 0, tx: 0, ty: 0, on: false };
function buildServices() {
  const has = KINDS.map(k => [k, ORDER.find(a => a.kind === k[0] && a.variants.length) ]).filter(x => x[1]);
  $("#svc").innerHTML = has.map(([k]) => `<li><button type="button" data-f="${k[0]}"><span class="d">${esc(k[2])}</span><span class="meta">${esc(k[3])}</span></button></li>`).join("");
  float.innerHTML = `<div class="stage">${has.map(([, a], i) => phoneHTML(a, i)).join("")}</div>`;
  const phones = $$(".phone", float); phones.forEach(c => { c.style.display = "none"; });
  $$("#svc button").forEach((b, i) => {
    b.addEventListener("click", () => { setFilter(b.dataset.f); $("#work").scrollIntoView(); });
    if (!mouse) return;
    b.addEventListener("pointerenter", () => { if (still) return; phones.forEach((c, j) => { c.style.display = i === j ? "" : "none"; roll($("video", c), i === j); }); F.el = phones[i]; F.on = true; float.classList.add("on"); });
  });
  $("#svc").addEventListener("pointerleave", () => { F.on = false; float.classList.remove("on"); phones.forEach(c => roll($("video", c), false)); });
  $("#svc").addEventListener("pointermove", e => { F.tx = e.clientX; F.ty = e.clientY; });
}

/* ---------- belts, spend, photos ---------- */
const belts = [$("#b1"), $("#b2")]; let beltOn = false, beltX = 0;
function buildBelts() {
  const list = [...ORDER].sort((a, b) => a.id < b.id ? -1 : 1), half = Math.ceil(list.length / 2);
  [list.slice(0, half), list.slice(half)].forEach((l, i) => { const h = l.map(a => `<button type="button" data-id="${a.id}" aria-label="Watch ${esc(a.title)}"><img src="${cut(a).poster}" alt="" loading="lazy" decoding="async"></button>`).join("");
    belts[i].innerHTML = h + h.replaceAll("<button", '<button tabindex="-1" aria-hidden="true"'); });
  belts.forEach(b => b.addEventListener("click", e => { const x = e.target.closest("button"); if (x) openPlayer(x.dataset.id); }));
  new IntersectionObserver(([e]) => { beltOn = e.isIntersecting; }).observe($(".belts"));
}
const money = n => "$" + Math.round(n).toLocaleString("en-US");
$("#cols").innerHTML = SPEND.map((n, i) => `<div class="col" style="--v:${n / SPEND[0]};--n:${i}"><b class="num" data-n="${n}">${money(n)}</b><i></i></div>`).join("");
const PHOTOS = Array.from({ length: 12 }, (_, i) => `images/photos/photo-${String(i + 1).padStart(2, "0")}.jpg`);
$("#gal").innerHTML = PHOTOS.map((p, i) => `<button type="button" data-i="${i}" aria-label="Open photo ${i + 1}"><img src="${p.replace("photos/", "photos/small/")}" alt="Photo edit ${i + 1}" loading="lazy" decoding="async"></button>`).join("");
const viewer = $("#viewer"), vimg = $("#vimg"); let pi = 0;
const showPhoto = n => { pi = (n + PHOTOS.length) % PHOTOS.length; vimg.src = PHOTOS[pi]; vimg.alt = `Photo edit ${pi + 1}`; };
$("#gal").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { showPhoto(+b.dataset.i); viewer.showModal(); } });
$("#v-prev").onclick = () => showPhoto(pi - 1); $("#v-next").onclick = () => showPhoto(pi + 1);
viewer.addEventListener("keydown", e => { if (e.key === "ArrowLeft") showPhoto(pi - 1); if (e.key === "ArrowRight") showPhoto(pi + 1); });

/* ---------- things that happen once, on the way in ---------- */
const once = (els, fn, threshold = .15) => { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), { threshold }); els.forEach(x => io.observe(x)); };
once($$(".rv"), el => el.classList.add("in"), .08);
once([$("#cols"), $("#month")], el => { el.classList.add("in"); if (still) return; const t0 = performance.now(), bs = el.dataset.n ? [el] : $$("b", el);
  const tick = t => { const k = clamp((t - t0) / 1300, 0, 1), e = 1 - (1 - k) ** 4; bs.forEach(b => { b.textContent = money(b.dataset.n * e); }); if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  setTimeout(() => bs.forEach(b => { b.textContent = money(+b.dataset.n); }), 1600); }, .3);
const say = $("#say"); say.innerHTML = say.textContent.split(" ").map(w => `<span class="w">${w}</span>`).join(" "); const words = $$(".w", say);
if (still) words.forEach(w => w.classList.add("on"));
const theme = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; document.documentElement.dataset.theme = e.target.dataset.theme;
  $$(".nav nav a").forEach(a => { if (a.hash === "#" + e.target.id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); }), { rootMargin: "-45% 0px -54% 0px" });
$$("section[data-theme]").forEach(s => theme.observe(s));
new IntersectionObserver(([e]) => { R.seen = e.isIntersecting; if (!R.seen) R.faces.forEach(f => roll(f.v, false)); }).observe(ringStage);
$("#film-play").onclick = () => { $("#film").classList.add("on"); $("#film-v").controls = true; $("#film-v").play().catch(() => {}); };
const burger = $("#burger"), menu = on => { document.body.classList.toggle("menu", on); burger.setAttribute("aria-expanded", on); burger.setAttribute("aria-label", on ? "Close menu" : "Open menu"); };
burger.onclick = () => menu(!document.body.classList.contains("menu")); $("#panel").addEventListener("click", e => { if (e.target.closest("a")) menu(false); });
addEventListener("keydown", e => { if (e.key === "Escape") menu(false); });
$("#still").onclick = e => { still = !still; e.target.setAttribute("aria-pressed", still); e.target.textContent = still ? "Play moving pictures" : "Pause moving pictures"; if (still) $$(".phone video").forEach(v => v.pause()); };

/* ---------- one loop moves everything ---------- */
let lastY = scrollY, lastT = 0, vel = 0, mx = 0, my = 0;
if (mouse) addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
const monitor = $("#monitor"), gal = $$("#gal button"), wide = () => innerWidth > 760;
function frame(now) { // k is how many 60ths of a second passed, so the speed is the same on every screen
  requestAnimationFrame(frame); const k = clamp((now - lastT) / 16.67, .2, 6), at = f => 1 - (1 - f) ** k; lastT = now;
  if (document.hidden || dlg.open) return;
  const y = scrollY, vh = innerHeight; vel = lerp(vel, (y - lastY) / k, at(.15)); lastY = y;
  $("#bar").style.transform = `scaleX(${y / (document.documentElement.scrollHeight - vh) || 0})`;
  drawLight({ k, still, amount: Math.max(clamp(1.2 - y / vh * .8, .3, 1), clamp((y + vh * 1.6 - document.documentElement.scrollHeight) / vh * 1.6, 0, .55)), mx, my, scroll: y / vh * .22 % 6.283 });
  if (R.seen && R.n) {
    if (!R.drag) { R.v = lerp(R.v, still ? 0 : -.16 - vel * .05, at(.06)); R.a += R.v * k; }
    R.tilt = lerp(R.tilt, still ? 0 : my * -10, at(.06));
    ring.style.transform = `rotateX(${-9 + R.tilt - (still ? 0 : y / vh * 26)}deg) rotateZ(-7deg) rotateY(${R.a + (still ? 0 : mx * 10)}deg)`;
    R.faces.forEach((f, i) => { const c = Math.cos((i * 360 / R.n + R.a + 14) * Math.PI / 180); roll(f.v, c > .35); });
  }
  let near = null;
  for (const p of PANES) {
    if (!p.seen) continue; const b = p.el.getBoundingClientRect(), to = clamp((b.top + b.height / 2 - vh / 2) / vh, -1.2, 1.2);
    p.p = still ? 0 : lerp(p.p, to, at(.11)); const q = p.p, s = p.i % 2 ? -1 : 1, f = q * Math.abs(q) * .6 + q * .4;
    p.box.style.transform = `translate3d(${f * 90 * s}px, ${q * 40}px, 0) rotateX(${f * -78}deg) rotateY(${26 * s + f * 60 * s}deg) rotateZ(${-5 * s + f * 58 * s}deg)`;
    p.sh.style.transform = `translate3d(${40 * s + f * 150 * s}px, ${60 + q * 60}px, 0) rotate(${-5 * s + f * 50 * s}deg) scale(${1 - Math.abs(f) * .25})`;
    p.shade.style.opacity = clamp(Math.abs(f) * .55, 0, .6); p.img.style.transform = `translate3d(0, ${q * -9}%, 0)`;
    roll(p.v, Math.abs(to) < .75); if (!near || Math.abs(to) < Math.abs(near.to)) near = { p, to };
  }
  if (near) {
    const i = near.p.i, j = clamp(i + (near.to < 0 ? 1 : -1), 0, PANES.length - 1), mid = k => PANES[k].t.offsetLeft + PANES[k].t.offsetWidth / 2, gap = PANES[i].el.offsetHeight / vh;
    titleX = lerp(titleX, innerWidth / 2 - lerp(mid(i), mid(j), clamp(Math.abs(near.to) / gap, 0, .5)), still ? 1 : at(.12)); titleRow.style.transform = `translate3d(${titleX}px, 0, 0)`;
    PANES.forEach(p => p.t.classList.toggle("on", p === near.p));
  }
  if (beltOn && !still) { beltX += (.5 + Math.abs(vel) * .35) * k; const w = belts[0].scrollWidth / 2, w2 = belts[1].scrollWidth / 2; belts[0].style.transform = `translate3d(${-(beltX % w)}px, 0, 0) skewX(${clamp(vel * -.12, -7, 7)}deg)`; belts[1].style.transform = `translate3d(${beltX % w2 - w2}px, 0, 0) skewX(${clamp(vel * .12, -7, 7)}deg)`; }
  if (F.el && (F.on || float.classList.contains("on"))) { const dx = F.tx - F.x; F.x = lerp(F.x, F.tx, at(.13)); F.y = lerp(F.y, F.ty, at(.13)); float.style.transform = `translate3d(${clamp(F.x - 85, 0, innerWidth - 190)}px, ${F.y - 150}px, 0)`; F.el.style.transform = `rotateY(${clamp(24 + dx * .25, -50, 70)}deg) rotateZ(${clamp(dx * .06, -14, 14)}deg)`; }
  if (!still) {
    const line = vh * .72, sb = say.getBoundingClientRect(); if (sb.top < vh && sb.bottom > 0) words.forEach(w => { if (w.getBoundingClientRect().top < line) w.classList.add("on"); });
    const mb = monitor.getBoundingClientRect(); if (mb.top < vh && mb.bottom > 0) { const q = clamp((mb.top + mb.height / 2 - vh / 2) / vh, 0, 1), s = monitor.firstElementChild.style; s.setProperty("--rx", q * 58 + "deg"); s.setProperty("--ry", q * -26 + mx * 6 + "deg"); s.setProperty("--s", 1 - q * .25); }
    if (wide()) {
      const gb = gal[0].parentElement.getBoundingClientRect(); if (gb.top < vh && gb.bottom > 0) { const q = (gb.top + gb.height / 2 - vh / 2) / vh; gal.forEach((g, i) => { g.style.transform = `translate3d(0, ${q * [30, -46, 58, -22][i % 4]}px, 0)`; }); } }
  }
}

fetch("ads.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
  ADS = d.ads; const top = FEATURED.map(byId).filter(Boolean), rest = ADS.filter(a => !top.includes(a));
  ORDER = [...top, ...rest]; $("#count").textContent = ADS.length;
  const n = k => ADS.filter(a => a.kind === k).length;
  $("#filters").innerHTML = [["all", "All"], ...KINDS].filter(k => k[0] === "all" || n(k[0])).map(k => `<button type="button" data-f="${k[0]}">${k[1]}<sup class="num">${k[0] === "all" ? ADS.length : n(k[0])}</sup></button>`).join("");
  $("#filters").onclick = e => { const b = e.target.closest("button"); if (b) setFilter(b.dataset.f); };
  buildRing(); buildFeatured(); renderRail(); buildServices(); buildBelts(); requestAnimationFrame(frame);
  addEventListener("resize", () => { placeRing(); updRail(); }, { passive: true });
  const m = location.hash.match(/^#ad=([\w-]+)$/); if (m) openPlayer(m[1]); else if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}).catch(err => { console.error(err); rail.innerHTML = `<p class="note">The ad list didn’t load. Refresh the page to try again.</p>`; $("#featured").hidden = true; });
