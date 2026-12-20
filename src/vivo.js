/* ============ PANEL EN VIVO (F10): dónde está el precio, qué contexto hay y qué flujo se ve en el nivel ============
   Describe el flujo; el panel compartido emite alertas deterministas de las listas del usuario, solo lectura y sin ejecutar órdenes. */

// Velas de la sesión regular en curso; antes de las 9:30 (o con menos de cinco velas) usa las horas que haya.
function vivoBars(bars) {
  const last = bars[bars.length - 1]; if (!last) return { bars: [], rth: false };
  const r = bars.filter(b => b[0] >= 570 && b[0] < 960 && last.ts - b.ts < 8 * 3600000), rth = last[0] >= 570 && last[0] < 960 && r.length >= 5;
  return { bars: rth ? r : bars, rth };
}
// Valor, VWAP y extremos que se están formando ahora.
function vivoAuction(bars) {
  const s = vivoBars(bars); if (!s.bars.length) return null;
  const p = volProfile(s.bars, flowNiceStep(Math.max(...s.bars.map(b => b[2])) - Math.min(...s.bars.map(b => b[3])))), a = flowAuction(s.bars, null); if (!p) return null;
  return { rth: s.rth, from: s.bars[0][0], mins: s.bars.length, poc: p.poc, vah: p.vah, val: p.val, vwap: a.vwap, hi: a.hi, lo: a.lo, ibH: a.ibH, ibL: a.ibL, px: a.close };
}
// Niveles más cercanos por encima y por debajo. Los que caen en el mismo precio se juntan en una fila.
function vivoNear(levels, px, n = 4) {
  const m = new Map(); for (const l of levels) if (l.price > 0) { const k = Math.round(l.price * 4) / 4, x = m.get(k); if (x) x.name += " · " + l.name; else m.set(k, { name: l.name, price: k }); }
  const all = [...m.values()].map(l => ({ ...l, dist: l.price - px })).sort((a, b) => b.price - a.price);
  return [...all.filter(l => l.dist >= 0).slice(-n), ...all.filter(l => l.dist < 0).slice(0, n)];
}
// Ventas y compras agresivas cerca de un precio en los últimos «mins» minutos. fp: { minuto: { punto: [ventas, compras] } }.
function vivoAt(fp, price, near, now, mins = 5) {
  let sell = 0, buy = 0; for (const t in fp || {}) if (+t > now - mins * 60000) for (const p in fp[t]) if (+p >= Math.floor(price - near) && +p <= price + near) { sell += fp[t][p][0]; buy += fp[t][p][1]; }
  return { sell, buy };
}
// Footprint con cada operación recibida: columnas de «col» minutos, de la más antigua a la actual.
function vivoFootprint(fp, now, col = 5, n = 4, rows = 18) {
  const w = col * 60000, end = Math.floor(now / w) * w, cols = []; let hi = -Infinity, lo = Infinity;
  for (let i = n - 1; i >= 0; i--) { const c = { start: end - i * w, raw: new Map(), sell: 0, buy: 0 };
    for (let t = c.start; t < c.start + w; t += 60000) for (const p in (fp || {})[t] || {}) { const [s, b] = fp[t][p], x = c.raw.get(+p) || [0, 0]; x[0] += s; x[1] += b; c.raw.set(+p, x); c.sell += s; c.buy += b; hi = Math.max(hi, +p); lo = Math.min(lo, +p); }
    if (c.raw.size) cols.push(c); }
  if (!cols.length) return null;
  const nice = flowNiceStep(hi - lo + 1, rows), step = nice < 1 ? 1 : nice === 2.5 ? 5 : nice, prices = []; for (let k = Math.floor(hi / step); k >= Math.floor(lo / step); k--) prices.push(k);
  return { step, prices: prices.map(k => k * step), cols: cols.map(c => { const m = new Map(); for (const [p, v] of c.raw) { const k = Math.floor(p / step), x = m.get(k) || [0, 0]; x[0] += v[0]; x[1] += v[1]; m.set(k, x); } return { start: c.start, sell: c.sell, buy: c.buy, cells: prices.map(k => m.get(k) || null) }; }) };
}
// Pausa por noticias con los minutos que fijó el usuario. Un calendario de hace más de 36 horas no sirve para decir que no hay noticias.
function vivoNews(cal, now, pre, post) {
  const at = Date.parse(cal && cal.updatedAt); if (!(now - at < 36 * 3600000)) return { state: "viejo" };
  const ev = (cal.events || []).map(e => ({ t: e.t, f: e.f, p: e.p, mins: (Date.parse(e.d) - now) / 60000 })).filter(e => Number.isFinite(e.mins)).sort((a, b) => a.mins - b.mins);
  const hit = ev.find(e => e.mins <= pre && e.mins >= -post), next = ev.find(e => e.mins > 0) || null;
  return hit ? { state: "pausa", ev: hit, left: hit.mins + post } : { state: "libre", next };
}
// Puntos de stop que caben por contrato, con costes, si lo que queda por perder se reparte entre los intentos.
function vivoRoom(limit, lost, tries, val, cost) {
  const each = Math.max(0, limit - Math.max(0, lost)) / Math.max(1, Math.floor(tries) || 1);
  return { each, rows: [1, 2, 3].map(q => ({ q, pts: Math.max(0, Math.floor((each / q - cost) / val * 4) / 4) })) };
}
// Cuenta de una operación con los precios que escribe el usuario. Nada si stop y objetivo no quedan a lados contrarios del precio.
function vivoPlan(px, stop, target, qty, val, cost) {
  if (!(px > 0 && stop > 0 && target > 0 && qty > 0) || (stop - px) * (target - px) >= 0) return null;
  const r = Math.abs(px - stop), t = Math.abs(target - px), risk = (r * val + cost) * qty, gain = (t * val - cost) * qty;
  return { r, t, risk, gain, rr: gain / risk };
}

