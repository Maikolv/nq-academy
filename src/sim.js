/* ============ PRÁCTICA (F10): paper trading sin dinero sobre una sesión real repetida ============
   Reproduce minuto a minuto la última sesión regular de NQ guardada en data/replay.json. Las órdenes son simuladas:
   entran al cierre de la vela visible y salen cuando una vela posterior toca el stop o el objetivo. */

// ¿La vela [min, o, h, l, c] saca la posición? Si toca stop y objetivo en la misma vela, se asume el stop (lo conservador).
function simExit(pos, bar) {
  const [, , h, l] = bar, long = pos.dir !== "short";
  const stopHit = pos.stop > 0 && (long ? l <= pos.stop : h >= pos.stop), tgtHit = pos.target > 0 && (long ? h >= pos.target : l <= pos.target);
  return stopHit ? { exit: pos.stop, why: "stop" } : tgtHit ? { exit: pos.target, why: "objetivo" } : null;
}
const simClock = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
let SIM = null;
function simDraw() {
  const cv = document.getElementById("sim-cv"); if (!cv || !SIM) return;
  const bars = REPLAY.bars, n = Math.min(120, Math.max(45, SIM.i + 1)), from = Math.max(0, SIM.i - n + 1), view = bars.slice(from, SIM.i + 1), dpr = window.devicePixelRatio || 1;
  const W = cv.clientWidth, H = 380; cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext("2d"); g.scale(dpr, dpr);
  const css = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim(), p = SIM.pos;
  let hi = Math.max(...view.map(b => b[2])), lo = Math.min(...view.map(b => b[3]));
  for (const v of p ? [p.entry, p.stop, p.target] : []) if (v > 0) { hi = Math.max(hi, v); lo = Math.min(lo, v); }
  const pad = (hi - lo) * 0.08 || 1; hi += pad; lo -= pad;
  const PW = W - 74, y = v => 8 + (hi - v) / (hi - lo) * (H - 30), bw = PW / n;
  g.fillStyle = css("--panel"); g.fillRect(0, 0, W, H); g.font = "11px monospace"; g.textBaseline = "middle";
  for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4; g.strokeStyle = css("--line"); g.beginPath(); g.moveTo(0, y(v)); g.lineTo(PW, y(v)); g.stroke(); g.fillStyle = css("--dim"); g.fillText(v.toFixed(2), PW + 6, y(v)); }
  view.forEach((b, k) => { const x = k * bw + bw / 2, up = b[4] >= b[1]; g.strokeStyle = g.fillStyle = css(up ? "--up" : "--down");
    g.beginPath(); g.moveTo(x, y(b[2])); g.lineTo(x, y(b[3])); g.stroke(); g.fillRect(x - bw * 0.35, Math.min(y(b[1]), y(b[4])), bw * 0.7, Math.max(1, Math.abs(y(b[1]) - y(b[4])))); });
  const line = (v, col, label) => { if (!(v > 0)) return; g.strokeStyle = col; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(0, y(v)); g.lineTo(PW, y(v)); g.stroke(); g.setLineDash([]); g.fillStyle = col; g.fillText(label, 6, y(v) - 8); };
  if (p) { line(p.entry, css("--amber"), "entrada " + p.entry.toFixed(2)); line(p.stop, css("--down"), "stop " + p.stop.toFixed(2)); line(p.target, css("--up"), "objetivo " + p.target.toFixed(2)); }
  g.fillStyle = css("--dim"); g.textBaseline = "alphabetic"; [0, Math.floor(view.length / 2), view.length - 1].forEach(k => g.fillText(simClock(view[k][0]), Math.min(PW - 30, k * bw), H - 4));
}
function simInfo() {
  const b = REPLAY.bars[SIM.i], p = SIM.pos, val = SIM.c === "NQ" ? 20 : 2, box = (t, v, c) => `<div><small>${t}</small><b class="${c || ""}">${v}</b></div>`;
  let pl = "";
  if (p) { const pts = (b[4] - p.entry) * (p.dir === "short" ? -1 : 1), r = pts / Math.abs(p.entry - p.stop); pl = box("Posición", `${p.dir === "short" ? "Corto" : "Largo"} ${p.qty} ${SIM.c}`) + box("Resultado abierto", `${pts >= 0 ? "+" : ""}${m2(pts)} pts · ${r.toFixed(2)}R · $${m2(pts * val * p.qty)}`, pts > 0 ? "up" : pts < 0 ? "down" : ""); }
  document.getElementById("sim-info").innerHTML = `<div class="out" style="margin-top:8px">${box("Sesión repetida", esc(REPLAY.date))}${box("Hora de Nueva York", simClock(b[0]))}${box("Precio (cierre de la vela)", m2(b[4]))}${pl || box("Posición", "Sin posición")}</div>${SIM.msg ? `<div class="verdict ${SIM.msgOk ? "go" : "no"}">${SIM.msg}</div>` : ""}`;
  document.getElementById("sim-close").disabled = !p; for (const k of ["buy", "sell"]) document.getElementById("sim-" + k).disabled = !!p;
  document.getElementById("sim-play").textContent = SIM.timer ? "⏸ Pausa" : "▶ Reproducir";
}
function simStats() {
  const list = store.get("nq2.paper", []), s = journalStats(list), sg = x => x > 0 ? "up" : x < 0 ? "down" : "", r2 = x => (x > 0 ? "+" : "") + x.toFixed(2) + "R", b = (t, v, c) => `<div><small>${t}</small><b class="${c || ""}">${v}</b></div>`;
  document.getElementById("sim-stats").innerHTML = !s.n ? '<p class="dim">Aún no hay operaciones de práctica.</p>'
    : `<div class="out" style="margin-top:0">${b("Operaciones", s.n)}${b("Aciertos", Math.round(100 * s.wins / s.n) + "%")}${b("Esperanza", r2(s.exp), sg(s.exp))}${b("Total en R", r2(s.r), sg(s.r))}${b("Resultado simulado", "$" + m2(s.usd), sg(s.usd))}</div>
    <div class="tw" style="margin-top:8px"><table><tr><th>Sesión</th><th>Operación</th><th>Entrada</th><th>Stop</th><th>Salida</th><th>Puntos</th><th>R</th><th>Motivo</th></tr>${s.rows.slice(-12).reverse().map(t => `<tr><td>${esc(t.day)}</td><td>${t.dir === "short" ? "Corto" : "Largo"} ${t.qty} ${esc(t.c)}</td><td>${m2(t.entry)}</td><td>${m2(t.stop)}</td><td>${m2(t.exit)}</td><td class="${sg(t.pts)}">${m2(t.pts)}</td><td>${t.r.toFixed(2)}</td><td>${esc(t.note || "")}</td></tr>`).join("")}</table></div>`;
}
function simCloseAt(exit, why) {
  const p = SIM.pos; if (!p) return;
  const t = { id: Date.now(), day: REPLAY.date, c: SIM.c, dir: p.dir, setup: "Práctica", entry: p.entry, stop: p.stop, exit, qty: p.qty, plan: true, note: why }, r = tradeCalc(t);
  store.set("nq2.paper", [...store.get("nq2.paper", []), t].slice(-300)); SIM.pos = null;
  SIM.msg = `Cerrada por ${why} en ${m2(exit)}: ${m2(r.pts)} puntos, ${r.r.toFixed(2)}R, $${m2(r.usd)} simulados.`; SIM.msgOk = r.pts >= 0; simStats();
}
function simAdvance() {
  if (SIM.i >= REPLAY.bars.length - 1) { simPause(); if (SIM.pos) simCloseAt(REPLAY.bars[SIM.i][4], "fin de la sesión"); SIM.msg = (SIM.msg ? SIM.msg + " " : "") + "Fin de la sesión repetida. Pulsa Reiniciar para volver a practicarla."; simInfo(); return; }
  SIM.i++; const x = SIM.pos && simExit(SIM.pos, REPLAY.bars[SIM.i]); if (x) simCloseAt(x.exit, x.why);
  simDraw(); simInfo();
}
function simPause() { clearInterval(SIM.timer); SIM.timer = null; }
function sim() {
  if (!REPLAY.bars || REPLAY.bars.length < 60) { $("#app").innerHTML = '<h1>Práctica · paper trading</h1><p class="dim">Todavía no hay una sesión guardada para repetir. Se descarga sola después del cierre de cada día hábil.</p>'; return; }
  const cfg = store.get("nq2.simcfg", { c: "MNQ", qty: 1, stop: expectedMove(MARKET.atr14, 5) || 20, target: 2 * (expectedMove(MARKET.atr14, 5) || 20), speed: 600 });
  if (SIM) simPause();
  if (!SIM || SIM.date !== REPLAY.date) SIM = { date: REPLAY.date, i: 30, pos: null, c: cfg.c, timer: null, msg: "", msgOk: true }; // misma sesión: se retoma donde estaba
  const inp = (id, l, v) => `<label>${l}<input id="sim-${id}" inputmode="decimal" value="${v}"></label>`, st = 'style="padding:7px 10px;border:1px solid var(--line);background:var(--panel2);cursor:pointer"';
  $("#app").innerHTML = `<h1>Práctica · paper trading sin dinero</h1>
  <p class="dim">Se repite minuto a minuto la sesión regular de NQ del ${esc(REPLAY.date)} (9:30 a 16:00 de Nueva York). Compras y vendes contratos simulados, con stop y objetivo, y la página lleva la cuenta en R. Nada de esto toca una cuenta real.</p>
  <div class="simgrid"><section><canvas id="sim-cv" style="width:100%;height:380px;display:block;border:1px solid var(--line)" role="img" aria-label="Gráfico de velas de un minuto de la sesión repetida"></canvas>
   <div class="row" style="margin-top:8px"><button type="button" class="btn" id="sim-play">▶ Reproducir</button><button type="button" id="sim-next" ${st}>Siguiente vela</button><button type="button" id="sim-reset" ${st}>Reiniciar</button>
    <select id="sim-speed" aria-label="Velocidad" ${st}>${[[1000, "1 vela por segundo"], [600, "Rápido"], [250, "Muy rápido"], [80, "Máximo"]].map(([v, t]) => `<option value="${v}" ${cfg.speed === v ? "selected" : ""}>${t}</option>`).join("")}</select></div>
   <div id="sim-info"></div></section>
  <section><h2 style="margin-top:0">Orden simulada</h2>
   <div class="row" style="margin:0 0 8px"><button type="button" class="btn" data-auto="sim">⚙ Calcular con el mercado</button></div><div data-auto-out="sim" role="status"></div>
   <form class="calc" onsubmit="return false"><label>Contrato<select id="sim-c"><option ${cfg.c === "MNQ" ? "selected" : ""}>MNQ</option><option ${cfg.c === "NQ" ? "selected" : ""}>NQ</option></select></label>${inp("qty", "Contratos", cfg.qty)}${inp("stop", "Stop (puntos)", cfg.stop)}${inp("target", "Objetivo (puntos, 0 = sin objetivo)", cfg.target)}</form>
   <div class="row"><button type="button" class="btn" id="sim-buy" style="background:var(--up)">Comprar a mercado</button><button type="button" class="btn" id="sim-sell" style="background:var(--down)">Vender a mercado</button><button type="button" id="sim-close" ${st}>Cerrar posición</button></div>
   <h2>Tu práctica</h2><div id="sim-stats"></div>
   <div class="row"><button type="button" id="sim-wipe" ${st}>Borrar la práctica</button><button class="btn ghost" data-go="panel">Gráfico en vivo y datos (F8)</button></div></section></div>`;
  const num = id => { const v = parseFloat(String(document.getElementById("sim-" + id).value).replace(/,/g, "")); return isFinite(v) ? v : 0; };
  const enter = dir => { const qty = Math.floor(num("qty")), stop = num("stop"), target = num("target"), px = REPLAY.bars[SIM.i][4], s = dir === "short" ? -1 : 1;
    if (!(qty >= 1) || !(stop > 0)) { SIM.msg = "Pon al menos 1 contrato y un stop mayor que cero: sin stop no hay R que medir."; SIM.msgOk = false; return simInfo(); }
    SIM.c = document.getElementById("sim-c").value; store.set("nq2.simcfg", { c: SIM.c, qty, stop, target, speed: +document.getElementById("sim-speed").value });
    SIM.pos = { dir, qty, entry: px, stop: px - s * stop, target: target > 0 ? px + s * target : 0 }; SIM.msg = `${dir === "short" ? "Vendiste" : "Compraste"} ${qty} ${SIM.c} en ${m2(px)} (simulado).`; SIM.msgOk = true; simDraw(); simInfo(); };
  const on = (id, f) => document.getElementById(id).addEventListener("click", f);
  on("sim-buy", () => enter("long")); on("sim-sell", () => enter("short")); on("sim-close", () => { simCloseAt(REPLAY.bars[SIM.i][4], "cierre manual"); simDraw(); simInfo(); });
  on("sim-next", () => { simPause(); simAdvance(); }); on("sim-reset", () => { simPause(); SIM.i = 30; SIM.pos = null; SIM.msg = ""; simDraw(); simInfo(); });
  on("sim-play", () => { if (SIM.timer) simPause(); else SIM.timer = setInterval(() => { if (!document.getElementById("sim-cv")) return simPause(); simAdvance(); }, +document.getElementById("sim-speed").value); simInfo(); });
  document.getElementById("sim-speed").addEventListener("change", () => { if (SIM.timer) { simPause(); document.getElementById("sim-play").click(); } });
  on("sim-wipe", () => { if (confirm("¿Borrar todas las operaciones de práctica?")) { store.set("nq2.paper", []); simStats(); } });
  simDraw(); simInfo(); simStats();
}
window.addEventListener("resize", () => { if (document.getElementById("sim-cv")) simDraw(); });
window.addEventListener("hashchange", () => { if (SIM) simPause(); });
fetch("data/replay.json").then(r => r.ok ? r.json() : null).then(j => { if (j && Array.isArray(j.bars) && j.bars.length >= 60) { REPLAY = j; if (location.hash === "#sim" && !SIM?.pos) sim(); } }).catch(() => {});
