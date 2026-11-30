/* ============ VISTAS NUEVAS: directo, promedio de entradas, nemotecnias ============ */
const selH = (id, l, opts) => `<label>${l}<select id="${id}">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></label>`;

function streamsHtml() {
  const list = (LIVE.videos && LIVE.videos.length ? LIVE.videos.map(v => [v.id, v.t, v.members ? 1 : 0, v.live]) : STREAM_SEEDS.map(s => [...s, true])).filter(v => /^[\w-]{11}$/.test(v[0]));
  const nq = v => /NQ|NDX|Nasdaq/i.test(v[1]);
  return `<div class="tw"><table><tr><th>Estado</th><th>Directo</th><th></th></tr>${[...list.filter(v => v[3] && nq(v)), ...list.filter(v => v[3] && !nq(v)), ...list.filter(v => !v[3] && nq(v)).slice(0, 3)].map(v => `<tr><td>${v[3] ? '<b class="up">EN VIVO</b>' : '<span class="dim">terminado</span>'}</td><td><a href="${yt(v[0])}" target="_blank" rel="noopener">${esc(v[1])}</a></td><td>${v[2] ? '<span class="tag lock">miembros</span>' : '<span class="tag">abierto</span>'}</td></tr>`).join("")}</table></div>
  <p class="dim">${LIVE.date ? "Lista revisada el " + esc(LIVE.date) + ". " : ""}Si un enlace ya terminó, los nuevos están en <a href="https://www.youtube.com/@ForexTrading-2023/streams" target="_blank" rel="noopener">la pestaña de directos del canal</a>.</p>`;
}

