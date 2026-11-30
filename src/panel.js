/* ============ PANEL: todas las herramientas en una pantalla ============
   Cada widget dice de dónde sale su dato y de cuándo es. Nada aquí es una señal: son datos, cuentas y enlaces. */

// Estado de la sesión de futuros de CME en hora de Nueva York. No conoce festivos.
function sessionInfo(now) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).formatToParts(now).map(x => [x.type, x.value]));
  const d = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), m = (+p.hour % 24) * 60 + +p.minute, w = d * 1440 + m, WEEK = 10080;
  const ev = [];
  for (let k = 1; k <= 5; k++) ev.push([k * 1440 + 570, "apertura de la sesión regular (9:30)"], [k * 1440 + 960, "cierre de la sesión regular (16:00)"], [k * 1440 + 1020, k === 5 ? "cierre semanal (17:00)" : "pausa diaria (17:00)"]);
  for (let k = 0; k <= 4; k++) ev.push([k * 1440 + 1080, "reapertura de Globex (18:00)"]);
  const next = ev.map(([t, l]) => [t > w ? t : t + WEEK, l]).sort((a, b) => a[0] - b[0])[0];
  const open = w >= 1080 && w < 5 * 1440 + 1020, pause = open && d >= 1 && m >= 1020 && m < 1080;
  const state = !open ? "Mercado cerrado (fin de semana)" : pause ? "Pausa diaria (17:00–18:00)" : d >= 1 && d <= 5 && m >= 570 && m < 960 ? "Sesión regular" : "Globex (fuera de la sesión regular)";
  return { state, rth: state === "Sesión regular", hms: `${p.hour}:${p.minute}:${p.second}`, next: next[1], mins: next[0] - w - (+p.second ? 1 : 0), secs: (60 - +p.second) % 60 };
}
// Pivotes clásicos de piso con máximo, mínimo y cierre de una vela diaria, redondeados al tick de NQ (0.25).
function pivots(h, l, c) { const t = x => Math.round(x * 4) / 4, P = (h + l + c) / 3; return { R2: t(P + h - l), R1: t(2 * P - l), P: t(P), S1: t(2 * P - h), S2: t(P - h + l) }; }
(() => { const v = pivots(110, 90, 100), s = t => sessionInfo(new Date(t));
  console.assert(v.P === 100 && v.R1 === 110 && v.S1 === 90 && v.R2 === 120 && v.S2 === 80, "pivots");
  console.assert(s("2026-12-01T15:00:00Z").rth && s("2026-12-01T15:00:00Z").mins === 360, "sesión regular, 6 h al cierre");
  console.assert(s("2026-12-01T22:30:00Z").state.startsWith("Pausa") && s("2026-12-05T12:00:00Z").state.startsWith("Mercado cerrado") && s("2026-12-06T23:30:00Z").state.startsWith("Globex"), "estados");
  console.assert(s("2026-07-01T13:30:00Z").rth && !s("2026-07-01T13:29:00Z").rth, "horario de verano"); })();

