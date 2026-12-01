/* ============ AUTO: botón «Calcular con el mercado» en cada calculadora ============
   Rellena los parámetros con lo que la página sí sabe: último precio disponible, volatilidad reciente, hora de la sesión,
   noticias, festivos y la gamma que el usuario copió. Son cuentas con fórmula a la vista, no recomendaciones:
   el usuario puede cambiar cualquier campo después. */

// Movimiento típico esperado en `minutes`, a partir del rango diario medio y la raíz del tiempo (sesión de 23 h = 1380 min).
function expectedMove(atr, minutes) { return atr > 0 && minutes > 0 ? Math.max(0.25, Math.round(atr * Math.sqrt(minutes / 1380) * 4) / 4) : 0; }
// Niveles conocidos (pivotes, extremos diarios y de la semana anterior), ordenados de menor a mayor.
function knownLevels(M) {
  if (!M || !M.last) return [];
  const v = pivots(M.high, M.low, M.last), out = [v.S2, v.S1, v.P, v.R1, v.R2, M.high, M.low, M.last, M.prevHigh, M.prevLow];
  if (M.previousWeek && Number.isFinite(M.previousWeek.high)) out.push(M.previousWeek.high, M.previousWeek.low);
  return [...new Set(out.filter(Number.isFinite))].sort((a, b) => a - b);
}
// Primer y segundo nivel conocido a favor de la dirección, al menos a `minDist` puntos; si no hay, múltiplos de la distancia.
function targetsFrom(levels, entry, dir, minDist) {
  const side = dir === "short" ? levels.filter(x => x <= entry - minDist).reverse() : levels.filter(x => x >= entry + minDist), s = dir === "short" ? -1 : 1;
  return [side[0] ?? entry + s * 2 * minDist, side[1] ?? (side[0] != null ? 0 : entry + s * 3 * minDist)];
}
function marketParams(minutes = 5, now = new Date()) {
  const day = now.toLocaleDateString("en-CA", { timeZone: "America/New_York" }), pan = store.get("nq2.panel", {}), g = store.get("nq2.gex", {});
  const typed = pan.px > 0 && pan.updatedAt && new Date(pan.updatedAt).toLocaleDateString("en-CA", { timeZone: "America/New_York" }) === day && now - new Date(pan.updatedAt) < 15 * 60000;
  const px = typed ? pan.px : MARKET.last || 0, gamma = g.day === day && g.zero > 0 && px ? (px >= g.zero ? "pos" : "neg") : null;
  const cd = conditions(now, CAL, { gamma: gamma || "pos", mode: "favor", session: sessionInfo(now) });
  return { px, typed, pxNote: typed ? "el precio que escribiste en el panel hace menos de 15 minutos" : `el cierre diario del ${MARKET.date || "—"} (no es precio en vivo: corrígelo con el de tu plataforma)`,
    noise: expectedMove(MARKET.atr14, minutes), minutes, gamma, mult: cd.mult, phase: cd.phase, reasons: cd.reasons.map(r => r[1]) };
}
const autoBtn = id => `<div class="row" style="margin:8px 0"><button type="button" class="btn" data-auto="${id}">⚙ Calcular con el mercado</button><span class="dim" style="font-family:var(--sans)">Rellena los campos con los datos de ahora; después puedes cambiarlos.</span></div><div data-auto-out="${id}" role="status"></div>`;
const autoSet = (id, v) => { const e = document.getElementById(id); if (e && v != null) e.value = v; };
const autoFire = (sel, type) => { const e = document.querySelector(sel); if (e) e.dispatchEvent(new Event(type, { bubbles: true })); };
const autoNote = (id, p, lines) => { const o = document.querySelector(`[data-auto-out="${id}"]`); if (o) o.innerHTML = `<div class="verdict ${p.mult > 0 ? "go" : "no"}" style="margin-bottom:10px"><b>Calculado con:</b><ul style="margin:6px 0 0">${[`Precio: ${m2(p.px)}, ${p.pxNote}.`, `Volatilidad: rango diario medio de ${MARKET.atr14} puntos → movimiento típico en ${p.minutes} min ≈ ${p.noise} puntos (rango × √(${p.minutes} ÷ 1380)).`, `Sesión: ${esc(p.phase)}. Factor de tamaño × ${p.mult.toFixed(2)}.`, ...p.reasons.map(esc), p.gamma ? `Gamma: precio ${p.gamma === "pos" ? "por encima" : "por debajo"} del zero gamma que copiaste hoy.` : "Gamma: no hay niveles copiados hoy en el panel; se deja como estaba.", ...lines].map(x => `<li>${x}</li>`).join("")}</ul></div>`; };

