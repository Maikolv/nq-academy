/* ============ Avance en cualquier equipo, con un código personal ============
   GitHub Pages no tiene servidor ni cuentas: el avance se guarda en una base de datos externa (Supabase) bajo un código largo y aleatorio.
   Quien tiene el código puede leer y cambiar ese avance; por eso no se muestra a nadie más ni viaja en la dirección de la página.
   La clave de abajo es la «publicable»: está hecha para ir en la página y solo permite llamar a las dos funciones de guardar y leer. */
const SYNC_URL = "https://lndfsdcndjfyywchiztw.supabase.co/rest/v1/rpc/", SYNC_KEY = "sb_publishable_wu0aPJTifFEasfK1E7AZyw_CzDw9Kxj";
const SYNC_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin I, O, 0 ni 1, que se confunden al copiarlo a mano
function syncNewCode(bytes) { return [...bytes].slice(0, 16).map(b => SYNC_ABC[b % 32]).join(""); }
function syncParse(t) { const c = String(t || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); return /^[A-Z2-9]{16}$/.test(c) ? c : ""; }
const syncShow = c => c.replace(/(.{4})(?=.)/g, "$1-");

const syncCall = (fn, body) => fetch(SYNC_URL + fn, { method: "POST", headers: { "content-type": "application/json", apikey: SYNC_KEY }, body: JSON.stringify(body) }).then(r => { if (!r.ok) throw new Error("servidor " + r.status); return r.json(); });
// Hasta aquí lo comparte la extensión (scripts/build.mjs lo copia a extension/sync-base.js).
const syncState = () => { const s = store.get("nq2.sync", {}); return syncParse(s.code) ? s : {}; };
const syncSet = s => localStorage.setItem("nq2.sync", JSON.stringify(s)); // directo: guardar el propio estado de la copia no cuenta como cambio pendiente
function syncData() { return regPerfilSinFlujo(backupMake(localStorage, "").data); } // backupMake ya deja fuera el código
async function syncPush() {
  const s = syncState(); if (!s.code) return false;
  // Una sola llamada: el servidor guarda solo si nadie más guardó desde s.at. Si otro equipo guardó, devuelve lo suyo sin escribir;
  // aquí se combina con lo que cambió en este equipo y se reintenta una vez con su sello.
  let subido = syncData(), r = await syncCall("save_progress_si", { p_code: s.code, p_data: subido, p_at: s.at || null });
  if (r && r.conflicto) { syncReglas(r.data); syncJuntar(r); subido = syncData(); r = await syncCall("save_progress_si", { p_code: s.code, p_data: subido, p_at: r.updated_at }); }
  if (!r || r.conflicto) throw new Error("otro equipo está guardando");
  // Lo que cambió mientras se subía sigue pendiente: darlo por guardado lo perdería.
  const a = syncState(), ahora = syncData(), base = {}; for (const k of Object.keys(a.base || {})) if (JSON.stringify(ahora[k]) !== JSON.stringify(subido[k])) base[k] = subido[k] ?? null;
  const falta = Object.keys(base).length > 0; syncSet({ code: s.code, at: r.updated_at, dirty: falta, ...(falta ? { base } : {}) });
  // Solo una copia local ya confirmada por el usuario. No cambia ni retrasa el RPC del perfil.
  const copiaLocal = typeof window !== 'undefined' && window.nqaGuardarDiarioLocal;
  if (typeof copiaLocal === 'function') void Promise.resolve().then(() => copiaLocal()).catch(() => {});
  return true;
}
// Combina a tres bandas: base = antes de tocarlo aquí, mio = este equipo, suyo = el servidor. Cada lado conserva lo que cambió; si los dos cambiaron lo mismo, vale lo de aquí.
function syncTres(base, mio, suyo) {
  const J = JSON.stringify, obj = v => v && typeof v === "object" && !Array.isArray(v);
  if (J(mio) === J(base)) return suyo; if (J(suyo) === J(base)) return mio; if (mio == null) return suyo; if (suyo == null) return mio;
  if (Array.isArray(mio) && Array.isArray(suyo)) {
    const antes = Array.isArray(base) ? base.map(J) : [], mios = new Set(mio.map(J)), quitados = new Set(antes.filter(x => !mios.has(x))), nuevos = mio.filter(x => !antes.includes(J(x))), ids = new Set(nuevos.map(x => x && x.id).filter(x => x != null));
    const quedan = suyo.filter(x => !quitados.has(J(x)) && !(x && ids.has(x.id))), hay = new Set(quedan.map(J)); return [...quedan, ...nuevos.filter(x => !hay.has(J(x)))];
  }
  if (obj(mio) && obj(suyo)) { const out = {}; for (const k of new Set([...Object.keys(suyo), ...Object.keys(mio)])) { const v = syncTres(obj(base) ? base[k] : undefined, mio[k], suyo[k]); if (v !== undefined) out[k] = v; } return out; }
  return mio;
}
// Otro equipo guardó antes (r): lo que aquí no se tocó se toma del servidor y lo que sí se combina. Antes se subía todo lo de este equipo y borraba lo del otro.
function syncJuntar(r) {
  const s = syncState(); if (s.todo) return syncSet({ ...s, at: r.updated_at });
  const mio = syncData(), suyo = r.data || {}, base = {}, previo = s.base || (s.dirty ? null : {}); // sin nada pendiente aquí, vale lo del servidor
  for (const k of Object.keys(suyo)) {
    if (!BK_KEY.test(k) || k === "nq2.sync" || /^nq2\.(avisos|alertas|eventos|reglas|reglasCfg)(\.|$)/.test(k)) continue; // las reglas ya las combinó syncReglas
    let v = suyo[k];
    if (/^nq2?\.(done|scores|streak|daily)$/.test(k) && k in mio) v = syncMerge({ [k]: mio[k] }, { [k]: suyo[k] })[k]; // el avance solo suma
    else if (previo && k in previo) v = syncTres(previo[k] ?? undefined, mio[k], suyo[k]);
    else if (!previo && k in mio) v = syncTres(undefined, suyo[k], mio[k]); // pendiente de una versión anterior, sin saber qué cambió: se une y manda el servidor
    if (v != null) localStorage.setItem(k, JSON.stringify(v));
    if (JSON.stringify(v) !== JSON.stringify(suyo[k])) base[k] = suyo[k];
  }
  for (const k of Object.keys(previo || {})) if (!(k in suyo)) base[k] = null;
  syncSet({ code: s.code, at: r.updated_at, dirty: true, base });
}
// Lo que otro equipo guardó (d): sus reglas se combinan lista por lista con las de aquí, y su historial de avisos se une. Así esta página no pisa lo que cambiaste en la extensión o en otro equipo.
function syncReglas(d) {
  for (const sufijo of ['', '.NQ', '.MNQ', '.ES', '.MES']) {
    const rk = 'nq2.reglas' + sufijo, ck = 'nq2.reglasCfg' + sufijo, ak = 'nq2.avisos' + sufijo;
    const m = regMerge({ reglas: store.get(rk, []), cfg: store.get(ck, {}) }, { reglas: d && d[rk], cfg: d && d[ck] }), av = regAvisosUnir(store.get(ak, []), d && d[ak]);
    if (m.reglas.length || Object.keys(m.cfg).length) { localStorage.setItem(rk, JSON.stringify(m.reglas)); localStorage.setItem(ck, JSON.stringify(m.cfg)); }
    if (av.length) localStorage.setItem(ak, JSON.stringify(av));
  }
}
const syncPull = code => syncCall("load_progress", { p_code: code }).then(r => (r && r.data ? r : null));
// Combina lo del servidor con lo de este navegador sin perder avance: lecciones leídas se suman, notas y rachas se quedan con la mejor,
// las listas de registros se unen sin duplicar; en lo demás manda el servidor (es lo más reciente).
function syncMerge(local, remote) {
  const out = { ...local, ...remote }, obj = v => v && typeof v === "object" && !Array.isArray(v);
  for (const k of Object.keys(local)) { const a = local[k], b = remote[k]; if (b === undefined) continue;
    if (k === "nq.done" && obj(a) && obj(b)) { out[k] = { ...b }; for (const id in a) if (a[id]) out[k][id] = true; }
    else if ((k === "nq2.scores" || k === "nq2.streak") && obj(a) && obj(b)) { out[k] = { ...b }; for (const id in a) out[k][id] = Math.max(+a[id] || 0, +b[id] || 0); }
    else if (k === "nq2.daily" && obj(a) && obj(b)) out[k] = (+a.n || 0) > (+b.n || 0) ? a : b;
    else if (Array.isArray(a) && Array.isArray(b)) { const seen = new Set(b.map(x => JSON.stringify(x))); out[k] = [...b, ...a.filter(x => !seen.has(JSON.stringify(x)))]; } }
  return out;
}
// Trae lo que hay en el servidor para ese código. Un perfil no se mezcla con otro: por defecto lo de este navegador se sustituye por el perfil.
// Solo con `sumar` (lo decides tú al conectar un navegador que tenía avance sin perfil) se combina y se vuelve a subir.
const syncLocal = () => { const o = {}; for (const k of Object.keys(localStorage)) if (BK_KEY.test(k) && k !== "nq2.sync") { try { o[k] = JSON.parse(localStorage.getItem(k)); } catch (e) { /* valor roto: se ignora */ } } return o; };
// ¿Hay avance propio en este navegador? Lecciones leídas, lecciones del día o registros en el diario.
const syncHayAvance = d => Object.values(d["nq.done"] || {}).some(Boolean) || +((d["nq2.daily"] || {}).n) > 0 || (Array.isArray(d["nq2.journal"]) && d["nq2.journal"].length > 0);
function syncApply(code, r, sumar) {
  const remoto = backupRead({ app: BK_APP, data: r.data }), data = sumar ? syncMerge(syncLocal(), remoto) : remoto;
  if (!sumar) for (const k of Object.keys(localStorage)) if (BK_KEY.test(k) && k !== "nq2.sync") localStorage.removeItem(k);
  for (const k of Object.keys(data)) if (k !== "nq2.sync") localStorage.setItem(k, JSON.stringify(data[k]));
  syncSet({ code, at: r.updated_at, dirty: !!sumar });
}
// Cada cambio guardado se sube solo, como mucho una vez cada 15 segundos.
let syncTimer = 0;
// k = apartado que cambió y antes = su texto anterior: así, si otro equipo guardó, se sabe qué cambió aquí. Sin k (copia completa restaurada) manda todo lo de aquí.
function syncSoon(k, antes) {
  const s = syncState(); if (!s.code) return;
  let base = s.base || (s.dirty ? null : {}), nuevo = !s.dirty;
  if (k && base && !(k in base)) { let v = null; try { v = JSON.parse(antes ?? null); } catch (e) { /* valor roto: cuenta como vacío */ } base = { ...base, [k]: v }; nuevo = true; }
  if (!k && !s.todo) nuevo = true;
  if (nuevo) syncSet({ ...s, dirty: true, ...(base ? { base } : {}), ...(k ? {} : { todo: true }) });
  if (!syncTimer) syncTimer = setTimeout(() => { syncTimer = 0; syncPush().then(ok => ok && saveStatus(syncPerfil() + " · guardado ✓ " + new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })), () => saveStatus("Sin subir todavía: guardado solo en este navegador")); }, 15000); // no se reinicia: con cambios continuos (práctica en vivo) la subida saldría siempre «dentro de 15 segundos»
}
addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && syncState().dirty) syncPush().catch(() => {}); });
// Al abrir: si en el servidor hay algo más nuevo, se trae. Tras traerlo, s.at queda igual que el servidor y no se repite.
// Se aplaza un instante: este archivo se carga antes que el almacén (store) y leerlo en el acto fallaba, así que el avance nunca se traía solo al abrir.
setTimeout(async () => {
  const s = syncState(); if (!s.code) return;
  if (s.dirty) { // al subir puede llegar la lección que cumpliste en otro equipo: se vuelve a pintar
    const antes = localStorage.getItem("nq2.daily"); return void syncPush().then(() => { if (localStorage.getItem("nq2.daily") !== antes) location.reload(); }).catch(() => {});
  }
  try { const r = await syncPull(s.code); if (r && r.updated_at > (s.at || "")) { syncApply(s.code, r); location.reload(); } } catch (e) { /* sin red: se sigue con lo local */ }
}, 0);

