/* ---- Escáner de tus reglas: revisa las condiciones que tú escribes con los datos del puente local.
   Contrato vigente: alertas algorítmicas de las listas del usuario; solo lectura, sin ejecutar órdenes.
   El mismo archivo lo usan la página (#sim) y la extensión de Chrome (extension/), que lo copia al compilar. ---- */
const REG_MED = { precio: "Precio", vwap: "Precio − VWAP (puntos)", cvd: "CVD desde que conectaste", delta: "Delta del minuto", libro: "Desequilibrio del libro (%)", rvol: "Volumen relativo (minuto ÷ media de 20)", retC: "Retiradas en compra, último minuto (contratos)", retV: "Retiradas en venta, último minuto (contratos)", ice: "Posibles icebergs en 5 minutos", dMin: "Precio − mínimo de la sesión (puntos)", dMax: "Máximo de la sesión − precio (puntos)" };
const regEsc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const REG_OPS = { ">": "mayor que", ">=": "mayor o igual que", "<": "menor que", "<=": "menor o igual que" };
const regOp = op => op.replace(">=", "≥").replace("<=", "≤");
const regCmp = (op, x, v) => op === ">" ? x > v : op === ">=" ? x >= v : op === "<" ? x < v : x <= v;
// Solo pasan reglas completas: medida conocida, comparación conocida, valor numérico. Máximo 30.
// La plantilla vieja «icebergs > 4» se convierte sola en «icebergs ≥ 5», que es lo que quería decir.
function regNorm(list) {
  return (Array.isArray(list) ? list : []).filter(r => r && REG_MED[r.m] && typeof REG_OPS[r.op] === "string" && r.v !== "" && r.v != null && Number.isFinite(+r.v)).slice(0, 30)
    .map(r => ({ id: String(r.id || ""), lista: String(r.lista || "Mi lista").trim().slice(0, 30) || "Mi lista", nombre: String(r.nombre || "").trim().slice(0, 60), m: r.m, ...(r.gatillo===true?{gatillo:true}:{}), ...(r.obligatoria===false?{obligatoria:false}:{}), ...(r.id === "pl0" && r.op === ">" && +r.v === 4 ? { op: ">=", v: 5 } : { op: r.op, v: +r.v }) }));
}
// Cada regla: cumple (true), no cumple (false) o sin dato (null). Cada lista: cuántas se cumplen de cuántas.
function regEval(list, med, cfg) {
  const rows = regNorm(list).map(r => { const x = med ? med[r.m] : NaN, ok = Number.isFinite(x) ? regCmp(r.op, x, r.v) : null; return { ...r, x, ok }; });
  const listas = {};
  for (const r of rows) { const l = listas[r.lista] = listas[r.lista] || { si: 0, total: 0, sinDato: 0 }; l.total++; if (r.ok === true) l.si++; if (r.ok === null) l.sinDato++; }
  return { rows, listas, med, cfg };
}
// Medidas desde velas [minutoNY, o, h, l, c, v], flujo {cvd, mDelta} y libro {imb}. El VWAP arranca en la apertura de las 18:00 de Nueva York.
function regMedidas(bars, flow, book) {
  const b = Array.isArray(bars) && bars.length ? bars : null, px = b ? +b[b.length - 1][4] : NaN;
  let start = 0; if (b) for (let i = 1; i < b.length; i++) if (b[i][0] >= 1080 && b[i - 1][0] < 1080) start = i;
  let pv = 0, v = 0, lo = Infinity, hi = -Infinity; if (b) for (let i = start; i < b.length; i++) { const k = b[i], vol = +k[5] || 0; lo = Math.min(lo, +k[3]); hi = Math.max(hi, +k[2]); pv += (k[2] + k[3] + k[4]) / 3 * vol; v += vol; }
  return { precio: px, vwap: v > 0 ? px - pv / v : NaN, cvd: flow ? +flow.cvd : NaN, delta: flow ? +flow.mDelta : NaN, libro: book && Number.isFinite(+book.imb) ? 100 * book.imb : NaN, rvol: regRvol(b), retC: book ? +book.retC : NaN, retV: book ? +book.retV : NaN, ice: book ? +book.ice : NaN, dMin: px - lo, dMax: hi - px }; // dMin y dMax: qué tan cerca está el precio del extremo; sirven para escribir la entrada y su invalidación
}
// Volumen relativo corto: volumen del último minuto entre la media de los 20 anteriores (lección «Volumen relativo»).
function regRvol(b) { if (!b || b.length < 21) return NaN; const prev = b.slice(-21, -1), m = prev.reduce((a, k) => a + (+k[5] || 0), 0) / 20; return m > 0 ? (+b[b.length - 1][5] || 0) / m : NaN; }
const regNum = (x, m) => !Number.isFinite(x) ? "sin dato" : m === "libro" ? Math.round(x) + " %" : (Math.round(x * 100) / 100).toLocaleString("en-US");
// Plantillas de ejemplo: tres listas con su SL y TP. Los números son un punto de partida; cámbialos por los tuyos.
const REG_PTS = 25; // SL y TP por defecto, en puntos
const REG_PLANTILLAS = [
  ["Reversión en mínimo", "Posibles icebergs: 5 o más", "ice", ">=", 5], ["Reversión en mínimo", "Delta del minuto positivo", "delta", ">", 0], ["Reversión en mínimo", "A menos de 10 puntos del mínimo", "dMin", "<", 10],
  ["Continuación VWAP", "Precio sobre el VWAP", "vwap", ">", 0], ["Continuación VWAP", "CVD positivo", "cvd", ">", 0], ["Continuación VWAP", "Volumen relativo mayor que 1.5", "rvol", ">", 1.5],
  ["Agotamiento", "Delta del minuto mayor que 50", "delta", ">", 50], ["Agotamiento", "Libro por debajo de −15 %", "libro", "<", -15], ["Agotamiento", "Más de 100 puntos sobre el VWAP", "vwap", ">", 100],
].map(([lista, nombre, m, op, v], i) => ({ id: "pl" + i, lista, nombre, m, op, v }));
const REG_PLANTILLAS_CFG = { "Reversión en mínimo": { sl: 15, tp: 40, dir: 1 }, "Continuación VWAP": { sl: 20, tp: 50, dir: 1 }, "Agotamiento": { sl: 12, tp: 30, dir: -1 } };
// Añade las plantillas cuyas listas aún no tienes; tu SL y TP guardados mandan sobre los de ejemplo.
const regConPlantillas = list => { const cur = regNorm(list), hay = new Set(cur.map(r => r.lista)); return regNorm([...cur, ...REG_PLANTILLAS.filter(r => !hay.has(r.lista))]); };
const regCfgPlantillas = cfg => ({ ...REG_PLANTILLAS_CFG, ...(cfg || {}) });
// SL y TP de una lista, en puntos, y hacia dónde está el objetivo (1 arriba, −1 abajo). Lo que falte o no sea un número positivo vale 25.
const regObjetivo = (cfg,lista) => ['arriba','abajo'].includes(cfg?.[lista]?.objetivo)?cfg[lista].objetivo:null;
const regDireccion = objetivo => objetivo==='arriba'?'LONG':objetivo==='abajo'?'SHORT':null;
const regCfg = (cfg, lista) => { const c = (cfg && cfg[lista]) || {}, n = x => (Number.isFinite(+x) && +x > 0 ? +x : REG_PTS); return { sl: n(c.sl), tp: n(c.tp), dir: c.objetivo==='arriba'?1:c.objetivo==='abajo'?-1:+c.dir === -1 ? -1 : 1 }; };
const REG_BE_MODOS = ['SIN_BE','1R_NETO','TP1_TOCA','QUIEBRE_ESTRUCTURAL_VELA_CERRADA'];
const regBeModo = (cfg, lista) => REG_BE_MODOS.includes(cfg?.[lista]?.be_modo) ? cfg[lista].be_modo : 'SIN_BE';
const regNiveles = (precio, c) => ({ sl: precio - c.dir * c.sl, tp: precio + c.dir * c.tp });
// Pinta sin pisar lo que estás escribiendo: si el cursor está en un campo del resultado, espera.
function regPon(o, html) { const a = typeof document !== "undefined" && document.activeElement; if (a && o.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return; o.innerHTML = html; }
// Resultado: una caja por lista con el conteo y una fila por regla. Sin palabras de compra o venta: los nombres los pones tú.
// Sigue cada aviso desde que su lista pasa a cumplirse: la entrada queda fija y se mide cuántos puntos lleva hasta tocar SL o TP.
// G = regSegNuevo(). Devuelve true cuando se abre un aviso nuevo. Es una medición de tus reglas, no una orden ni una recomendación.
const regSegNuevo = () => ({ ab: {}, antes: {}, hist: [], t: 0 });
function regSeguir(G, res, t) {
  const p = res.med ? res.med.precio : NaN; let nuevo = false; G.t = t;
  for (const n of Object.keys(res.listas)) { const l = res.listas[n], llena = l.si === l.total, a = G.ab[n];
    if (a && !a.fin) { if (Number.isFinite(p)) { a.pts = a.dir * (p - a.entrada); a.fin = a.pts >= a.tpPts ? "TP" : -a.pts >= a.slPts ? "SL" : ""; if (a.fin) a.tFin = t; } }
    else if (llena && !G.antes[n] && Number.isFinite(p)) { const c = regCfg(res.cfg, n), nv = regNiveles(p, c); G.hist.push(G.ab[n] = { lista: n, lado:regDireccion(regObjetivo(res.cfg,n)), t, entrada: p, sl: nv.sl, tp: nv.tp, dir: c.dir, slPts: c.sl, tpPts: c.tp, pts: 0, fin: "" }); nuevo = true; }
    G.antes[n] = llena; }
  return nuevo;
}
const regPts = x => (x > 0 ? "+" : x < 0 ? "−" : "") + regNum(Math.abs(x));
// Historial de avisos (entrada, SL, TP y resultado): se guarda con tus reglas para que sobreviva a cerrar el panel.
// Une dos historiales sin repetir (mismo aviso = misma lista y misma hora), se queda con el que ya tiene resultado y conserva los 200 últimos.
function regAvisosUnir(a, b) {
  const m = new Map(), n = x => (Number.isFinite(+x) ? +x : 0);
  for (const x of [...(Array.isArray(b) ? b : []), ...(Array.isArray(a) ? a : [])]) { if (!x || !(+x.t > 0) || !Number.isFinite(+x.entrada)) continue;
    const y = { lado:["LONG","LARGO"].includes(x.lado)?"LONG":["SHORT","CORTO"].includes(x.lado)?"SHORT":null, lista: String(x.lista || "Mi lista").slice(0, 30), t: +x.t, entrada: +x.entrada, sl: n(x.sl), tp: n(x.tp), dir: +x.dir === -1 ? -1 : 1, slPts: n(x.slPts), tpPts: n(x.tpPts), pts: n(x.pts), fin: x.fin === "TP" || x.fin === "SL" ? x.fin : "", tFin: n(x.tFin) }, k = y.lista + "|" + y.t, z = m.get(k);
    if (!z || (!z.fin && y.fin)) m.set(k, y); }
  return [...m.values()].sort((p, q) => p.t - q.t).slice(-200);
}
const regDia = t => new Date(t).toLocaleDateString("en-CA"); // día de este equipo
const regFirma = G => G.hist.length + "|" + G.hist.filter(a => a.fin).length;
// Al abrir, o al llegar avisos de otro equipo: los de hoy entran al historial; los que seguían abiertos hace menos de 15 minutos se siguen midiendo.
function regSegSuma(G, avisos, ahora) {
  for (const a of regAvisosUnir(avisos, [])) if (regDia(a.t) === regDia(ahora) && !G.hist.some(h => h.lista === a.lista && h.t === a.t)) { G.hist.push(a); if (!a.fin && ahora - a.t < 900000 && !G.ab[a.lista]) { G.ab[a.lista] = a; G.antes[a.lista] = true; } }
  G.hist.sort((p, q) => p.t - q.t); return G;
}
// Combina dos copias de las reglas (este equipo y el perfil) lista por lista: gana la que se cambió más tarde (cfg[lista].t).
// Una lista borrada conserva su sello en cfg, así el borrado también viaja. En empate, o sin sello, manda b (el perfil).
// Enlace personal: nunca se incluye un cuaderno del usuario en el repositorio.
function regCuadernoUrl(valor) {
  try { const u = new URL(String(valor || '').trim()); return u.protocol === 'https:' && ['notebook.google.com', 'notebooklm.google.com'].includes(u.hostname) && !u.username && !u.password && !u.port ? u.href : ''; } catch { return ''; }
}
function regCuadernoHtml(valor) {
  const url = regCuadernoUrl(valor);
  return url ? `<a href="${regEsc(url)}" target="_blank" rel="noopener noreferrer">Abrir mi cuaderno</a>` : '<span>Sin enlace a tu cuaderno</span>';
}
function regContratoClave(tipo, simbolo) {
  if (!['NQ', 'MNQ', 'ES', 'MES'].includes(simbolo) || !['reglas', 'reglasCfg', 'avisos'].includes(tipo)) throw new Error('Contrato o tipo inválido');
  return 'nq2.' + tipo + '.' + simbolo;
}
function regMerge(a, b) {
  const A = regNorm(a && a.reglas), B = regNorm(b && b.reglas), ca = (a && a.cfg) || {}, cb = (b && b.cfg) || {}, out = { reglas: [], cfg: {} };
  for (const n of new Set([...B.map(r => r.lista), ...A.map(r => r.lista), ...Object.keys(cb), ...Object.keys(ca)])) {
    const sabe = (R, c) => !!c[n] || R.some(r => r.lista === n);
    let [R, c] = (+(ca[n] || {}).t || 0) > (+(cb[n] || {}).t || 0) ? [A, ca] : [B, cb]; if (!sabe(R, c)) [R, c] = R === A ? [B, cb] : [A, ca];
    out.reglas.push(...R.filter(r => r.lista === n)); if (c[n]) out.cfg[n] = c[n]; }
  out.reglas = regNorm(out.reglas); return out;
}
// El perfil lleva configuración propia; los avisos con precios no se suben. call = (función, cuerpo) => Promise.
function regPerfilSinFlujo(datos){return Object.fromEntries(Object.entries(datos||{}).filter(([k])=>!/^nq2\.(avisos|alertas|eventos)(?:\.|$)/.test(k)));}
async function regSync(call, code, local) {
  const r = await call("load_progress", { p_code: code }); if (!r || !r.data) throw new Error("perfil");
  const key = tipo => local.simbolo ? regContratoClave(tipo, local.simbolo) : 'nq2.' + tipo;
  const valor = tipo => r.data[key(tipo)] ?? (local.simbolo === 'MNQ' ? r.data['nq2.' + tipo] : undefined);
  const remoto = { reglas: regNorm(valor('reglas')), cfg: valor('reglasCfg') || {}, avisos: regAvisosUnir(valor('avisos'), []) }, m = { ...regMerge(local, remoto), avisos: regAvisosUnir(local.avisos, remoto.avisos) };
  const extra = {}; if ('cuaderno' in local) m.cuaderno = regCuadernoUrl(local.cuadernoEditado ? local.cuaderno : r.data['nq2.cuaderno']);
  if (local.solicitarDiario) m.journal = Array.isArray(r.data['nq2.journal']) ? r.data['nq2.journal'] : null;
  if (local.cuadernoEditado && m.cuaderno !== (r.data['nq2.cuaderno'] || '')) extra['nq2.cuaderno'] = m.cuaderno;
  if (Object.keys(extra).length || JSON.stringify([m.reglas, m.cfg]) !== JSON.stringify([remoto.reglas, remoto.cfg])) await call("save_progress", { p_code: code, p_data: regPerfilSinFlujo({ ...r.data, [key('reglas')]: m.reglas, [key('reglasCfg')]: m.cfg, ...extra }) });
  return m;
}
function regResultHtml(res, G) {
  const names = Object.keys(res.listas);
  if (!names.length) return '<p class="dim">Aún no tienes reglas. Escribe la primera abajo: por ejemplo «CVD &gt; 0» o «Precio &gt; 26,500».</p>';
  return names.map(n => { const l = res.listas[n],lado=regDireccion(regObjetivo(res.cfg,n)),etiqueta=lado?(lado==='LONG'?'LONG ↑':'SHORT ↓')+' · objetivo '+regObjetivo(res.cfg,n):'SIN DIRECCIÓN · elige arriba o abajo';
    return `<div class="reg-lista"><h3>${regEsc(n)} <span style="display:inline-block;max-width:100%;overflow-wrap:anywhere;background:#000;color:${lado==='LONG'?'#22c55e':lado==='SHORT'?'#f87171':'#ff9e1b'};font-size:12px">${etiqueta}</span> <span class="reg-cuenta">${l.si} de ${l.total} se cumplen${l.sinDato ? ` · ${l.sinDato} sin dato` : ""}</span></h3>${(() => { const c = regCfg(res.cfg, n), p = res.med ? res.med.precio : NaN, nv = regNiveles(p, c), campo = "display:flex;flex-direction:column;font-size:11px;flex:1 1 70px;min-width:0";
      return `<div class="reg-cfg" style="display:flex;flex-wrap:wrap;gap:6px;align-items:end;margin:4px 0"><label style="${campo}">SL (puntos)<input data-reg-cfg="sl" data-lista="${regEsc(n)}" inputmode="decimal" value="${c.sl}"></label><label style="${campo}">TP (puntos)<input data-reg-cfg="tp" data-lista="${regEsc(n)}" inputmode="decimal" value="${c.tp}"></label><label style="${campo}">Objetivo<select data-reg-cfg="objetivo" data-lista="${regEsc(n)}"><option value=""${!regObjetivo(res.cfg,n)?" selected":""}>Elige objetivo</option><option value="arriba"${regObjetivo(res.cfg,n)==="arriba"?" selected":""}>arriba</option><option value="abajo"${regObjetivo(res.cfg,n)==="abajo"?" selected":""}>abajo</option></select></label><label style="${campo}">BE (hipótesis)<select style="width:100%;max-width:100%" data-reg-be data-lista="${regEsc(n)}">${REG_BE_MODOS.map(m=>`<option${regBeModo(res.cfg,n)===m?" selected":""}>${m}</option>`).join("")}</select></label><button type="button" data-reg-reset="${regEsc(n)}">Restablecer</button></div>`; })()}<ul>${res.rows.filter(r => r.lista === n).map(r =>
      `<li class="${r.ok === true ? "reg-si" : r.ok === false ? "reg-no" : "reg-nd"}"><b aria-hidden="true">${r.ok === true ? "✓" : r.ok === false ? "✗" : "—"}</b> <span>${r.nombre ? regEsc(r.nombre) + " · " : ""}${regEsc(REG_MED[r.m])} ${regOp(r.op)} ${regNum(r.v, r.m)}</span> <small>ahora ${regNum(r.x, r.m)}</small> <button type="button" data-reg-del="${regEsc(r.id)}" aria-label="Borrar regla">×</button></li>`).join("")}</ul></div>`; }).join("");
}
function regFormHtml() {
  return `<form class="reg-form" data-reg-form><label>Lista<input name="lista" maxlength="30" placeholder="Mi lista"></label><label>Nombre (opcional)<input name="nombre" maxlength="60"></label><label>Objetivo de la lista<select name="objetivo" required><option value="">Elige arriba/abajo</option><option value="arriba">arriba</option><option value="abajo">abajo</option></select></label><label>Es el gatillo<input name="gatillo" type="checkbox"></label><label>Condición opcional<input name="opcional" type="checkbox"></label>
   <label>Medida<select name="m">${Object.entries(REG_MED).map(([k, t]) => `<option value="${k}">${regEsc(t)}</option>`).join("")}</select></label>
   <label>Comparación<select name="op">${Object.entries(REG_OPS).map(([k, t]) => `<option value="${regEsc(k)}">${t}</option>`).join("")}</select></label><label>Valor<input name="v" inputmode="decimal" required></label>
   <button type="submit" class="btn">Añadir regla</button> <button type="button" class="btn" data-reg-plantillas>Cargar 3 plantillas de ejemplo</button><p class="reg-estado" role="status"></p></form>`;
}
// Conecta el formulario y los botones de borrar. get/set leen y guardan la lista; pintar vuelve a dibujar.
// Cada cambio en una lista (reglas, SL, TP u objetivo) le pone un sello de hora: con él se decide qué copia gana al sincronizar.
function regWire(root, get, set, pintar, getCfg = () => ({}), setCfg = () => {}) {
  const sello = (...ls) => { const c = { ...getCfg() }; for (const l of ls) c[l] = { ...(c[l] || {}), ...regCfg(c, l), t: Date.now() }; setCfg(c); };
  root.addEventListener("change", e => { const b = e.target.closest('[data-reg-be]'); if(b){if(!REG_BE_MODOS.includes(b.value))return;const cfg={...getCfg()},l=b.dataset.lista;cfg[l]={...cfg[l],...regCfg(cfg,l),be_modo:b.value,t:Date.now()};setCfg(cfg);b.blur();pintar();return;} const i = e.target.closest("[data-reg-cfg]"); if (!i) return; const cfg = { ...getCfg() }, l = i.dataset.lista, c = regCfg(cfg, l); if(i.dataset.regCfg==="objetivo"){if(!["arriba","abajo"].includes(i.value))return;cfg[l]={...cfg[l],...c,objetivo:i.value,dir:i.value==="arriba"?1:-1,t:Date.now()};}else{c[i.dataset.regCfg]=+String(i.value).replace(/,/g,"");cfg[l]={...cfg[l],...regCfg({x:c},"x"),t:Date.now()};} setCfg(cfg); i.blur(); pintar(); });
  root.addEventListener("submit", e => { const f = e.target.closest("[data-reg-form]"); if (!f) return; e.preventDefault();
    const r = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), lista: f.elements.lista.value, nombre: f.elements.nombre.value, m: f.elements.m.value, op: f.elements.op.value, v: String(f.elements.v.value).replace(/,/g, ""),...(f.elements.gatillo?.checked?{gatillo:true}:{}),...(f.elements.opcional?.checked?{obligatoria:false}:{}) };
    const lista=String(r.lista||"Mi lista").trim().slice(0,30)||"Mi lista",objetivo=f.elements.objetivo?.value||regObjetivo(getCfg(),lista);if(!["arriba","abajo"].includes(objetivo)){f.querySelector(".reg-estado").textContent="Elige objetivo arriba/abajo antes de guardar la lista.";return;}
    const next = regNorm([...get(), r]), ok = next.some(x => x.id === r.id);
    f.querySelector(".reg-estado").textContent = ok ? "Regla guardada." : get().length >= 30 ? "Máximo 30 reglas." : "Escribe un valor numérico.";
    if (ok) { const c={...getCfg()};c[lista]={...c[lista],objetivo,dir:objetivo==="arriba"?1:-1,t:Date.now()};setCfg(c);set(next); sello(next.find(x => x.id === r.id).lista); f.elements.v.value = ""; f.elements.nombre.value = ""; pintar(); } });
  root.addEventListener("click", e => { if (e.target.closest("[data-reg-plantillas]")) { const antes = new Set(regNorm(get()).map(r => r.lista)); set(regConPlantillas(get())); setCfg(regCfgPlantillas(getCfg())); sello(...Object.keys(REG_PLANTILLAS_CFG).filter(n => !antes.has(n))); return pintar(); }
    const rs = e.target.closest("[data-reg-reset]"); if (rs) { const cfg = { ...getCfg() }, l = rs.dataset.regReset; cfg[l] = { ...cfg[l],sl: REG_PTS, tp: REG_PTS, dir: regCfg(cfg, l).dir, t: Date.now() }; setCfg(cfg); return pintar(); } const btn = e.target.closest("[data-reg-del]"); if (!btn) return; const todas = regNorm(get()), ida = todas.find(r => r.id === btn.dataset.regDel); set(todas.filter(r => r !== ida)); if (ida) sello(ida.lista); pintar(); });
}

