/* ============ SESIÓN POR DENTRO: perfil de volumen, subasta, delta y footprint estimados, niveles de gamma propios ============ */
// Todo sale de las velas de 1 minuto con volumen que el sitio ya guarda para la práctica (minuto, apertura, máximo, mínimo, cierre, volumen).
// No hay cinta ni libro de órdenes: el volumen por precio se reparte dentro de cada vela y el lado comprador/vendedor es una ESTIMACIÓN.

// Escalón de precio para que una tabla no pase de «rows» filas.
function flowNiceStep(range, rows = 40) { return [0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500].find(s => range / s <= rows) || 1000; }

// Perfil de volumen: el volumen de cada vela se reparte por igual entre los escalones que tocó. POC = escalón con más volumen.
// Área de valor: desde el POC se suma el vecino con más volumen hasta reunir el 70 % del total.
function volProfile(bars, step) {
  const m = new Map(); let tot = 0;
  for (const b of bars) { const lo = Math.floor(b[3] / step), hi = Math.floor(b[2] / step), v = (b[5] || 0) / (hi - lo + 1); for (let k = lo; k <= hi; k++) m.set(k, (m.get(k) || 0) + v); tot += b[5] || 0; }
  if (!(tot > 0)) return null;
  const rows = [...m].map(([k, v]) => ({ price: k * step, vol: v })).sort((a, b) => b.price - a.price);
  let pi = 0; rows.forEach((r, i) => { if (r.vol > rows[pi].vol) pi = i; });
  let a = pi, b = pi, acc = rows[pi].vol;
  while (acc < tot * 0.7 && (a > 0 || b < rows.length - 1)) { const up = a > 0 ? rows[a - 1].vol : -1, dn = b < rows.length - 1 ? rows[b + 1].vol : -1; if (up >= dn) acc += rows[--a].vol; else acc += rows[++b].vol; }
  return { rows, step, total: tot, max: rows[pi].vol, poc: rows[pi].price + step / 2, vah: rows[a].price + step, val: rows[b].price, pi, a, b };
}

// Lectura de subasta de una sesión: balance inicial (primera hora), extensión, VWAP, tipo de día y dónde abrió y cerró frente al valor previo.
function flowAuction(bars, prev) {
  if (!bars.length) return null;
  const t0 = bars[0][0], ib = bars.filter(b => b[0] < t0 + 60), max = a => Math.max(...a.map(b => b[2])), min = a => Math.min(...a.map(b => b[3]));
  const hi = max(bars), lo = min(bars), ibH = max(ib), ibL = min(ib), ibR = ibH - ibL, range = hi - lo, open = bars[0][1], close = bars[bars.length - 1][4];
  let pv = 0, v = 0; for (const b of bars) { pv += (b[2] + b[3] + b[4]) / 3 * (b[5] || 0); v += b[5] || 0; }
  const up = hi > ibH, dn = lo < ibL, pos = range > 0 ? (close - lo) / range : 0.5;
  const type = up && dn ? (pos > 0.8 || pos < 0.2 ? "Neutral con cierre en un extremo" : "Neutral")
    : (up || dn) && ibR > 0 && range >= 2 * ibR && (up ? pos >= 0.75 : pos <= 0.25) ? "Tendencia"
    : ibR > 0 && range <= 1.15 * ibR ? "Normal · sin extensión" : "Normal con variación";
  const vs = x => !prev ? "" : x > prev.vah ? "por encima del valor previo" : x < prev.val ? "por debajo del valor previo" : "dentro del valor previo";
  return { hi, lo, open, close, range, ibH, ibL, ibR, extUp: Math.max(0, hi - ibH), extDn: Math.max(0, ibL - lo), vwap: v > 0 ? pv / v : close, type, openVs: vs(open), closeVs: vs(close), vol: v };
}

// Parte compradora estimada de una vela: cuanto más cerca del máximo cierra, más volumen se atribuye a compras (0.5 si no tiene rango).
function flowBuyFrac(b) { return b[2] > b[3] ? (b[4] - b[3]) / (b[2] - b[3]) : 0.5; }