function gexHtml() {
  const g = GAMMA; if (!g || !g.at || !g.nq) return '<p class="dim">Todavía no hay dato.</p>';
  const pos = g.net >= 0, b = (t, v, c) => `<div><small>${t}</small><b class="${c || ""}">${v}</b></div>`;
  return `<div class="out">${b("Régimen", pos ? "Positiva (rango)" : "Negativa (tendencia)", pos ? "up" : "down")}${b("Zero gamma ≈ NQ", g.nq.zero ? m2(g.nq.zero) : "sin cruce cerca")}${b("Mayor nodo de calls ≈ NQ", m2(g.nq.callWall))}${b("Mayor nodo de puts ≈ NQ", m2(g.nq.putWall))}${b("GEX neto", g.net + " mil M$ por 1%")}</div>
  <p class="dim">Calculada el ${nyTime(g.at)} (hora de NY) con la cadena de opciones de QQQ: interés abierto del día anterior, volatilidad implícita con unos 15 minutos de retraso y cuatro vencimientos. Los niveles se pasan a NQ con la razón NQ/QQQ (${g.ratio}) y se redondean a 5 puntos. Es una estimación: no coincide con el panel del directo, que usa NDX y volumen del día. Si los dos difieren, manda el directo.</p>`;
}
function directo() {
  $("#app").innerHTML = `<h1>Leer un directo de Bookmap de NQ</h1>
  <p class="dim">Abre el directo en otra ventana y usa esta página al lado. Aquí no hay señales: tú describes lo que ves y la página te dice si eso cumple algún setup del playbook y dónde irían el stop y el objetivo según las reglas. Luego calculas los contratos en F4.</p>
  <h2>Directos del canal · la lista se actualiza sola</h2><div id="streams">${streamsHtml()}</div>
  <h2>Gamma estimada · gratis y con retraso</h2><div id="gex">${gexHtml()}</div>
  <h2>Noticias de alto impacto · antes de mirar el directo</h2><div id="cal">${calHtml(4)}</div>
  <h2>Qué es cada panel de la pantalla</h2>
  <div class="tw"><table><tr><th>Panel</th><th>Qué muestra</th><th>La pregunta que le haces</th></tr>${SCREEN.map(r => `<tr><td class="am" style="font-family:var(--mono)">${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("")}</table></div>
  <h2>Orden de lectura · 60 segundos</h2>
  <ol><li><b>Ubicación:</b> gráficos de la izquierda y líneas GEX. ¿Borde, nodo, o en medio?</li>
  <li><b>Contexto:</b> ¿el perfil de hoy es una campana (balance) o el valor se está moviendo (tendencia)?</li>
  <li><b>Liquidez:</b> en el mapa de calor, ¿hay una franja brillante cerca? ¿Crece, se va o aguanta?</li>
  <li><b>Agresión:</b> burbujas y CVD. ¿Quién ataca y el precio le hace caso?</li>
  <li><b>Reacción:</b> espera el reclaim, la ruptura de estructura o el retesteo débil.</li></ol>
  <h2>Comprobador de reglas</h2>
  <form class="calc" id="lv">
   ${selH("l-news", "¿Noticia fuerte en los próximos 15 min?", [["no", "No"], ["si", "Sí"]])}
   ${selH("l-ctx", "Contexto", [["balance", "Balance (rango)"], ["tendencia", "Tendencia, y voy a favor"], ["contra", "Tendencia, y voy en contra"]])}
   ${selH("l-loc", "Ubicación del precio", [["medio", "En medio, lejos de todo"], ["borde", "VAH, VAL o VWAP ±1/±2"], ["extremo", "Máximo o mínimo previo"], ["lvn", "Un LVN"], ["zona", "Zona ya defendida antes / nodo de gamma"]])}
   ${selH("l-ev", "Evento que acabas de ver", [["nada", "Ninguno especial"], ["stoprun", "Stop run (barrido rápido de un extremo)"], ["iceberg", "Iceberg / alerta Hidden Order"], ["sweep", "Sweep de varios niveles"]])}
   ${selH("l-liq", "La liquidez del nivel", [["aguanta", "Se queda y aguanta los golpes"], ["retira", "Se retiró antes del contacto"], ["rompe", "La cruzaron y el precio aceptó"], ["no", "No hay liquidez visible"]])}
   ${selH("l-resp", "La agresión y el precio", [["noavanza", "Burbujas grandes, el precio no avanza"], ["avanza", "Burbujas grandes, el precio avanza"], ["gira", "El precio ya giró"], ["debil", "Poca agresión"]])}
   ${selH("l-cvd", "CVD", [["acompana", "Acompaña al precio"], ["diverge", "Diverge del precio"], ["plano", "Plano"]])}
   ${selH("l-react", "¿Ya viste la reacción?", [["no", "Todavía no"], ["reclaim", "Reclaim del nivel"], ["estructura", "Ruptura de estructura menor"], ["retesteo", "Retesteo débil"]])}
  </form><div id="lvres"></div>
  <h2>Caso de estudio · ${CASE.when}</h2>
  <p class="dim">Lectura hecha sobre dos directos del canal (Bookmap de NQ y el panel de gamma). Sirve para ver el método aplicado; esos precios ya pasaron.</p>
  <div class="tw"><table>${CASE.rows.map(r => `<tr><td class="am" style="font-family:var(--mono);white-space:nowrap">${r[0]}</td><td>${r[1]}</td></tr>`).join("")}</table></div>`;
  const upd = () => {
    const o = {}; for (const k of ["news", "ctx", "loc", "ev", "liq", "resp", "cvd", "react"]) o[k] = $("#l-" + k).value;
    const r = readLive(o);
    $("#lvres").innerHTML = r.ok ? `<div class="verdict go"><b>${r.t}</b> — ${r.e}<br>Stop según la regla: ${r.sl}<br>Objetivo según la regla: ${r.tp}<br>Antes de entrar: comprueba que el objetivo paga 1.5R o más y calcula los contratos.</div><div class="row"><button class="btn" data-go="tpsl">Calcular stop, objetivo y contratos →</button></div>`
      : `<div class="verdict no"><b>${r.t}</b> — ${r.w}</div>`;
  };
  $("#lv").addEventListener("input", upd); upd();
}

/* Promedio de entradas, dentro de la pestaña TP/SL */
function avgHtml() {
  const a = store.get("nq2.avg", { c: "MNQ", dir: "long", p1: MARKET.last || 27000, q1: 1, p2: 0, q2: 0, p3: 0, q3: 0, stop: (MARKET.last || 27000) - 15, budget: 200, next: 0, tp: 0 });
  const inp = (id, l, step) => `<label>${l}<input id="a-${id}" type="number" step="${step}" value="${a[id]}"></label>`;
  return `<h2>3 · Promediar entradas</h2>
  <p class="dim">Para cuando entras por partes. Calcula tu precio medio, el riesgo total contra el stop y cuántos contratos más caben. El tamaño se recorta solo según las condiciones del momento: hora de la sesión, noticias de alto impacto y régimen de gamma. Se recalcula cada 15 segundos. El precio lo escribes tú: la página no tiene cotización en vivo.</p>
  <form class="calc" id="avg">
   <label>Contrato<select id="a-c"><option value="MNQ" ${a.c === "MNQ" ? "selected" : ""}>MNQ · $2/pt</option><option value="NQ" ${a.c === "NQ" ? "selected" : ""}>NQ · $20/pt</option></select></label>
   <label>Dirección<select id="a-dir"><option value="long" ${a.dir === "long" ? "selected" : ""}>Largo</option><option value="short" ${a.dir === "short" ? "selected" : ""}>Corto</option></select></label>
   ${inp("p1", "Entrada 1 · precio", 0.25)}${inp("q1", "Entrada 1 · contratos", 1)}
   ${inp("p2", "Entrada 2 · precio", 0.25)}${inp("q2", "Entrada 2 · contratos", 1)}
   ${inp("p3", "Entrada 3 · precio", 0.25)}${inp("q3", "Entrada 3 · contratos", 1)}
   ${inp("stop", "Stop (el mismo para todas)", 0.25)}${inp("budget", "Riesgo máximo de la operación ($)", 10)}
   ${inp("next", "Precio donde piensas añadir (0 = no)", 0.25)}${inp("tp", "Objetivo (0 = ninguno)", 0.25)}
   <label>Régimen de gamma<select id="a-gamma"><option value="pos" ${a.gamma !== "neg" ? "selected" : ""}>Positivo (rango)</option><option value="neg" ${a.gamma === "neg" ? "selected" : ""}>Negativo (tendencia)</option></select></label>
   <label>Cómo añades<select id="a-mode"><option value="favor" ${!a.mode || a.mode === "favor" ? "selected" : ""}>A favor: el precio ya confirmó</option><option value="contra" ${a.mode === "contra" ? "selected" : ""}>En contra, estaba en mi plan</option><option value="sinplan" ${a.mode === "sinplan" ? "selected" : ""}>En contra, no lo tenía planeado</option></select></label>
  </form><h3>Condiciones ahora mismo</h3><div id="cond"></div><div id="avgres"></div>
  <ul><li><b>Añadir a favor</b> (el precio ya confirmó) sube tu precio medio pero la idea está funcionando. Es la forma sana de promediar.</li>
  <li><b>Añadir en contra</b> solo vale si estaba en el plan antes de entrar, el stop no se mueve y el riesgo total sigue dentro del presupuesto. Si no, es promediar una pérdida.</li>
  <li>El stop es uno solo y no se aleja para «dar espacio» a la nueva entrada.</li></ul>`;
}
function avgWire() {
  const upd = () => {
    const g = k => { const e = $("#a-" + k); return e.type === "number" ? parseFloat(e.value) || 0 : e.value; };
    const a = {}; for (const k of ["c", "dir", "p1", "q1", "p2", "q2", "p3", "q3", "stop", "budget", "next", "tp", "gamma", "mode"]) a[k] = g(k);
    store.set("nq2.avg", a);
    const cd = conditions(new Date(), CAL, a);
    $("#cond").innerHTML = `<div class="out"><div><small>Hora de Nueva York</small><b>${cd.hm}</b></div><div><small>Fase de la sesión</small><b style="font-size:13px">${cd.phase}</b></div><div><small>Factor de tamaño</small><b class="${cd.mult >= 1 ? "up" : cd.mult > 0 ? "am" : "down"}">× ${cd.mult.toFixed(2)}</b></div></div>${cd.reasons.length ? `<ul>${cd.reasons.map(x => `<li>${x[1]}</li>`).join("")}</ul>` : `<p class="dim">Sin recortes: sesión regular, sin noticias cerca.</p>`}`;
    const r = avgCalc({ c: a.c, dir: a.dir, fills: [{ p: a.p1, q: a.q1 }, { p: a.p2, q: a.q2 }, { p: a.p3, q: a.q3 }], stop: a.stop, budget: a.budget, next: a.next, tp: a.tp });
    if (r.err) { $("#avgres").innerHTML = `<div class="verdict no">${r.err}</div>`; return; }
    const over = r.left < 0, lines = [];
    if (over) lines.push(`Ya arriesgas $${m2(r.risk)}, más que tu máximo de $${m2(a.budget)}. No se añade: se reduce.`);
    else if (a.next > 0) { if (r.addErr) lines.push(r.addErr); else { const now = Math.floor(r.add * cd.mult); lines.push(now > 0 ? `En ${m2(a.next)} caben ${r.add} por riesgo; con las condiciones de ahora (× ${cd.mult.toFixed(2)}), <b>${now}</b> contrato${now > 1 ? "s" : ""}. Precio medio resultante: ${m2((r.avg * r.n + a.next * now) / (r.n + now))}.` : r.add > 0 ? `Por riesgo cabrían ${r.add}, pero con las condiciones de ahora no se añade.` : `En ${m2(a.next)} no cabe ni un contrato más sin pasarte del presupuesto.`); } }
    if (r.r != null) lines.push(r.r >= 1.5 ? `El objetivo paga ${r.r.toFixed(2)}R sobre el precio medio.` : `El objetivo paga solo ${r.r.toFixed(2)}R sobre el precio medio: por debajo de 1.5R.`);
    $("#avgres").innerHTML = `<div class="out"><div><small>Contratos</small><b class="am">${r.n}</b></div><div><small>Precio medio</small><b>${m2(r.avg)}</b></div>
      <div><small>Riesgo hasta el stop</small><b>${r.riskPts.toFixed(2)} pts</b></div><div><small>Riesgo total</small><b class="${over ? "down" : ""}">$${m2(r.risk)}</b></div>
      <div><small>Presupuesto libre</small><b class="${over ? "down" : "up"}">$${m2(r.left)}</b></div></div>${lines.length ? `<div class="verdict ${over ? "no" : "go"}">${lines.join("<br>")}</div>` : ""}`;
  };
  $("#avg").addEventListener("input", upd); upd();
  clearInterval(window.__avgT); window.__avgT = setInterval(() => { if ($("#avg") && $("#cond")) upd(); else clearInterval(window.__avgT); }, 15000);
}

function mnemoHtml() {
  return `<h2>Nemotecnias · una por lección</h2>${LEVELS.map(l => `<h3>${l.name}</h3><div class="tw"><table>${l.lessons.filter(x => MNEMO[x.id]).map(x => `<tr><td style="white-space:nowrap"><button class="btn ghost" style="padding:2px 8px" data-lesson="${x.id}">${x.t}</button></td><td>${MNEMO[x.id]}</td></tr>`).join("")}</table></div>`).join("")}`;
}
fetch("data/streams.json").then(r => r.ok ? r.json() : null).then(j => { if (j && j.videos) { LIVE = j; const el = $("#streams"); if (el) el.innerHTML = streamsHtml(); } }).catch(() => {});

/* Calendario de noticias de alto impacto (USD). Se actualiza solo; la hora se muestra en horario de Nueva York. */
function calHtml(max) {
  const now = Date.now(), ev = (CAL.events || []).filter(e => new Date(e.d).getTime() > now - 3600e3).slice(0, max || 8);
  if (!ev.length) return `<p class="dim">Sin noticias de alto impacto en dólares pendientes esta semana${CAL.date ? " (revisado el " + esc(CAL.date) + ")" : ""}.</p>`;
  const f = d => new Date(d).toLocaleString("es-MX", { timeZone: "America/New_York", weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
  const soon = ev.find(e => { const t = new Date(e.d).getTime() - now; return t > -900e3 && t < 3600e3; });
  return `${soon ? `<div class="verdict no"><b>Noticia fuerte en menos de una hora:</b> ${esc(soon.t)}. Regla del piso 4: no abrir operaciones nuevas hasta que pase y el libro vuelva a llenarse.</div>` : ""}
  <div class="tw"><table><tr><th>Hora de Nueva York</th><th>Noticia</th><th>Previsto</th><th>Anterior</th></tr>${ev.map(e => `<tr><td style="white-space:nowrap;font-family:var(--mono)">${esc(f(e.d))}</td><td>${esc(e.t)}</td><td>${esc(e.f || "—")}</td><td>${esc(e.p || "—")}</td></tr>`).join("")}</table></div>`;
}
/* Resúmenes de las clases de Chart Academy */
function academyHtml() {
  return ACADEMY_NOTES.map(c => `<details class="box" style="margin-bottom:8px"><summary style="cursor:pointer"><b class="am">${esc(c.t)}</b> · ${esc(c.who)} <span class="tag">${lvName(c.lv).split(" ·")[0]}</span></summary>
   <h3>El método, en corto</h3><ul>${c.resumen.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
   <h3>Lección por lección</h3>${c.lecciones.map(l => `<p style="margin:8px 0 2px"><a href="https://app.chartacademy.com/masterclasses/${c.id}/video/${l.id}" target="_blank" rel="noopener">Lección ${l.n}${l.t ? " · " + esc(l.t) : ""}</a></p><ul style="margin:0">${l.p.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`).join("")}</details>`).join("");
}
const refresh = () => { fetch("data/gamma.json").then(r => r.ok ? r.json() : null).then(j => { if (j && j.at) { GAMMA = j; const el = $("#gex"); if (el) el.innerHTML = gexHtml(); } }).catch(() => {});
  fetch("data/market.json").then(r => r.ok ? r.json() : null).then(j => { if (j && j.last) { MARKET = j; nav(); } }).catch(() => {}); };
setInterval(refresh, 300000); fetch("data/gamma.json").then(r => r.ok ? r.json() : null).then(j => { if (j && j.at) { GAMMA = j; const el = $("#gex"); if (el) el.innerHTML = gexHtml(); } }).catch(() => {});
fetch("data/calendar.json").then(r => r.ok ? r.json() : null).then(j => { if (j && j.events) { CAL = j; const el = $("#cal"); if (el) el.innerHTML = calHtml(); } }).catch(() => {});