/* ---- Profundidad (Level 2): retiradas de liquidez («liquidez falsa»), posibles icebergs y operaciones grandes,
   con el libro de 10 niveles y la cinta. Solo describe lo ocurrido; no decide nada. ---- */
// min = 1 para contratos enteros (futuros); 0 quita los mínimos absolutos cuando el tamaño es fraccionario.
const libNuevo = (min = 1) => ({ min, prev: null, um: 0, com: {}, ice: {}, ev: [], fotos: [], grandes: [], tn: 0, ts: 0 });
// Operación agresiva: "B" consume la venta en reposo (lado "a"); "S" consume la compra (lado "b").
function libTrade(L, px, sz, side, t) {
  px = +px; sz = +sz; if (!(px > 0 && sz > 0)) return;
  const k = (side === "B" ? "a" : "b") + px, i = L.ice[k] = L.ice[k] || { n: 0, max: 0, visto: false }; i.n += sz;
  const media = L.tn ? L.ts / L.tn : 0; L.tn++; L.ts += sz;
  if (L.tn > 20 && sz >= Math.max(10 * L.min, 5 * media)) { L.grandes.push({ t: +t, px, sz, lado: side === "B" ? "compra" : "venta" }); if (L.grandes.length > 100) L.grandes.shift(); }
}
// Foto del libro: bids y asks como [[precio, tamaño], …], el mejor primero. Devuelve los eventos nuevos.
function libBook(L, bids, asks, t) {
  const lv = a => (Array.isArray(a) ? a : []).map(l => [+l[0], +l[1]]).filter(l => l[0] > 0 && l[1] >= 0); bids = lv(bids); asks = lv(asks); t = +t;
  const cur = { b: new Map(bids), a: new Map(asks) }, nuevos = [], nombre = { b: "compra", a: "venta" };
  if (L.prev && bids.length && asks.length) for (const lado of ["b", "a"]) {
    const antes = [...L.prev[lado]], mejorAntes = antes.length ? antes[0][0] : NaN, mejor = (lado === "b" ? bids : asks)[0][0], fondo = (lado === "b" ? bids : asks).at(-1)[0];
    for (const [px, sz] of antes) {
      // Retirada: un nivel grande, detrás del mejor precio, que encoge sin que el mercado haya llegado a él. Como no se negoció ahí, fue una cancelación.
      const detras = lado === "b" ? px < mejorAntes && px < mejor && px >= fondo : px > mejorAntes && px > mejor && px <= fondo;
      if (!detras || sz < L.um) continue;
      const quita = sz - (cur[lado].get(px) || 0); if (quita >= L.um) nuevos.push({ k: "retirada", lado: nombre[lado], px, sz: quita, t });
    }
  }
  // Posible iceberg: en un precio se negocia al menos el doble de lo que llegó a mostrarse, y el nivel sigue ahí.
  for (const k of Object.keys(L.ice)) {
    const lado = k[0], px = +k.slice(1), i = L.ice[k], ve = cur[lado].get(px);
    if (ve === undefined) { delete L.ice[k]; continue; }
    i.max = Math.max(i.max, ve);
    if (!i.visto && ve > 0 && i.max > 0 && i.n >= Math.max(10 * L.min, 2 * i.max)) { i.visto = true; nuevos.push({ k: "iceberg", lado: nombre[lado], px, sz: i.n, t }); }
  }
  const todos = [...bids, ...asks].map(l => l[1]).filter(x => x > 0); L.um = todos.length ? Math.max(5 * L.min, 3 * todos.reduce((x, y) => x + y, 0) / todos.length) : Infinity; // «grande» = 3 veces el nivel medio, mínimo 5
  L.prev = cur; L.ev.push(...nuevos); if (L.ev.length > 200) L.ev.splice(0, L.ev.length - 200);
  const u = L.fotos.at(-1); if (!u || t - u.t >= 1000) { L.fotos.push({ t, b: bids, a: asks }); if (L.fotos.length > 240) L.fotos.shift(); } // una foto por segundo, 4 minutos
  return nuevos;
}
// Medidas para tus reglas: contratos retirados por lado en el último minuto y posibles icebergs en 5 minutos.
function libMedidas(L, ahora) {
  const s = (lado) => L.ev.filter(e => e.k === "retirada" && e.lado === lado && ahora - e.t <= 60000).reduce((x, e) => x + e.sz, 0);
  return { retC: s("compra"), retV: s("venta"), ice: L.ev.filter(e => e.k === "iceberg" && ahora - e.t <= 300000).length };
}