// Delta por tramos de «mins» minutos (real en los minutos con operaciones descargadas, estimado en el resto), con su acumulado y si el precio y el delta fueron en sentidos contrarios.
function flowDelta(bars, mins = 30, flow = null) {
  if (!bars.length) return [];
  const t0 = bars[0][0], out = []; let cum = 0;
  for (const b of bars) {
    const i = Math.floor((b[0] - t0) / mins); if (!out[i]) out[i] = { start: t0 + i * mins, open: b[1], close: b[4], vol: 0, delta: 0, n: 0, real: 0 };
    const v = b[5] || 0, o = out[i], q = flow && flow[b[0]]; o.close = b[4]; o.vol += v; o.n++; if (q) o.real++; o.delta += q ? q.c.reduce((a, l) => a + l[2] - l[1], 0) : (2 * flowBuyFrac(b) - 1) * v;
  }
  return out.filter(Boolean).map(o => { cum += o.delta; const move = o.close - o.open; return { ...o, move, cum, diverge: o.vol > 0 && Math.abs(o.delta) > o.vol * 0.05 && move !== 0 && Math.sign(move) !== Math.sign(o.delta) }; });
}

// Footprint de un tramo. Procedencia por columna: una columna es real si todos sus minutos tienen operaciones descargadas; si no, estimada. El tramo solo se llama real si lo son todas: columnas de «col» minutos, filas por escalón de precio, y en cada celda ventas × compras estimadas.
function flowFootprint(bars, start, len = 30, col = 5, rowsMax = 24, flow = null) {
  const win = bars.filter(b => b[0] >= start && b[0] < start + len); if (!win.length) return null;
  const hi = Math.max(...win.map(b => b[2])), lo = Math.min(...win.map(b => b[3])), real = !!flow && win.every(b => flow[b[0]]), ci = b => Math.floor((b[0] - start) / col), colReal = []; for (const b of win) colReal[ci(b)] = colReal[ci(b)] !== false && !!(flow && flow[b[0]]);
  const nice = flowNiceStep(hi - lo, rowsMax), step = colReal.some(Boolean) ? (nice < 1 ? 1 : nice === 2.5 ? 5 : nice) : nice, cols = [];
  for (const b of win) {
    const i = ci(b); if (!cols[i]) cols[i] = { start: start + i * col, open: b[1], close: b[4], cells: new Map(), buy: 0, sell: 0, prov: colReal[i] ? "real" : "estimado" };
    const c = cols[i], f = flowBuyFrac(b), a = Math.floor(b[3] / step), z = Math.floor(b[2] / step), v = (b[5] || 0) / (z - a + 1); c.close = b[4];
    if (colReal[i]) { for (const [p, sell, buy] of flow[b[0]].c) { const key = Math.floor(p / step), x = c.cells.get(key) || [0, 0]; x[0] += sell; x[1] += buy; c.cells.set(key, x); c.sell += sell; c.buy += buy; } continue; }
    for (let k = a; k <= z; k++) { const x = c.cells.get(k) || [0, 0]; x[0] += v * (1 - f); x[1] += v * f; c.cells.set(k, x); }
    c.buy += (b[5] || 0) * f; c.sell += (b[5] || 0) * (1 - f);
  }
  const prices = []; for (let k = Math.floor(hi / step); k >= Math.floor(lo / step); k--) prices.push(k);
  return { real, step, prices: prices.map(k => k * step), mixed: !real && colReal.some(Boolean), cols: cols.filter(Boolean).map(c => ({ start: c.start, open: c.open, close: c.close, buy: c.buy, sell: c.sell, prov: c.prov, cells: prices.map(k => c.cells.get(k) || null) })) };
}

// Niveles de gamma que el usuario copia de su propia fuente (directo, QuantData…). Se convierten a NQ con la razón NQ/QQQ del último cierre.
function gammaLevels(g, ratio) {
  const k = g && g.unit === "QQQ" ? +ratio || 0 : 1, q = x => Math.round(x * k * 4) / 4;
  return [["Zero gamma", g && g.zero], ["Call wall", g && g.call], ["Put wall", g && g.put]].filter(r => +r[1] > 0 && k > 0).map(([name, v]) => ({ name, price: q(+v), kind: "g" }));
}
// Filas extra de la escalera de niveles: perfil de la última sesión de NQ guardada y niveles de gamma propios.
function flowExtraLevels() {
  const out = [], ss = typeof simSessions === "function" ? simSessions(REPLAY, "NQ") : [], s = ss[ss.length - 1];
  if (s) { const p = volProfile(s.bars, flowNiceStep(Math.max(...s.bars.map(b => b[2])) - Math.min(...s.bars.map(b => b[3])))); if (p) out.push({ name: "POC · perfil del " + s.date, price: p.poc, kind: "v" }, { name: "Área de valor alta (VAH)", price: p.vah, kind: "v" }, { name: "Área de valor baja (VAL)", price: p.val, kind: "v" }); }
  return out.concat(gammaLevels(store.get("nq2.gamma", {}), MARKET.ratio));
}