// El perpetuo cotiza a unos puntos de NQ: con el precio de la plataforma del usuario se pasa todo a la escala de NQ.
// Un precio a medio escribir o de otro instrumento (más de un 2 % de diferencia) no cuenta.
function vivoOffset(real, perp) { const d = real - perp; return perp > 0 && Math.abs(d) < perp * 0.02 ? Math.round(d * 4) / 4 : null; }
function vivoShift(bars, fp, off) {
  if (!off) return { bars, fp };
  const k = Math.round(off), f = {}; for (const t in fp || {}) { f[t] = {}; for (const p in fp[t]) f[t][+p + k] = fp[t][p]; }
  return { bars: bars.map(b => { const x = [b[0], b[1] + off, b[2] + off, b[3] + off, b[4] + off, b[5]]; x.ts = b.ts; return x; }), fp: f };
}
// Contratos enteros para CME; el perpetuo se negocia en fracciones y redondearlas daría cero.
const vivoN = v => (v > 0 && v < 10 && !Number.isInteger(v) ? String(+v.toPrecision(2)) : flowK(v));

const vivoCfg = () => ({ pre: 15, post: 15, near: 10, lost: 0, tries: 3, stop: "", target: "", real: "", ...store.get("nq2.vivo", {}) });
function vivoHtml() {
  const c = vivoCfg(), inp = (k, l) => `<label style="flex:1 1 130px;min-width:0">${l}<input data-vivo="${k}" inputmode="decimal" value="${esc(c[k])}"></label>`;
  return `<section id="vivo" hidden><h2>Panel en vivo</h2><div id="vivo-out"></div>
  <form class="calc" id="vivo-form" onsubmit="return false" style="margin-top:10px;display:flex;flex-wrap:wrap;align-items:flex-end"><span id="vivo-real" style="flex:1 1 130px;min-width:0">${inp("real", "NQ ahora en tu plataforma")}</span>${inp("pre", "Pausa antes de noticia (min)")}${inp("post", "Pausa después (min)")}${inp("near", "«En el nivel» a menos de (pts)")}${inp("lost", "Perdido hoy en tu cuenta ($)")}${inp("tries", "Intentos que te quedan")}${inp("stop", "Tu stop (precio)")}${inp("target", "Tu objetivo (precio)")}</form>
  <div id="vivo-risk"></div><p class="dim" style="font-size:12.5px">Describe lo que hay y hace cuentas con tus números. No avisa de entradas ni elige dirección: eso lo decides tú. Contrato, cantidad y comisión son los de «Orden simulada»; la pérdida máxima diaria, la de «Mi estrategia».</p></section>`;
}
function vivoRender() {
  const sec = document.getElementById("vivo"); if (!sec || !SIM) return; sec.hidden = !SIM.live; if (!SIM.live) return;
  const hl = SIM.feedSrc === "hl", adj = store.get("nq2.vivoOff", {}), nyDay = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" }), tuned = hl && adj.day === nyDay && adj.fam === SIM.fam, S = vivoShift(SIMLIVE.bars, SIM.flow && SIM.flow.fp, tuned ? adj.off : 0), a = vivoAuction(S.bars), out = document.getElementById("vivo-out"); if (!a) { out.innerHTML = '<p class="dim">Esperando velas con volumen…</p>'; return; }
  const c = vivoCfg(), now = Date.now(), n = k => Math.max(0, parseFloat(String(c[k]).replace(/,/g, "")) || 0), px = a.px, nq = SIM.fam !== "ES", near = n("near"), fp = S.fp, sg = v => (v > 0 ? "up" : v < 0 ? "down" : ""), box = (t, v, k, s) => `<div><small>${t}</small><b class="${k || ""}" style="font-size:15px">${v}</b>${s ? `<small>${s}</small>` : ""}</div>`;
  const g = store.get("nq2.gamma", {}), gl = nq ? gammaLevels(g, MARKET.ratio) : [], zero = gl.find(l => l.name === "Zero gamma"), today = nyDay;
  document.getElementById("vivo-real").hidden = !hl;
  const w = a.rth ? "de hoy" : "de las últimas horas", now5 = [["POC " + w, a.poc], ["VAH " + w, a.vah], ["VAL " + w, a.val], ["VWAP " + w, a.vwap], ["Máximo " + w, a.hi], ["Mínimo " + w, a.lo]].concat(a.rth && a.mins >= 60 ? [["Balance inicial alto", a.ibH], ["Balance inicial bajo", a.ibL]] : []).map(([name, price]) => ({ name, price }));
  const L = vivoNear(now5.concat(nq ? dayLevels(MARKET, flowExtraLevels()) : []), px), at = L.filter(l => Math.abs(l.dist) <= near), cfg = simCfg(), val = SIM_VAL[cfg.c] || 2, cost = cfg.fee + cfg.slip * 0.5 * val, nw = vivoNews(CAL, now, n("pre"), n("post")), f = vivoFootprint(fp, now), dur = m => (m >= 60 ? Math.floor(m / 60) + " h " : "") + Math.floor(m % 60) + " min";
  const news = nw.state === "viejo" ? box("Noticias", "Calendario sin actualizar", "down", "míralo en otra fuente") : nw.state === "pausa" ? box("Noticias · tu pausa", `${dur(Math.max(0, nw.left))} más`, "down", `${esc(nw.ev.t)} ${nw.ev.mins > 0 ? "en " + dur(nw.ev.mins) : "ya publicada"}`) : box("Noticias", nw.next ? "Faltan " + (nw.next.mins >= 1440 ? Math.floor(nw.next.mins / 1440) + " días" : dur(nw.next.mins)) : "Ninguna pendiente", nw.next && nw.next.mins < 60 ? "am" : "", nw.next ? `${esc(nw.next.t)}${nw.next.f ? " · previsión " + esc(nw.next.f) : ""}${nw.next.p ? " · anterior " + esc(nw.next.p) : ""}` : "esta semana, alto impacto USD");
  out.innerHTML = `${hl ? `<div class="verdict ${tuned ? "go" : "no"}" style="margin-bottom:8px"><b>Datos reales, pero no de CME:</b> es un perpetuo del ${nq ? "Nasdaq-100" : "S&P 500"}. Su volumen y su footprint no son los de ${SIM.fam}. ${tuned ? `Precios ajustados ${adj.off >= 0 ? "+" : "−"}${m2(Math.abs(adj.off))} pts con lo que escribiste a las ${esc(adj.at)}; repítelo de vez en cuando.` : `Escribe abajo el precio de ${SIM.fam} que ves en tu plataforma para que los niveles encajen.`}</div>` : ""}<div class="out fill" style="margin-top:0">${news}${box(`Valor ${w}`, px > a.vah ? "Por encima" : px < a.val ? "Por debajo" : "Dentro", "", `${m2(a.val)} – ${m2(a.vah)}`)}${box("Frente al VWAP", `${px >= a.vwap ? "+" : "−"}${m2(Math.abs(px - a.vwap))} pts`, sg(px - a.vwap))}${nq ? box("Gamma", !zero ? "Sin copiar" : px >= zero.price ? "Positiva" : "Negativa", zero ? "" : "dim", !zero ? "escríbela en F4" : g.day === today ? "copiada hoy" : `⚠ copiada ${g.day ? "el " + esc(g.day) : "otro día"}`) : ""}${box("Ahora mismo", at.length ? "En un nivel" : "Entre niveles", at.length ? "am" : "", at.length ? at.map(l => esc(l.name)).join(" · ") : "")}</div>
  <div class="simflow"><div class="tw"><table><thead><tr><th>Nivel</th><th>Precio</th><th>Distancia</th><th>${cfg.qty} ${esc(cfg.c)}</th><th title="Ventas × compras agresivas cerca del nivel en los últimos 5 minutos">V × C 5 min</th></tr></thead><tbody>${L.map((l, i) => { const v = vivoAt(fp, l.price, near, now), on = Math.abs(l.dist) <= near; return `${l.dist < 0 && (i === 0 || L[i - 1].dist >= 0) ? `<tr class="am" style="font-weight:700"><td>Precio</td><td>${m2(px)}</td><td></td><td></td><td></td></tr>` : ""}<tr${on ? ' style="background:var(--panel)"' : ""}><td>${on ? "● " : ""}${esc(l.name)}</td><td>${m2(l.price)}</td><td class="${sg(l.dist)}">${l.dist >= 0 ? "+" : "−"}${m2(Math.abs(l.dist))}</td><td>$${m2(Math.abs(l.dist) * val * cfg.qty)}</td><td>${v.sell + v.buy ? `${vivoN(v.sell)} × ${vivoN(v.buy)}` : "—"}</td></tr>`; }).join("")}</tbody></table></div>
  ${f ? `<div class="tw"><table><thead><tr><th>Footprint${hl ? " del perpetuo" : ""}</th>${f.cols.map(x => `<th>${simClock(simNyMin(x.start))}</th>`).join("")}</tr></thead><tbody>${f.prices.map((p, r) => `<tr><td${px >= p && px < p + f.step ? ' class="am" style="font-weight:700"' : ""}>${p.toLocaleString("en-US")}</td>${f.cols.map(x => { const v = x.cells[r]; if (!v) return "<td></td>"; const big = v[1] >= 3 * v[0] ? "up" : v[0] >= 3 * v[1] ? "down" : ""; return `<td class="${big}" style="white-space:nowrap${big ? ";font-weight:700" : ""}">${vivoN(v[0])} × ${vivoN(v[1])}</td>`; }).join("")}</tr>`).join("")}<tr><td><b>Delta</b></td>${f.cols.map(x => `<td class="${sg(x.buy - x.sell)}"><b>${x.buy >= x.sell ? "+" : "−"}${vivoN(Math.abs(x.buy - x.sell))}</b></td>`).join("")}</tr></tbody></table></div>` : '<p class="dim">El footprint empieza con la primera operación que llegue.</p>'}</div>
  <p class="dim" style="font-size:12.5px">V × C: ventas × compras agresivas cerca del nivel. Footprint: lo mismo por precio, desde que conectaste (${SIM.flow ? simClock(simNyMin(SIM.flow.since)) : "—"}), en velas de 5 minutos y escalones de ${f ? f.step : "—"} puntos; en negrita, donde un lado triplica al otro.${nq ? ` Niveles previos: cierre del ${esc(MARKET.date || "—")}.` : ""}</p>`;
  const lim = +stratGet().maxLoss || 0, R = vivoRoom(lim, n("lost"), n("tries"), val, cost), P = vivoPlan(px, n("stop"), n("target"), cfg.qty, val, cost), risk = document.getElementById("vivo-risk");
  risk.innerHTML = `<div class="out fill">${lim ? box("Puedes perder por intento", "$" + m2(R.each), R.each > 0 ? "" : "down", `máximo diario $${m2(lim)}`) + R.rows.map(r => box(`Stop máximo con ${r.q} ${esc(cfg.c)}`, r.pts > 0 ? m2(r.pts) + " pts" : "No cabe", r.pts > 0 ? "" : "down")).join("") : box("Pérdida máxima diaria", "Sin fijar", "down", "ponla en «Mi estrategia»")}${P ? box(`Tu stop · ${cfg.qty} ${esc(cfg.c)}`, `−$${m2(P.risk)}`, "down", `${m2(P.r)} pts con costes${lim && P.risk > R.each ? " · pasa de tu tope por intento" : ""}`) + box("Tu objetivo", `${P.gain >= 0 ? "+" : "−"}$${m2(Math.abs(P.gain))}`, sg(P.gain), `${m2(P.t)} pts · ${P.rr.toFixed(2)}R neto`) : n("stop") && n("target") ? box("Tu operación", "Revisa los precios", "down", "stop y objetivo van a lados contrarios del precio") : ""}</div>`;
}
document.addEventListener("input", e => { const k = e.target.dataset && e.target.dataset.vivo; if (k) { store.set("nq2.vivo", { ...store.get("nq2.vivo", {}), [k]: e.target.value }); if (k === "real" && SIM && SIM.live && SIMLIVE.bars.length) { const off = vivoOffset(parseFloat(e.target.value.replace(/,/g, "")), SIMLIVE.bars[SIMLIVE.bars.length - 1][4]), d = new Date(); if (off != null) store.set("nq2.vivoOff", { off, fam: SIM.fam, day: d.toLocaleDateString("en-CA", { timeZone: "America/New_York" }), at: d.toLocaleTimeString("es-MX", { timeZone: "America/New_York", hour12: false, hour: "2-digit", minute: "2-digit" }) }); } vivoRender(); } });
setInterval(() => { if (document.getElementById("vivo")) vivoRender(); }, 1000);