const P_NY = { timeZone: "America/New_York", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false };
const pWhen = t => { const d = new Date(t); return isNaN(d) ? "—" : d.toLocaleString("es-MX", P_NY); };
const pAge = t => { const m = (Date.now() - new Date(t).getTime()) / 60000; return !isFinite(m) ? "sin fecha" : m < 90 ? `hace ${Math.max(0, Math.round(m))} min` : m < 2880 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} días`; };
const pDur = m => m >= 1440 ? `${Math.floor(m / 1440)} d ${Math.floor(m % 1440 / 60)} h` : m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
const pNum = id => { const v = parseFloat(String($("#" + id).value).replace(/,/g, "")); return isFinite(v) ? v : 0; };
const pBox = (title, body, src) => `<section class="box"><h3>${title}</h3>${body}${src ? `<p class="dim" style="font-size:11.5px;margin:8px 0 0">${src}</p>` : ""}</section>`;

function pClock() {
  const s = sessionInfo(new Date()), c = conditions(new Date(), CAL, {}), ev = (CAL.events || []).map(e => [new Date(e.d).getTime() - Date.now(), e]).filter(x => x[0] > 0).sort((a, b) => a[0] - b[0])[0];
  return `<div class="out" style="margin-top:0"><div><small>Hora de Nueva York</small><b>${s.hms}</b></div><div><small>Estado</small><b style="font-size:13px" class="${s.rth ? "up" : "am"}">${s.state}</b></div>
  <div><small>Falta para: ${s.next}</small><b>${pDur(s.mins)}</b></div>${s.rth ? `<div><small>Fase</small><b style="font-size:13px">${c.phase}</b></div>` : ""}
  <div><small>Próxima noticia fuerte</small><b style="font-size:13px">${ev ? `${esc(ev[1].t)} · en ${pDur(Math.ceil(ev[0] / 60000))}` : "ninguna pendiente esta semana"}</b></div></div>`;
}
function pMarket() {
  const M = MARKET; if (!M.last) return '<p class="dim">Sin datos de mercado.</p>';
  const b = (t, v) => `<div><small>${t}</small><b>${v}</b></div>`;
  return `<div class="out" style="margin-top:0">${b("Cierre", m2(M.last))}${b("Máximo", m2(M.high))}${b("Mínimo", m2(M.low))}${b("Rango del día", m2(M.high - M.low))}${b("Rango medio 14 días", M.atr14)}${b("Razón NQ/QQQ", M.ratio)}</div>`;
}
function pLevels() {
  const M = MARKET; if (!M.last) return '<p class="dim">Sin datos de mercado.</p>';
  const px = store.get("nq2.panel", {}).px || 0, v = pivots(M.high, M.low, M.last);
  const rows = [["R2", v.R2], ["R1", v.R1], ["Máximo", M.high], ["Pivote", v.P], ["Cierre", M.last], ["S1", v.S1], ["Mínimo", M.low], ["S2", v.S2]].sort((a, b) => b[1] - a[1]);
  if (px > 0) rows.splice(rows.findIndex(r => r[1] < px) < 0 ? rows.length : rows.findIndex(r => r[1] < px), 0, ["► Tu precio", px, 1]);
  return `<form class="calc" onsubmit="return false"><label>Precio que ves ahora (opcional)<input id="p-px" inputmode="decimal" value="${px || ""}" placeholder="p. ej. ${M.last}"></label></form>
  <div class="tw"><table><tr><th>Nivel</th><th>Precio</th>${px > 0 ? "<th>Distancia</th>" : ""}</tr>${rows.map(r => `<tr${r[2] ? ' style="color:var(--amber)"' : ""}><td>${r[0]}</td><td>${m2(r[1])}</td>${px > 0 ? `<td>${r[2] ? "" : (r[1] - px > 0 ? "+" : "") + m2(r[1] - px) + " pts"}</td>` : ""}</tr>`).join("")}</table></div>`;
}
function pGamma() {
  const g = store.get("nq2.gex", {}), px = store.get("nq2.panel", {}).px || 0, today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" }), old = g.day && g.day !== today;
  const inp = (k, l) => `<label>${l}<input id="g-${k}" inputmode="decimal" value="${g[k] || ""}"></label>`;
  let out = "";
  if (g.zero > 0) { const ref = px || 0;
    out = `<div class="out">${ref ? `<div><small>Régimen según tu precio</small><b style="font-size:13px" class="${ref >= g.zero ? "up" : "down"}">${ref >= g.zero ? "Sobre zero gamma: rango" : "Bajo zero gamma: tendencia"}</b></div><div><small>Distancia a zero gamma</small><b>${m2(ref - g.zero)}</b></div>` : ""}${g.pos > 0 && ref ? `<div><small>Al nodo positivo</small><b>${m2(g.pos - ref)}</b></div>` : ""}${g.neg > 0 && ref ? `<div><small>Al nodo negativo</small><b>${m2(g.neg - ref)}</b></div>` : ""}</div>${ref ? "" : '<p class="dim">Escribe el precio que ves en el widget de niveles para medir distancias.</p>'}`; }
  return `<form class="calc" onsubmit="return false">${inp("zero", "Zero gamma")}${inp("pos", "Mayor nodo positivo")}${inp("neg", "Mayor nodo negativo")}</form>${old ? `<div class="verdict no">Estos niveles son del ${esc(g.day)}. La gamma cambia cada día: vuelve a copiarlos del directo.</div>` : ""}${out}`;
}
function pRisk() {
  const r = store.get("nq2.risk", { c: "MNQ", usd: 100, pts: 20 }), val = r.c === "NQ" ? 20 : 2, per = r.pts * val, n = per > 0 ? Math.floor(r.usd / per) : 0;
  return `<form class="calc" onsubmit="return false"><label>Contrato<select id="r-c"><option ${r.c === "MNQ" ? "selected" : ""}>MNQ</option><option ${r.c === "NQ" ? "selected" : ""}>NQ</option></select></label>
  <label>Riesgo máximo ($)<input id="r-usd" inputmode="decimal" value="${r.usd}"></label><label>Stop (puntos)<input id="r-pts" inputmode="decimal" value="${r.pts}"></label></form>
  <div class="out"><div><small>Riesgo por contrato</small><b>$${m2(per)}</b></div><div><small>Contratos que caben</small><b>${n}</b></div><div><small>Riesgo total</small><b>$${m2(n * per)}</b></div></div>
  ${n === 0 && per > 0 ? `<p class="dim">Con ese stop no cabe ni un contrato dentro de tu riesgo${r.c === "NQ" ? "; prueba con MNQ" : ""}.</p>` : ""}`;
}
function pNews() {
  const a = (NEWS.articles || []).filter(x => /^https:\/\//.test(x.url)).slice(0, 6); // solo enlaces https: nunca javascript:
  return a.length ? `<ul style="margin:0;padding-left:18px">${a.map(x => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a> <span class="dim">· ${pWhen(x.publishedAt)}</span></li>`).join("")}</ul>` : '<p class="dim">Sin titulares.</p>';
}
function pAlerts() {
  const a = (ALERTS.alerts || []).slice(-8).reverse();
  return a.length ? `<div class="tw"><table><tr><th>Hora NY</th><th>Lado</th><th>Precio</th><th>Volumen</th></tr>${a.map(x => `<tr><td style="white-space:nowrap">${pWhen(x.time)}</td><td>${esc(x.side)}</td><td>${m2(+x.price)}</td><td>${esc(x.volume)}</td></tr>`).join("")}</table></div>`
    : '<p class="dim">Tu bot todavía no ha guardado ninguna alerta. Envíale desde el chat autorizado un mensaje como <code>NQ price=27100.25 side=bid volume=120</code>.</p>';
}
function pVideos() {
  const v = (FEED.videos || []).filter(x => /^[\w-]{11}$/.test(x.id)).slice(0, 6);
  return v.length ? `<ul style="margin:0;padding-left:18px">${v.map(x => `<li><a href="${yt(x.id)}" target="_blank" rel="noopener">${esc(x.t)}</a> <span class="dim">· ${esc(x.src)} · ${esc(x.d)}</span></li>`).join("")}</ul>` : '<p class="dim">Sin videos nuevos.</p>';
}
// Qué fuente está al día y cuál falta por configurar
function pStatus() {
  const liveOk = LIVE.updatedAt && Date.now() - Date.parse(LIVE.updatedAt) < 2 * 3600e3;
  const row = (n, ok, det) => `<tr><td>${n}</td><td>${ok === true ? '<b class="up">al día</b>' : ok === null ? '<b class="am">limitado</b>' : '<b class="down">falta</b>'}</td><td>${det}</td></tr>`;
  return `<div class="tw"><table><tr><th>Fuente</th><th>Estado</th><th>Detalle</th></tr>
  ${row("Precio NQ", null, `Cierre diario del ${esc(MARKET.date || "—")}. No es tiempo real: el precio en vivo lo escribes tú.`)}
  ${row("Calendario económico", !!CAL.date, CAL.date ? `Revisado el ${esc(CAL.date)}.` : "Sin datos.")}
  ${row("Titulares de la Reserva Federal", !!NEWS.updatedAt, NEWS.updatedAt ? `Actualizado ${pAge(NEWS.updatedAt)}. Solo política monetaria.` : "Sin datos.")}
  ${row("Directos del canal", liveOk ? true : false, liveOk ? `Verificado ${pAge(LIVE.updatedAt)}.` : "Sin verificar: falta el secreto YOUTUBE_API_KEY o la última consulta falló.")}
  ${row("Alertas de tu bot", ALERTS.updatedAt ? ((ALERTS.alerts || []).length ? true : null) : false, ALERTS.updatedAt ? `Consultado ${pAge(ALERTS.updatedAt)}; ${(ALERTS.alerts || []).length} alertas guardadas.` : "Falta configurar el bot.")}
  ${row("Gamma (GEX)", false, "No hay fuente gratuita con permiso de publicación. Copia los tres niveles del directo en su widget.")}
  ${row("Libro, heatmap, delta y CVD", false, "Solo existen en plataformas con datos de CME de pago. Se ven en el directo (F5).")}</table></div>`;
}
const P_CHART = { "OANDA:NAS100USD": "Nasdaq 100 · CFD de OANDA (casi 24 h)", "NASDAQ:QQQ": "QQQ · ETF (solo horario de bolsa)" };
function pChart() {
  const s = store.get("nq2.chart", "OANDA:NAS100USD");
  return `<form class="calc" onsubmit="return false"><label>Instrumento<select id="c-sym">${Object.entries(P_CHART).map(([k, v]) => `<option value="${k}" ${k === s ? "selected" : ""}>${v}</option>`).join("")}</select></label><label>&nbsp;<button type="button" id="c-load" style="padding:7px 8px;border:1px solid var(--amber);background:var(--panel2);cursor:pointer">Cargar gráfico en vivo</button></label></form><div id="c-frame"></div>`;
}

function panel() {
  const grid = 'style="display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));align-items:start"';
  $("#app").innerHTML = `<h1>Panel · todo en una pantalla</h1>
  <p class="dim">Cada cuadro dice de dónde sale su dato y de cuándo es. Aquí no hay señales: son datos, cuentas y enlaces para que no tengas que saltar entre pestañas. Lo que ninguna fuente gratuita da (precio en vivo, gamma, libro) lo escribes tú desde el directo o tu plataforma.</p>
  ${pBox("Reloj de la sesión", '<div id="p-clock"></div>', "Calculado en tu navegador con la hora de Nueva York. Horario de CME: no conoce festivos ni cierres anticipados.")}
  <div ${grid} style="margin-top:8px">
  ${pBox("Último cierre de NQ", '<div id="p-mkt"></div>', `Serie diaria de Yahoo (NQ=F) del ${esc(MARKET.date || "—")}. No es tiempo real ni el settlement oficial de CME.`)}
  ${pBox("Niveles de referencia", '<div id="p-lv"></div>', `Pivotes clásicos calculados con la vela diaria del ${esc(MARKET.date || "—")}: P = (máx + mín + cierre) / 3.`)}
  ${pBox("Gamma · la copias del directo", '<div id="p-gex"></div>', "Los tres números salen del panel de gamma del directo (F5). Se guardan solo en este navegador.")}
  ${pBox("Contratos por riesgo", '<div id="p-risk"></div>', 'Cuenta: riesgo ÷ (puntos × valor del punto). MNQ $2 por punto, NQ $20. Con comisiones y promedio de entradas: <a href="#tpsl">F4</a>.')}
  ${pBox("Noticias de alto impacto", `<div id="cal">${calHtml(5)}</div>`, "Calendario semanal de Forex Factory, solo dólar y alto impacto.")}
  ${pBox("Reserva Federal", '<div id="p-news"></div>', "RSS oficiales del Board: política monetaria, discursos y testimonios.")}
  ${pBox("Directos del canal", `<div id="streams">${streamsHtml()}</div>`)}
  ${pBox("Alertas de tu bot", '<div id="p-al"></div>', "Mensajes que tu bot de Telegram recibió de los chats autorizados. Se muestran tal cual; no son recomendaciones.")}
  ${pBox("Videos nuevos", '<div id="p-vid"></div>', 'Canales y listas de la guía. Apuntes de cada uno en <a href="#biblioteca">F6</a>.')}
  ${pBox("Estado de las fuentes", '<div id="p-st"></div>', "Qué se actualiza solo y qué falta por configurar.")}
  </div>
  ${pBox("Gráfico en vivo", pChart(), "Gráfico incrustado de TradingView; se carga solo si pulsas el botón. No es el futuro NQ: los futuros de CME no están disponibles en el gráfico gratuito. Sirve para ver la forma del movimiento, no para leer precios de NQ.").replace('class="box"', 'class="box" style="margin-top:8px"')}`;
  const save = () => { const px = pNum("p-px"); store.set("nq2.panel", { px }); return px; };
  const draw = () => { $("#p-mkt").innerHTML = pMarket(); $("#p-news").innerHTML = pNews(); $("#p-al").innerHTML = pAlerts(); $("#p-vid").innerHTML = pVideos(); $("#p-st").innerHTML = pStatus(); };
  const lv = () => { $("#p-lv").innerHTML = pLevels(); $("#p-px").addEventListener("change", () => { save(); lv(); gex(); }); };
  const gex = () => { $("#p-gex").innerHTML = pGamma(); for (const k of ["zero", "pos", "neg"]) $("#g-" + k).addEventListener("change", () => {
    store.set("nq2.gex", { zero: pNum("g-zero"), pos: pNum("g-pos"), neg: pNum("g-neg"), day: new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" }) }); gex(); }); };
  const risk = () => { $("#p-risk").innerHTML = pRisk(); for (const k of ["c", "usd", "pts"]) $("#r-" + k).addEventListener("change", () => { store.set("nq2.risk", { c: $("#r-c").value, usd: Math.max(0, pNum("r-usd")), pts: Math.max(0, pNum("r-pts")) }); risk(); }); };
  draw(); lv(); gex(); risk();
  $("#c-load").addEventListener("click", () => { const s = $("#c-sym").value; if (!P_CHART[s]) return; store.set("nq2.chart", s);
    $("#c-frame").innerHTML = `<iframe title="Gráfico de ${esc(P_CHART[s])}" src="https://s.tradingview.com/widgetembed/?symbol=${encodeURIComponent(s)}&interval=5&theme=dark&style=1&locale=es&timezone=America%2FNew_York&hide_side_toolbar=1" style="width:100%;height:460px;border:1px solid var(--line);margin-top:10px" loading="lazy" referrerpolicy="no-referrer"></iframe>`; });
  const tick = () => { const el = $("#p-clock"); if (!el) return clearInterval(window.__pT); el.innerHTML = pClock(); };
  clearInterval(window.__pT); window.__pT = setInterval(tick, 1000); tick();
  // Refresca los datos al entrar y cada 5 minutos mientras el panel esté abierto
  const pull = () => { if (!$("#p-clock")) return clearInterval(window.__pR);
    const get = f => fetch("data/" + f + ".json", { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null);
    Promise.all(["market", "calendar", "news", "alerts", "streams", "feed"].map(get)).then(([m, c, n, a, s, f]) => { if (!$("#p-clock")) return;
      if (m && m.last) MARKET = m; if (c && c.events) CAL = c; if (n && n.articles) NEWS = n; if (a && a.alerts) ALERTS = a; if (s && s.videos) LIVE = s; if (f && f.videos) FEED = f;
      draw(); $("#cal").innerHTML = calHtml(5); $("#streams").innerHTML = streamsHtml(); if (document.activeElement.tagName !== "INPUT") { lv(); gex(); } }); };
  clearInterval(window.__pR); window.__pR = setInterval(pull, 300000); pull();
}