const flowClock = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const flowK = v => (Math.abs(v) >= 1000 ? (v / 1000).toFixed(Math.abs(v) >= 10000 ? 0 : 1) + "k" : String(Math.round(v)));

function flowHtml() {
  const g = store.get("nq2.gamma", {}), inp = (id, l, v) => `<label>${l}<input id="g-${id}" inputmode="decimal" value="${esc(v == null ? "" : v)}" style="min-width:0"></label>`;
  return `<section id="flow"><h2>Sesión por dentro · perfil, subasta, delta y footprint</h2>
  <p class="dim">Calculado con las velas de 1 minuto de las sesiones regulares guardadas (9:30 a 16:00 de Nueva York). Sin cinta ni libro: el perfil reparte el volumen dentro de cada vela, y las compras y ventas son una <b>estimación</b> por dónde cierra cada vela. Sirve para estudiar la sesión y marcar niveles, no para leer el flujo en vivo.</p>
  <form class="calc" id="fl-form" onsubmit="return false"><label>Contrato<select id="fl-fam"><option value="NQ">NQ</option><option value="ES">ES</option></select></label><label>Sesión<select id="fl-date"></select></label><label>Tramo del footprint<select id="fl-block"></select></label></form>
  <div id="fl-out" aria-live="polite"></div>
  <h3>Tus niveles de gamma (option flow)</h3>
  <p class="dim">No hay fuente gratuita que permita publicar la cadena de opciones, así que aquí los copias tú de tu directo o de tu panel. Se guardan solo en este navegador, se convierten a NQ y entran en la tabla de niveles de arriba.</p>
  <form class="calc" id="g-form" onsubmit="return false"><label>Están en<select id="g-unit"><option value="NQ" ${g.unit !== "QQQ" ? "selected" : ""}>NQ (puntos)</option><option value="QQQ" ${g.unit === "QQQ" ? "selected" : ""}>QQQ (dólares)</option></select></label>${inp("zero", "Zero gamma", g.zero)}${inp("call", "Call wall", g.call)}${inp("put", "Put wall", g.put)}</form>
  <div id="g-out" aria-live="polite"></div></section>`;
}

