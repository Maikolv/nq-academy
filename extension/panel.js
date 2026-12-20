// Panel lateral: lee el puente local y pinta tus reglas. Sin órdenes, sin cuentas, sin enviar datos a ningún sitio.
// Abierto como página normal (sin Chrome de extensión) guarda en localStorage: sirve para revisarlo en el navegador.
const almacen = typeof chrome !== "undefined" && chrome.storage ? chrome.storage.local : { get: (d, f) => f({ ...d, ...JSON.parse(localStorage.getItem("nqa-panel") || "{}") }), set: v => localStorage.setItem("nqa-panel", JSON.stringify({ ...JSON.parse(localStorage.getItem("nqa-panel") || "{}"), ...v })) };
let avisos = [], firma = "", codigo = "", ver = 0, turno = 0, seg = regSegNuevo(), cob = cobNuevo(), res = null, cfg = {}, reglas = [], ws = null, bars = [], flow = null, book = null, lib = libNuevo(), vivoAt = 0, sym = "MNQ";
const $ = id => document.getElementById(id);
let cuaderno = '', cuadernoEditado = false, contratos = {}, diarioPerfil = null, panelCLC = null;
function guardarContrato(v = {}) { const {avisos:historialFueraDelPerfil,...propios}=v;contratos[sym]={reglas,cfg,...propios};const persistentes=Object.fromEntries(Object.entries(contratos).map(([s,d])=>[s,{reglas:d.reglas||[],cfg:d.cfg||{}}]));almacen.set({contratos:persistentes}); }
function pintarCuaderno() { if (document.activeElement !== $('cuaderno-url')) $('cuaderno-url').value = cuaderno; $('cuaderno-estado').innerHTML = regCuadernoHtml(cuaderno); }
$('cuaderno-guardar').addEventListener('click', () => { const valor = $('cuaderno-url').value.trim(), url = regCuadernoUrl(valor); if (valor && !url) { $('cuaderno-estado').textContent = 'Usa HTTPS y notebook.google.com o notebooklm.google.com.'; return; } cuaderno = url; cuadernoEditado = true; almacen.set({ cuaderno, cuadernoEditado }); pintarCuaderno(); cambio(); });
// Minuto del día en Nueva York: el VWAP se reinicia a las 18:00 (src/reglas.js).
const nyMin = ms => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms)).map(x => [x.type, x.value])); return +p.hour * 60 + +p.minute; };
function pintar() {
  panelCLC?.pintar();
  const m = regMedidas(bars, flow, book), f = k => regNum(m[k], k);
  $("medidas").innerHTML = Object.keys(REG_MED).map(k => `<span>${regEsc(REG_MED[k])}</span><b>${f(k)}</b>`).join("");
  const viejo = Date.now() - vivoAt > 20000; res = regEval(reglas, m, cfg);
  regSeguir(seg, res, Date.now()); cobPaso(cob, res, viejo ? [] : bars, Date.now()); if (cobAuto(cob, Date.now(), vivoAt > 0 || seg.hist.length > 0)) console.log(cobResumen(seg, cob));
  if (firma !== regFirma(seg)) { firma = regFirma(seg); avisos = regAvisosUnir(seg.hist, avisos); } regPon($("reg-out"), regResultHtml(res, seg)); regPon($("cob-out"), cobHtml(cob, res, seg));
  // El sonido de escenarios procede exclusivamente del despachador CLC.
  $("estado").textContent = !ws || ws.readyState !== 1 ? "Sin puente: abre «NQ Academy» y arranca el complemento en Quantower." : viejo ? (vivoAt ? "Puente abierto: sin operaciones desde hace " + Math.round((Date.now() - vivoAt) / 1000) + " s. Los números pueden estar viejos." : "sin datos de " + sym) : "En vivo · último dato hace " + Math.round((Date.now() - vivoAt) / 1000) + " s";
  $("estado").className = !ws || ws.readyState !== 1 ? "mal" : viejo ? "" : "ok";
}
function conectar() {
  try { ws = new WebSocket("ws://127.0.0.1:8765"); } catch (e) { return setTimeout(conectar, 3000); }
  bars = []; flow = { cvd: 0, mDelta: 0, mTs: 0 }; book = null; lib = libNuevo();
  ws.onopen = () => ws.send(JSON.stringify({ type: "subscribe", symbol: sym }));
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (!m || m.symbol !== sym) return;
    if (m.type === "history") bars = (m.bars || []).filter(k => +k.t > 0).map(k => { const b = [nyMin(+k.t), +k.o, +k.h, +k.l, +k.c, +k.v || 0]; b.ts = Math.floor(+k.t / 60000) * 60000; return b; }).sort((a, b) => a.ts - b.ts);
    else if (m.type === "trade") { const px = +m.price, sz = +m.size, t = +m.time; if (!(px > 0 && sz > 0 && t > 0)) return; vivoAt = Date.now(); libTrade(lib, px, sz, m.side, t);
      const mt = Math.floor(t / 60000) * 60000, sg = m.side === "B" ? 1 : -1; if (mt !== flow.mTs) { flow.mTs = mt; flow.mDelta = 0; } flow.cvd += sg * sz; flow.mDelta += sg * sz;
      const last = bars[bars.length - 1]; if (last && last.ts === mt) { last[2] = Math.max(last[2], px); last[3] = Math.min(last[3], px); last[4] = px; last[5] += sz; }
      else if (!last || mt > last.ts) { const b = [nyMin(t), px, px, px, px, sz]; b.ts = mt; bars.push(b); if (bars.length > 1500) bars.shift(); } }
    else if (m.type === "book") { const s = a => (Array.isArray(a) ? a : []).slice(0, 10).reduce((x, l) => x + (+l[1] || 0), 0), b = s(m.bids), a = s(m.asks); const bt = +m.time || Date.now(); libBook(lib, m.bids, m.asks, bt); book = { imb: b + a > 0 ? (b - a) / (b + a) : NaN, ...libMedidas(lib, bt) }; } };
  ws.onclose = () => { ws = null; pintar(); setTimeout(conectar, 3000); };
  ws.onerror = () => {};
}
// Reglas en tu perfil: al abrir y tras cada cambio se trae el perfil, se combina lista por lista (gana el cambio más reciente) y se sube.
const dice = t => { $("perfil-estado").textContent = t; };
function sincronizar() {
  if (!codigo) return dice("Sin perfil: las reglas se quedan solo en este navegador."); const v = ver;
  regSync(syncCall, codigo, { simbolo: sym, reglas, cfg, avisos, cuaderno, cuadernoEditado, solicitarDiario: true }).then(m => { if (v !== ver) return; // cambiaste algo mientras tanto: vale el intento siguiente
    diarioPerfil = m.journal;
    cuaderno = m.cuaderno; cuadernoEditado = false; almacen.set({ cuaderno, cuadernoEditado }); pintarCuaderno();
    if (JSON.stringify(m.avisos) !== JSON.stringify(avisos)) { avisos = m.avisos; guardarContrato({ avisos }); regSegSuma(seg, avisos, Date.now()); firma = regFirma(seg); pintar(); }
    if (JSON.stringify([m.reglas, m.cfg]) !== JSON.stringify([reglas, cfg])) { reglas = m.reglas; cfg = m.cfg; guardarContrato({ reglas, cfg }); pintar(); }
    void panelCLC?.guardarSnapshotSiConectado();
    dice("Perfil conectado · reglas al día " + new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })); },
  e => dice(e.message === "perfil" ? "Ese código no tiene perfil. Créalo en la página (Mi perfil) y pégalo aquí." : "Sin conexión con el perfil: se reintenta con el próximo cambio."));
}
const cambio = () => { ver++; clearTimeout(turno); turno = setTimeout(sincronizar, 3000); };
almacen.get({ reglas: [], sym: "MNQ", cfg: {}, code: "", avisos: [], cuaderno: '', cuadernoEditado: false, contratos: {} }, v => { cuaderno = regCuadernoUrl(v.cuaderno); cuadernoEditado = Boolean(v.cuadernoEditado); pintarCuaderno(); contratos = v.contratos || {}; const elegido = ['NQ','MNQ','ES','MES'].includes(v.sym) ? v.sym : 'MNQ', datos = contratos[elegido] || (elegido === 'MNQ' ? v : {}); reglas = regNorm(datos.reglas); cfg = datos.cfg || {}; avisos = regAvisosUnir(datos.avisos, []); regSegSuma(seg, avisos, Date.now()); firma = regFirma(seg); codigo = syncParse(v.code); sym = elegido; $("sym").value = sym; $("perfil").placeholder = codigo ? "Perfil conectado (escribe otro para cambiarlo)" : "Código de tu perfil"; pintar(); conectar(); sincronizar(); });
$("perfil").addEventListener("change", e => { const c = syncParse(e.target.value); if (e.target.value && !c) return dice("El código tiene 16 letras y cifras."); codigo = c; almacen.set({ code: c }); e.target.value = ""; e.target.placeholder = c ? "Perfil conectado (escribe otro para cambiarlo)" : "Código de tu perfil"; sincronizar(); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sincronizar(); });
$("reg-raiz").insertAdjacentHTML("beforeend", regFormHtml());
regWire($("reg-raiz"), () => reglas, v => { reglas = v; guardarContrato({ reglas: v }); cambio(); }, pintar, () => cfg, v => { cfg = v; guardarContrato({ cfg: v }); cambio(); });
cobWire($("reg-raiz"), () => ({ C: cob, G: seg, res }), () => reglas, v => { reglas = v; guardarContrato({ reglas: v }); cambio(); }, () => cfg, v => { cfg = v; guardarContrato({ cfg: v }); cambio(); }, pintar);
$("sym").addEventListener("change", e => { guardarContrato(); ver++; sym = e.target.value; const datos = contratos[sym] || {}; reglas = regNorm(datos.reglas); cfg = datos.cfg || {}; avisos = regAvisosUnir(datos.avisos, []); seg = regSegSuma(regSegNuevo(), avisos, Date.now()); cob = cobNuevo(); firma = regFirma(seg); vivoAt = 0; bars = []; flow = null; lib = libNuevo(); book = null; res = null; almacen.set({ sym }); pintar(); sincronizar(); if (ws) ws.close(); else conectar(); });
setInterval(pintar, 1000);
import('./panel-clc.mjs').then(({montarPanelCLC})=>{panelCLC=montarPanelCLC($('clc-principal'),{getSymbol:()=>sym,getDiario:()=>diarioPerfil,getReglasPorContrato:()=>Object.fromEntries(['MNQ','NQ','ES','MES'].map(s=>[s,s===sym?{reglas,cfg}:contratos[s]||{reglas:[],cfg:{}}])),getStore:(k,d)=>k.startsWith('nq2.clc.')?cfg.__clc||d:d,setStore:(k,v)=>{if(k.startsWith('nq2.clc.')){cfg={...cfg,__clc:v};guardarContrato({cfg});cambio();}}});}).catch(()=>{$('clc-principal').textContent='Panel CLC no disponible; recarga la extensión.';});