function syncHtml() {
  const s = syncState(), btn = 'style="padding:6px 10px;border:1px solid var(--line);background:var(--panel2);cursor:pointer"';
  return `<p class="dim">Como en Duolingo: con tu código, tu avance, tu racha, tu repaso, tu diario y tu práctica te siguen a cualquier equipo. Se guardan en un servidor externo (Supabase) bajo ese código. <b>Quien tenga el código puede ver y cambiar tus datos: no lo compartas.</b></p>
  ${s.code ? `<div class="out fill" style="margin-top:0"><div><small>Tu código</small><b class="am" style="font-size:15px;letter-spacing:.06em">${syncShow(s.code)}</b></div><div><small>Última copia en el servidor</small><b style="font-size:14px">${s.at ? esc(new Date(s.at).toLocaleString("es")) : "todavía no"}</b></div><div><small>Estado</small><b class="${s.dirty ? "am" : "up"}" style="font-size:14px">${s.dirty ? "Cambios por subir" : "Al día"}</b></div></div>
  <p style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="sync-save" ${btn}>Guardar ahora</button><button type="button" id="sync-copy" ${btn}>Copiar el código</button><button type="button" id="sync-off" ${btn}>Dejar de sincronizar este equipo</button></p>`
  : `<p style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button type="button" class="btn" id="sync-new">Crear mi código</button><span class="dim">o, si ya tienes uno:</span><input id="sync-code" aria-label="Tu código" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off" spellcheck="false" style="flex:1 1 220px;min-width:0;max-width:280px;background:var(--bg);border:1px solid var(--line);padding:7px 8px;text-transform:uppercase"><button type="button" id="sync-load" ${btn}>Recuperar mi avance</button></p>`}
  <div id="sync-msg" aria-live="polite"></div>`;
}
function syncWire() {
  const box = $("#d-sync"); if (!box) return;
  const draw = msg => { box.innerHTML = syncHtml(); if (msg) $("#sync-msg").innerHTML = msg; wire(); }, bad = t => `<div class="verdict no">${t}</div>`, ok = t => `<div class="verdict go">${t}</div>`;
  const on = (id, fn) => { const el = $("#" + id); if (el) el.addEventListener("click", () => fn().catch(() => draw(bad("No se pudo conectar con el servidor. Tu avance sigue guardado en este navegador; inténtalo de nuevo con conexión.")))); };
  const wire = () => {
    on("sync-new", async () => { syncSet({ code: syncNewCode(crypto.getRandomValues(new Uint8Array(16))), dirty: true }); await syncPush(); draw(ok("Código creado y avance guardado. Apúntalo en un lugar seguro: es la única forma de recuperarlo.")); });
    on("sync-save", async () => { await syncPush(); draw(ok("Avance guardado en el servidor.")); });
    on("sync-copy", async () => { await navigator.clipboard.writeText(syncShow(syncState().code)); draw(ok("Código copiado.")); });
    on("sync-off", async () => { if (!confirm("Este equipo dejará de subir tu avance. Lo ya guardado en el servidor no se borra y tu código sigue sirviendo. ¿Continuar?")) return; localStorage.removeItem("nq2.sync"); draw(); });
    on("sync-load", async () => {
      const code = syncParse($("#sync-code").value); if (!code) return draw(bad("Ese código no es válido: son 16 letras y números."));
      const r = await syncPull(code); if (!r) return draw(bad("No hay ningún avance guardado con ese código."));
      const cuando = new Date(r.updated_at).toLocaleString("es"); let sumar = false;
      if (syncHayAvance(syncLocal())) { sumar = confirm(`Este navegador ya tiene avance guardado sin perfil.\n\nAceptar: SUMARLO a tu perfil (${cuando}).\nCancelar: NO sumarlo.`); if (!sumar && !confirm("Se usará solo tu perfil: el avance que había en este navegador se borra y no se puede recuperar. ¿Continuar?")) return; }
      syncApply(code, r, sumar); location.reload();
    });
  };
  draw();
}

// Botón «Cargar progreso»: trae lo último del perfil. Si aquí queda algo sin subir, primero se combina y se sube: cargar nunca descarta lo pendiente.
async function syncCargar() {
  const s = syncState(); if (s.dirty) { await syncPush(); return true; }
  const r = await syncPull(s.code); if (!r) throw new Error("sin perfil");
  if (r.updated_at === s.at) return false;
  syncApply(s.code, r); return true;
}
if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("click", async e => {
  if (!e.target.closest("#load-prog")) return;
  if (!syncState().code) { saveStatus("Escribe tu código abajo para cargar tu progreso."); location.hash = "diario"; setTimeout(() => { document.getElementById("d-sync")?.scrollIntoView({ block: "center" }); document.getElementById("sync-code")?.focus(); }, 300); return; }
  saveStatus("Cargando…"); try { if (await syncCargar()) location.reload(); else saveStatus(syncPerfil() + " · ya tienes lo último ✓"); } catch (err) { saveStatus("No se pudo cargar: lo de este navegador sigue igual"); }
});
// Botón «Guardar progreso» de la cabecera: sube el avance ya (con código) o lleva a crear el código.
const syncPerfil = () => { const c = syncState().code; return c ? "Perfil ····" + c.slice(-4) : "Sin perfil · solo este navegador"; };
if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("DOMContentLoaded", () => saveStatus(syncPerfil()));
function saveStatus(t) { const el = typeof document !== "undefined" && document.getElementById && document.getElementById("save-st"); if (el) el.textContent = t; }
if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("click", async e => {
  if (!e.target.closest("#save-prog")) return;
  if (!syncState().code) { saveStatus("Guardado en este navegador. Crea tu código abajo para tenerlo en cualquier equipo."); location.hash = "diario"; setTimeout(() => document.getElementById("d-sync")?.scrollIntoView({ block: "center" }), 300); return; }
  saveStatus("Guardando…"); try { await syncPush(); saveStatus(syncPerfil() + " · guardado ✓ " + new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })); } catch (err) { saveStatus("Sin conexión: guardado solo en este navegador"); }
});