function flowRender() {
  const out = $("#fl-out"); if (!out) return;
  const fam = $("#fl-fam").value, ss = typeof simSessions === "function" ? simSessions(REPLAY, fam) : [];
  if (!ss.length) { out.innerHTML = typeof replayState !== "undefined" && replayState === "cargando" ? '<p class="dim">Cargando las sesiones…</p>' : `<div class="verdict no">${typeof replayState !== "undefined" && replayState === "error" ? "La página pública ya no publica velas de CME. Abre esta vista desde tu puente local (http://127.0.0.1:8765/) con tus propias sesiones." : `Todavía no hay sesiones de ${fam} guardadas.`}</div>`; return; }
  const dSel = $("#fl-date"), want = dSel.value; dSel.innerHTML = ss.slice().reverse().map(s => `<option value="${s.date}">${s.date}</option>`).join(""); if (ss.some(s => s.date === want)) dSel.value = want;
  const i = ss.findIndex(s => s.date === dSel.value), s = ss[i], bars = s.bars, t0 = bars[0][0];
  const bSel = $("#fl-block"), wantB = bSel.value, blocks = []; for (let t = t0; t <= bars[bars.length - 1][0]; t += 30) blocks.push(t);
  bSel.innerHTML = blocks.map(t => `<option value="${t}">${flowClock(t)}–${flowClock(t + 30)}</option>`).join(""); if (blocks.includes(+wantB)) bSel.value = wantB;
  const rng = a => Math.max(...a.map(b => b[2])) - Math.min(...a.map(b => b[3])), p = volProfile(bars, flowNiceStep(rng(bars))), prevS = ss[i - 1], prev = prevS ? volProfile(prevS.bars, flowNiceStep(rng(prevS.bars))) : null;
  if (!p) { out.innerHTML = '<div class="verdict no">Esa sesión no trae volumen.</div>'; return; }
  const a = flowAuction(bars, prev), d = flowDelta(bars, 30, s.flow), fp = flowFootprint(bars, +bSel.value, 30, 5, 24, s.flow), anyReal = d.some(x => x.real), n = x => m2(x), box = (t, v, c) => `<div><small>${t}</small><b class="${c || ""}" style="font-size:15px">${v}</b></div>`;
  const prof = p.rows.map((r, k) => { const inVa = k >= p.a && k <= p.b, isPoc = k === p.pi, mark = isPoc ? "POC" : k === p.a ? "VAH" : k === p.b ? "VAL" : "";
    return `<div style="display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 13px;min-height:13px;font-size:10.5px;line-height:1"><span class="${isPoc ? "am" : inVa ? "" : "dim"}" style="flex:0 0 62px;text-align:right;font-variant-numeric:tabular-nums">${r.price.toLocaleString("en-US")}</span><span style="flex:1 1 0;min-width:0"><span style="display:block;height:9px;width:${Math.max(1, Math.round(100 * r.vol / p.max))}%;background:${isPoc ? "var(--gold)" : inVa ? "var(--amber)" : "var(--line)"};opacity:${isPoc ? 1 : inVa ? 0.6 : 1}"></span></span><span class="am" style="flex:0 0 28px">${mark}</span></div>`; }).join("");
  const dmax = Math.max(1, ...d.map(x => Math.abs(x.delta)));
  out.innerHTML = `<div class="grid fill" style="margin-top:10px;align-items:stretch">
   <div class="box" style="flex:1 1 300px;min-width:0;display:flex;flex-direction:column"><h3 style="margin-top:0">Perfil de volumen · ${s.date}</h3><p class="dim" style="font-size:12.5px;margin:0 0 6px">Escalones de ${p.step} puntos · dorado el POC, ámbar el área de valor (70 %)</p><div style="flex:1 1 auto;display:flex;flex-direction:column">${prof}</div></div>
   <div class="box" style="flex:2 1 380px;min-width:0"><h3 style="margin-top:0">Subasta (Auction Market Theory)</h3>
    <div class="out fill" style="margin-top:0">${box("POC", n(p.poc), "am")}${box("Área de valor", `${n(p.val)} – ${n(p.vah)}`)}${box("VWAP de la sesión", n(a.vwap))}${box("Tipo de día", a.type)}${box("Balance inicial (1.ª hora)", `${n(a.ibL)} – ${n(a.ibH)} · ${n(a.ibR)} pts`)}${box("Extensión del balance", `+${n(a.extUp)} / −${n(a.extDn)} pts`)}${box("Rango de la sesión", n(a.range) + " pts")}${prev ? box("Abrió", a.openVs) + box("Cerró", a.closeVs, a.closeVs.startsWith("por encima") ? "up" : a.closeVs.startsWith("por debajo") ? "down" : "") + box(`Valor previo · ${prevS.date}`, `${n(prev.val)} – ${n(prev.vah)}`) : ""}</div>
    <h3>Delta ${anyReal ? "" : "estimado "}cada 30 minutos</h3>
    <div class="tw"><table><thead><tr><th>Tramo</th><th>Precio</th><th>Delta${anyReal ? "" : " est."}</th><th>Acumulado</th><th></th></tr></thead><tbody>${d.map(x => `<tr><td>${flowClock(x.start)}</td><td class="${x.move > 0 ? "up" : x.move < 0 ? "down" : ""}">${x.move > 0 ? "+" : x.move < 0 ? "−" : ""}${n(Math.abs(x.move))}</td><td class="${x.delta > 0 ? "up" : "down"}"><span style="display:inline-block;height:8px;width:${Math.round(44 * Math.abs(x.delta) / dmax)}px;background:currentColor;margin-right:5px;vertical-align:middle"></span>${x.delta > 0 ? "+" : "−"}${flowK(Math.abs(x.delta))}</td><td class="${x.cum > 0 ? "up" : "down"}">${x.cum > 0 ? "+" : "−"}${flowK(Math.abs(x.cum))}</td><td>${anyReal ? `<span class="tag${x.real ? "" : " lock"}">${x.real === x.n ? "real" : x.real ? `real ${x.real} de ${x.n} min` : "estimado"}</span> ` : ""}${x.diverge ? '<span class="tag" style="white-space:normal">precio y delta opuestos</span>' : ""}</td></tr>`).join("")}</tbody></table></div></div></div>
  ${fp ? `<h3>Footprint ${fp.real ? "real" : fp.mixed ? "mixto (columnas reales y estimadas)" : "estimado"} · ${flowClock(+bSel.value)}–${flowClock(+bSel.value + 30)} · velas de 5 minutos, escalones de ${fp.step} puntos</h3>
  <div class="tw"><table style="font-size:11.5px"><thead><tr><th>Precio</th>${fp.cols.map(c => `<th class="${c.close > c.open ? "up" : c.close < c.open ? "down" : ""}" title="${c.prov === "real" ? "Columna real: operaciones descargadas" : "Columna estimada a partir de velas"}">${flowClock(c.start)}${fp.mixed ? (c.prov === "real" ? " ●" : " ≈") : ""}</th>`).join("")}</tr></thead><tbody>${fp.prices.map((pr, r) => `<tr><td>${pr.toLocaleString("en-US")}</td>${fp.cols.map(c => { const x = c.cells[r]; if (!x) return "<td></td>"; const big = x[1] >= 3 * x[0] ? "up" : x[0] >= 3 * x[1] ? "down" : ""; return `<td class="${big}" style="white-space:nowrap${big ? ";font-weight:700" : ""}">${flowK(x[0])} × ${flowK(x[1])}</td>`; }).join("")}</tr>`).join("")}<tr><td><b>Delta</b></td>${fp.cols.map(c => `<td class="${c.buy >= c.sell ? "up" : "down"}"><b>${c.buy >= c.sell ? "+" : "−"}${flowK(Math.abs(c.buy - c.sell))}</b></td>`).join("")}</tr></tbody></table></div>
  <p class="dim" style="font-size:12.5px">Cada celda es <b>ventas × compras</b> ${fp.real ? "agresivas" : "estimadas"} en ese escalón.${fp.mixed ? " Tramo mixto: las columnas con ● son reales (operaciones descargadas) y las que llevan ≈ son estimadas a partir de velas; no se comparan celda a celda." : ""} En verde o rojo y en negrita, donde un lado triplica al otro (imbalance).${fp.real ? " Construido con cada operación de CME que descargaste; las que no traen lado conocido no se cuentan." : " Un footprint real se construye con cada operación de la cinta; este reparte el volumen del minuto, así que enseña la forma, no el dato exacto."}</p>` : ""}`;
  store.set("nq2.flow", { fam, date: s.date });
}
function gammaRender() {
  const o = $("#g-out"); if (!o) return;
  const num = id => { const v = parseFloat(String($("#g-" + id).value).replace(/,/g, "")); return isFinite(v) && v > 0 ? v : null; };
  const g = { unit: $("#g-unit").value, zero: num("zero"), call: num("call"), put: num("put") }, was = store.get("nq2.gamma", {}); g.day = ["unit", "zero", "call", "put"].some(k => (was[k] || null) !== (g[k] || null)) ? new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" }) : was.day; store.set("nq2.gamma", g);
  const L = gammaLevels(g, MARKET.ratio), last = +MARKET.last || 0;
  o.innerHTML = L.length ? `<div class="out fill">${L.map(l => `<div><small>${l.name} en NQ</small><b>${m2(l.price)}</b><small class="${l.price > last ? "up" : "down"}">${last ? (l.price > last ? "+" : "−") + m2(Math.abs(l.price - last)) + " pts del cierre" : ""}</small></div>`).join("")}${g.zero && last ? `<div><small>Cierre frente a zero gamma</small><b style="font-size:15px">${last >= L[0].price ? "Por encima · gamma positiva" : "Por debajo · gamma negativa"}</b></div>` : ""}</div>${g.unit === "QQQ" ? `<p class="dim" style="font-size:12.5px">Convertido con la razón NQ/QQQ del último cierre (${MARKET.ratio}). La razón se mueve durante el día: cuenta con unos 30 puntos de margen.</p>` : ""}` : '<p class="dim">Escribe al menos un nivel para verlo convertido.</p>';
  const lv = $("#lv-box"); if (lv && typeof levelsHtml === "function") lv.innerHTML = levelsHtml(MARKET, flowExtraLevels());
}
function flowWire() {
  if (!$("#fl-form")) return;
  const st = store.get("nq2.flow", {}); if (st.fam === "ES") $("#fl-fam").value = "ES";
  flowRender(); if (st.date && [...$("#fl-date").options].some(o => o.value === st.date)) { $("#fl-date").value = st.date; flowRender(); }
  $("#fl-form").addEventListener("change", flowRender); $("#g-form").addEventListener("input", gammaRender); gammaRender();
}
