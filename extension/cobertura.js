/* ---- Modo «sin cobertura»: avisa cuando el precio se mueve fuerte y ninguna de tus listas se cumplió.
   Solo describe: qué midió el escáner y qué condición de tus reglas faltó. No dice si conviene entrar o salir.
   Usa las funciones de reglas.js. Lo cargan la página (#sim), la extensión y bridge/laboratorio.mjs. ---- */
const COB_PTS = 30, COB_MS = 300000; // más de 30 puntos en 5 minutos
// Puntos recorridos en los últimos 5 minutos (con signo). Las velas del puente traen su hora (ts); las de la práctica van una por minuto.
function cobMov(bars) {
  const n = Array.isArray(bars) ? bars.length : 0; if (!n) return NaN;
  const u = bars[n - 1]; let i = n - 1; while (i > 0 && (u.ts ? u.ts - bars[i - 1].ts < COB_MS : n - i < 5)) i--;
  return u[4] - bars[i][1];
}
// Hora de un paso de la práctica: la de la última vela si la trae (puente en vivo); en repetición, la fecha de la sesión con el minuto
// de Nueva York de su primera vela, y un minuto por vela. Así el resumen muestra la hora de los datos grabados y no la del reloj.
function cobTiempo(fecha, bars) {
  const n = Array.isArray(bars) ? bars.length : 0, u = n ? bars[n - 1] : null; if (u && u.ts) return u.ts;
  const m = /(\d{4})-(\d\d)-(\d\d)/.exec(fecha || ""); if (!m || !n) return n * 60000;
  let t = Date.UTC(+m[1], +m[2] - 1, +m[3], 0, bars[0][0]) + 5 * 3600000; // horario de invierno; el de verano se corrige con la hora real de Nueva York
  const p = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(t)).split(":");
  t -= (((+p[0] * 60 + +p[1] - bars[0][0]) % 1440 + 2160) % 1440 - 720) * 60000;
  return t + (n - 1) * 60000;
}
// Resumen automático: una vez al día, a partir de las 15:05 de este equipo, si hubo datos. Devuelve true cuando lo abre.
function cobAuto(C, ahora, hubo) {
  const d = new Date(ahora), hoy = regDia(ahora); if (!hubo || C.autoDia === hoy || d.getHours() * 60 + d.getMinutes() < 905) return false;
  C.autoDia = hoy; C.ver = true; return true;
}
const cobNuevo = () => ({ auto: false, autoDia: "", ult: 0, movs: [], mov: null, sin: 0, prop: "", err: "", ver: false });
const cobHora = t => new Intl.DateTimeFormat("es", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(t));
// Un paso por segundo. Cuenta un movimiento cuando pasa de 30 puntos y ninguna lista estuvo completa en esos 5 minutos;
// el mismo tramo no se cuenta dos veces (uno nuevo como pronto 5 minutos después). Devuelve el movimiento si acaba de empezar.
function cobPaso(C, res, bars, t) {
  if (Object.values(res.listas).some(l => l.si === l.total)) C.ult = t;
  const mov = cobMov(bars), sin = Math.abs(mov) > COB_PTS && t - C.ult > COB_MS; let nuevo = null;
  if (sin && (!C.mov || t - C.mov.t >= COB_MS)) C.movs.push(nuevo = C.mov = { t, pts: mov, regla: "" });
  if (sin && Math.abs(mov) >= Math.abs(C.mov.pts)) { C.mov.pts = mov; C.mov.med = { ...res.med }; C.mov.que = cobQue(mov, res.med); if (C.auto) C.mov.regla = cobPropuesta(mov, res.med); } // auto (laboratorio): la regla propuesta sale del mismo instante que la descripción // se queda con el punto más extremo del tramo
  C.sin = sin ? mov : 0; return nuevo;
}
// Qué está pasando, solo con lo medido ahora.
function cobQue(mov, med) {
  const p = [`${mov < 0 ? "caída" : "subida"} de ${regNum(Math.abs(mov))} pts en 5 min`], d = (k, t, f) => { if (Number.isFinite(med[k])) p.push(t + " " + (f || regPts)(med[k])); }, n = x => regNum(x);
  d("delta", "delta del minuto"); d("cvd", "CVD"); d("libro", "libro", x => regPts(Math.round(x)) + " %"); d("retC", "retiradas en compra", n); d("retV", "retiradas en venta", n); d("ice", "posibles icebergs", n); d("rvol", "volumen relativo", n);
  return p.join(" · ");
}
// Por qué cada lista no se cumplió: condición por condición, con el valor actual y lo que pide tu regla.
function cobDiag(res) {
  return Object.keys(res.listas).map(n => ({ lista: n, texto: res.rows.filter(r => r.lista === n).map(r => `${REG_MED[r.m]}: ${regNum(r.x, r.m)}, tu regla pide ${regOp(r.op)} ${regNum(r.v, r.m)} ${r.ok === true ? "✓" : r.ok === false ? "✗" : "(sin dato)"}`).join("; ") }));
}
// Texto de una regla que describe lo medido en ese momento, con los nombres del escáner. Es un borrador para que lo ajustes y lo midas
// en el laboratorio: describe lo que pasó, no dice que funcione.
function cobPropuesta(mov, med) {
  const c = [], f = (k, op, v) => c.push(`${REG_MED[k]} ${op} ${Math.round(v * 100) / 100}`), hay = k => Number.isFinite(med[k]);
  if (hay("delta") && med.delta) f("delta", med.delta > 0 ? ">=" : "<=", med.delta);
  if (hay("cvd") && med.cvd) f("cvd", med.cvd > 0 ? ">" : "<", 0);
  if (hay("libro") && Math.abs(med.libro) >= 10) f("libro", med.libro > 0 ? ">=" : "<=", Math.round(med.libro));
  if (hay("rvol") && med.rvol >= 1) f("rvol", ">=", med.rvol);
  for (const k of ["retC", "retV", "ice"]) if (hay(k) && med[k] > 0) f(k, ">=", med[k]);
  if (hay("vwap") && med.vwap) f("vwap", med.vwap > 0 ? ">" : "<", 0);
  if (!c.length && hay("precio")) f("precio", mov > 0 ? ">" : "<", med.precio);
  return c.join(" AND ");
}
// Lee ese mismo formato («Medida comparación valor AND …») y lo convierte en reglas de una lista. Si una parte no se entiende, devuelve null.
function cobParse(texto, lista) {
  const llave = s => String(s).toLowerCase().replace(/\s*\(.*\)\s*$/, "").replace(/\s+/g, " ").trim(), out = [];
  for (const parte of String(texto || "").split(/\s+(?:AND|Y)\s+/i)) {
    const m = /^(.+?)\s*(>=|<=|≥|≤|>|<)\s*(-?[\d.,]+)\s*%?\s*$/.exec(parte.trim()), k = m && Object.keys(REG_MED).find(x => llave(REG_MED[x]) === llave(m[1]) || x === m[1].trim());
    if (!k) return null;
    out.push({ id: "pr" + Date.now().toString(36) + out.length, lista, nombre: "", m: k, op: m[2].replace("≥", ">=").replace("≤", "<="), v: m[3].replace(/,/g, "") });
  }
  const ok = regNorm(out); return ok.length === out.length && ok.length ? ok : null;
}
// Resumen de la sesión: cuántas veces avisó cada lista y cómo acabó, y los movimientos sin cobertura con la regla propuesta para cada uno.
function cobResumen(G, C) {
  const hist = (G && G.hist) || [], movs = (C && C.movs) || [], L = ["Avisos por lista:"];
  for (const n of [...new Set(hist.map(a => a.lista))]) { const a = hist.filter(x => x.lista === n), c = k => a.filter(x => x.fin === k).length; L.push(`- ${n}: ${a.length} ${a.length === 1 ? "vez" : "veces"} · TP ${c("TP")} · SL ${c("SL")} · en curso ${c("")}`); }
  if (!hist.length) L.push("- ninguna lista se cumplió");
  L.push(`Movimientos de más de ${COB_PTS} pts en 5 min sin cobertura: ${movs.length}`);
  for (const m of movs) L.push(`- ${cobHora(m.t)} NY · ${m.que || ""} · regla propuesta: ${m.regla || "ninguna"}`);
  return L.join("\n");
}
function cobHtml(C, res, G) {
  const amb = "margin:6px 0;padding:6px 8px;border:1px solid #ff9e1b;color:#ff9e1b;overflow-wrap:anywhere", bt = 'type="button" style="cursor:pointer;margin:4px 6px 0 0"', m = C.mov;
  const aviso = C.sin ? `<div class="cob-aviso" role="alert" style="${amb}"><b>Sin cobertura</b> · ${regEsc(cobQue(C.sin, res.med))}<ul style="margin:4px 0 0;padding-left:16px">${cobDiag(res).map(d => `<li><b>${regEsc(d.lista)}</b>: ${regEsc(d.texto)}</li>`).join("") || "<li>No tienes listas activas.</li>"}</ul><button ${bt} data-cob-proponer>Proponer regla</button></div>`
    : m ? `<p class="dim" style="margin:6px 0;overflow-wrap:anywhere">Último movimiento sin cobertura, ${cobHora(m.t)} NY: ${regEsc(m.que || "")} <button ${bt} data-cob-proponer>Proponer regla</button></p>` : "";
  const prop = C.prop || C.err ? `<label style="display:flex;flex-direction:column;font-size:11px;margin:6px 0">Regla propuesta: revísala y ajusta los números. No se guarda sola.<textarea data-cob-texto rows="3" style="width:100%;background:#14130f;color:inherit;border:1px solid #2c2a22;font:inherit;padding:5px">${regEsc(C.prop)}</textarea></label><button ${bt} data-cob-guardar>Guardar como lista</button><button ${bt} data-cob-descartar>Descartar</button>${C.err ? `<p role="status" style="margin:4px 0;color:#ff4b45">${regEsc(C.err)}</p>` : ""}` : "";
  const hoy = ((G && G.hist) || []).slice(-8), lista = hoy.length ? `<p class="dim" style="margin:6px 0 2px;font-size:12px">Avisos de hoy (${G.hist.length})</p><ul style="margin:0;padding-left:16px;font-size:12px;overflow-wrap:anywhere">${hoy.map(a => `<li>${cobHora(a.t)} NY · ${regEsc(a.lista)} · entrada ${regNum(a.entrada)} · SL ${regNum(a.sl)} · TP ${regNum(a.tp)} · ${a.fin ? "tocó " + a.fin : "en curso"} ${regPts(a.pts)} pts</li>`).join("")}</ul>` : "";
  return `${aviso}${prop}${lista}<div><button ${bt} data-cob-resumen>${C.ver ? "Ocultar resumen" : "Resumen de sesión"}</button></div>${C.ver ? `<pre style="margin:6px 0;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:12px">${regEsc(cobResumen(G, C))}</pre>` : ""}`;
}
// Botones del aviso. est() devuelve { C, G, res } del momento; get/set y getCfg/setCfg son los mismos del escáner. Nada se guarda sin tu clic.
function cobWire(root, est, get, set, getCfg, setCfg, pintar) {
  root.addEventListener("input", e => { if (e.target.closest("[data-cob-texto]")) { const { C } = est(); C.prop = e.target.value; if (C.mov) C.mov.regla = C.prop; } });
  root.addEventListener("click", e => { const { C, G, res } = est(), q = s => e.target.closest(s);
    if (q("[data-cob-proponer]")) { C.prop = C.sin ? cobPropuesta(C.sin, res.med) : cobPropuesta(C.mov.pts, C.mov.med || res.med); C.err = C.prop ? "" : "Aún no hay datos para proponer una regla."; if (C.mov) C.mov.regla = C.prop; }
    else if (q("[data-cob-descartar]")) { C.prop = C.err = ""; }
    else if (q("[data-cob-resumen]")) { C.ver = !C.ver; if (C.ver && typeof console !== "undefined") console.log(cobResumen(G, C)); }
    else if (q("[data-cob-guardar]")) { const lista = "Propuesta " + cobHora(Date.now()), nuevas = cobParse(C.prop, lista), todas = nuevas && regNorm([...get(), ...nuevas]);
      if (!nuevas) C.err = "No entiendo alguna condición. Formato: «Delta del minuto >= 20 AND CVD > 0».";
      else if (todas.length < regNorm(get()).length + nuevas.length) C.err = "Máximo 30 reglas: borra alguna antes de guardar.";
      else { set(todas); setCfg({ ...getCfg(), [lista]: { ...regCfg(getCfg(), lista), t: Date.now() } }); C.prop = C.err = ""; } }
    else return;
    if (q("[data-cob-texto]")) return; e.target.blur && e.target.blur(); pintar(); });
}