const AUTO = {
  sim() { const p = marketParams(5), es = SIM && SIM.fam === "ES" && MARKET.last > 0;
    if (es) p.noise = Math.max(0.25, Math.round(p.noise * simBars()[SIM.i][4] / MARKET.last * 4) / 4); // el rango de ES se escala por su precio frente al de NQ
    autoSet("sim-stop", p.noise); autoSet("sim-target", p.noise * 2);
    const o = document.querySelector('[data-auto-out="sim"]'); if (o) o.innerHTML = `<div class="verdict go" style="margin-bottom:10px">Stop de ${p.noise} puntos: el movimiento típico de 5 minutos con un rango diario medio de ${MARKET.atr14} puntos (rango × √(5 ÷ 1380)). Objetivo al doble: 2R.</div>`; },
  tpsl() { const p = marketParams(5), dir = document.getElementById("c-dir").value, s = dir === "short" ? -1 : 1, t = targetsFrom(knownLevels(MARKET), p.px, dir, p.noise * 1.5);
    autoSet("c-entry", p.px); autoSet("c-inv", p.px - s * p.noise); if (p.gamma) autoSet("c-gamma", p.gamma); autoSet("c-tp1", t[0]); autoSet("c-tp2", t[1]); autoFire("#calc", "input");
    autoNote("tpsl", p, [`Invalidación a ${p.noise} puntos de la entrada: es el ruido típico de 5 minutos, no una estructura. Si ves un extremo real en tu gráfico, escríbelo tú.`, `Objetivos: los dos niveles conocidos más cercanos a favor (pivotes, extremos diarios y de la semana anterior) que estén a 1.5 veces esa distancia o más.`]); },
  avg() { const p = marketParams(5), dir = document.getElementById("a-dir").value, s = dir === "short" ? -1 : 1, p1 = +document.getElementById("a-p1").value || p.px;
    autoSet("a-p1", p1); autoSet("a-stop", p1 - s * p.noise * 1.5); if (p.gamma) autoSet("a-gamma", p.gamma); autoFire("#avg", "input");
    autoNote("avg", p, [`Stop a ${(p.noise * 1.5).toFixed(2)} puntos de la primera entrada (1.5 veces el ruido típico de 5 minutos), para que quepa una segunda entrada sin tocarlo.`]); },
  risk() { const p = marketParams(5), r = { c: "MNQ", usd: 100, pts: 20, ...store.get("nq2.risk", {}) }, per = p.noise * (r.c === "NQ" ? 20 : 2), n = per > 0 ? Math.floor(r.usd / per) : 0;
    autoSet("r-pts", p.noise); autoFire("#r-pts", "change");
    autoNote("risk", p, [`Con el stop en ${p.noise} puntos caben ${n} contratos; aplicando el factor de la sesión (× ${p.mult.toFixed(2)}), ${Math.floor(n * p.mult)}.`]); },
  greeks() { const S = MARKET.qqq; if (!S) return; autoSet("g-S", S); autoSet("g-K", Math.round(S)); autoFire("#gk", "input");
    const o = document.querySelector('[data-auto-out="greeks"]'); if (o) o.innerHTML = `<div class="verdict go" style="margin-bottom:10px">Subyacente: QQQ en ${S} (cierre del ${esc(MARKET.date || "—")}); strike: el entero más cercano. La volatilidad implícita no tiene fuente gratuita: escríbela tú.</div>`; },
  directo() { const near = newsNear({ events: (CAL.events || []) }), soon = !!near && near.mins <= 15; autoSet("l-news", soon ? "si" : "no"); autoFire("#lv", "input"); autoFire("#l-news", "change");
    const o = document.querySelector('[data-auto-out="directo"]'); if (o) o.innerHTML = `<div class="verdict ${soon ? "no" : "go"}" style="margin-bottom:10px">Noticias: ${soon ? `«${esc(near.t)}» ${near.mins > 0 ? "en " + Math.ceil(near.mins) + " min" : "recién publicada"}.` : "ninguna de alto impacto en los próximos 15 minutos según el calendario."} El resto de casillas describen lo que ves en el directo: eso solo lo puedes marcar tú.</div>`; },
};
document.addEventListener("click", e => { const b = e.target.closest("[data-auto]"); if (b && AUTO[b.dataset.auto]) AUTO[b.dataset.auto](); });

// Conversor de niveles QQQ ↔ NQ con la razón del último cierre (para llevar a NQ un nivel dado en QQQ).
function pConvert() {
  const c = store.get("nq2.conv", {}), r = MARKET.ratio || 0, q = +c.qqq || 0, n = +c.nq || 0, t = x => m2(Math.round(x * 4) / 4);
  return `<form class="calc" onsubmit="return false"><label>Nivel en QQQ<input id="cv-qqq" inputmode="decimal" value="${q || ""}"></label><label>Nivel en NQ<input id="cv-nq" inputmode="decimal" value="${n || ""}"></label></form>
  <div class="out">${q > 0 && r ? `<div><small>QQQ ${q} ≈ NQ</small><b>${t(q * r)}</b></div>` : ""}${n > 0 && r ? `<div><small>NQ ${m2(n)} ≈ QQQ</small><b>${(n / r).toFixed(2)}</b></div>` : ""}<div><small>Razón NQ/QQQ</small><b>${r || "—"}</b></div></div>`;
}
// Tras cada cambio de vista se añaden los botones y los extras de lección (las vistas no saben de ellos).
new MutationObserver(() => { lessonExtras(); autoInject(); }).observe(document.getElementById("app"), { childList: true });
function autoInject() {
  const put = (sel, where, id) => { const el = document.querySelector(sel); if (el && !document.querySelector(`[data-auto="${id}"]`)) el.insertAdjacentHTML(where, autoBtn(id)); };
  put("#calc", "beforebegin", "tpsl"); put("#avg", "beforebegin", "avg"); put("#p-risk", "beforebegin", "risk"); put("#gk", "beforebegin", "greeks"); put("#lv", "beforebegin", "directo");
  const grid = document.querySelector(".p-grid");
  if (grid && !document.getElementById("p-conv")) {
    grid.insertAdjacentHTML("beforeend", pBox("Conversor QQQ ↔ NQ", '<div id="p-conv"></div>', `Cuenta: nivel × razón NQ/QQQ del cierre del ${esc(MARKET.date || "—")}. Es una aproximación: la razón cambia un poco cada día.`));
    const draw = () => { document.getElementById("p-conv").innerHTML = pConvert(); for (const k of ["qqq", "nq"]) document.getElementById("cv-" + k).addEventListener("change", () => { store.set("nq2.conv", { qqq: pNum("cv-qqq"), nq: pNum("cv-nq") }); draw(); }); }; draw();
  }
}
