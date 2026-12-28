// Abre lo necesario 20 minutos antes de Asia (18:00 NY) y de Nueva York (09:30 NY): academia, Tradesea y ATAS con su panel.
// Solo abre y comprueba: no cierra programas, no toca el candado y no tiene ninguna función de órdenes. Los fallos avisan con sonido, sin ventanas.
import fs from 'node:fs'; import path from 'node:path'; import rl from 'node:readline'; import { spawn, execFile } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { enviarTelegram } from './avisos-telegram.mjs';
import { sesionDia, instanteNY, partesZona, ZONA_NY } from './calendario.mjs';
const DATOS = process.env.NQA_DATOS || 'C:\\datos-locales', ESTADO = path.join(DATOS, 'sesion-estado.json'), CONFIG = path.join(DATOS, 'sesion.json'), REGISTRO = path.join(DATOS, 'sesion.log');
const PAGINAS = [['Academia', 'http://127.0.0.1:8765/', 'NQ Academy'], ['Tradesea', 'https://app.tradesea.ai/trade', 'tradesea']];
const MIN = 60000, espera = ms => new Promise(r => setTimeout(r, ms));

// Sesión que abre en 25 minutos o menos, o que abrió hace menos de una hora (equipo encendido tarde). Asia pertenece al día hábil siguiente.
export function sesionCercana(t) {
  const p = partesZona(t, ZONA_NY), dia = `${p.year}-${p.month}-${p.day}`, manana = new Date(Date.parse(dia + 'T12:00:00Z') + 86400000).toISOString().slice(0, 10);
  const lista = [['ny', instanteNY(dia, 570), sesionDia(dia)], ['londres', instanteNY(dia, 180), sesionDia(dia)], ['asia', instanteNY(dia, 1080), sesionDia(manana)]];
  const s = lista.find(([, inicio, d]) => !d.sin_sesion && inicio - t <= 25 * MIN && t - inicio < 60 * MIN);
  return s ? { clave: `${s[0]}-${dia}`, nombre: s[0], inicio: s[1] } : null;
}
export async function abrirSesion({ sesion, paginas = PAGINAS, panel = {}, puente, pestanas, abrirPagina, atasAbierto, abrirAtas, atas, pausa = espera, intentos = 32 }) {
  const pasos = [], anotar = (paso, ok, detalle) => pasos.push({ paso, ok, detalle });
  let e = null; for (let i = 0; i < 12 && !e; i++) { e = await puente(); if (!e) await pausa(5000); }
  anotar('Puente', !!e, e ? 'encendido' : 'no responde');
  const abiertas = await pestanas();
  for (const [nombre, url, titulo] of paginas) {
    if (abiertas.some(x => x.toLowerCase().includes(titulo.toLowerCase()))) anotar(nombre, true, 'ya estaba abierta');
    else if (nombre === 'Academia' && !e) anotar(nombre, false, 'no se abre sin puente');
    else { await abrirPagina(url); anotar(nombre, true, 'abierta'); }
  }
  // ATAS va al final para quedar delante. Tarda: espera hasta ocho minutos sin lanzar una segunda copia.
  const estaba = await atasAbierto(); if (!estaba) await abrirAtas();
  let r = null; for (let i = 0; i < intentos; i++) { r = await atas(panel); if (r?.conectado && r.panel) break; await pausa(15000); }
  anotar('ATAS', !!r, r ? `${estaba ? 'ya estaba abierto' : 'abierto'} · ${r.perfil || 'sin perfil'}` : 'no responde');
  anotar('Conexión de ATAS', !!r?.conectado, r?.conectado ? 'conectada' : 'sin conexión: Menú → Conexiones');
  if (r && r.puente != null) anotar('Datos para grabar', r.puente >= 4, r.puente >= 4 ? 'cuatro gráficos del puente' : `faltan gráficos del puente (${r.puente} de 4): abre el perfil NQA 1`);
  if (r?.dobleFuente) anotar('Una sola fuente', false, 'Quantower también está abierto: puede duplicar la grabación');
  anotar('Panel', !!r?.panel, r?.panel ? 'visible' : 'no se pudo abrir');
  return { clave: sesion.clave, ok: pasos.every(x => x.ok), pasos };
}

/* ---- Windows, Chrome y ATAS reales ---- */
const ps = orden => new Promise(ok => execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', '[Console]::OutputEncoding=[Text.Encoding]::UTF8;' + orden], { windowsHide: true, timeout: 40000, encoding: 'utf8' }, (e, out) => ok(e ? '' : out)));
const lanzar = destino => new Promise(ok => { const p = spawn('explorer.exe', [destino], { detached: true, stdio: 'ignore' }); p.on('error', () => ok()); p.unref(); setTimeout(ok, 3000); });
const pestanas = async () => (await ps(`Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes;$A=[Windows.Automation.AutomationElement];$C='Windows.Automation.PropertyCondition';foreach($v in $A::RootElement.FindAll('Children',(New-Object $C($A::ClassNameProperty,'Chrome_WidgetWin_1')))){if($v.Current.Name -notmatch 'Google Chrome'){continue};foreach($t in $v.FindAll('Descendants',(New-Object $C($A::ControlTypeProperty,[Windows.Automation.ControlType]::TabItem)))){$t.Current.Name}}`)).split(/\r?\n/).filter(Boolean);
// Una conversación corta con ATAS por su conector de IA; siempre se cierra al terminar.
async function abrirLinea() {
  const p = spawn(process.execPath, [path.join(process.env.USERPROFILE, '.claude', 'atas-ia.mjs')], { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true }), pend = new Map(); let id = 0, cortada = false;
  p.on('close', () => { cortada = true; for (const f of pend.values()) f({ error: { message: 'conexión cortada' } }); });
  rl.createInterface({ input: p.stdout }).on('line', l => { try { const m = JSON.parse(l); pend.get(m.id)?.(m); } catch { /* línea ajena al protocolo */ } });
  p.stdin.on('error', () => {}); p.on('error', () => {});
  const pedir = (method, params) => new Promise((ok, no) => { if (cortada) return no(Error('conexión cortada')); const n = ++id, reloj = setTimeout(() => no(Error('sin respuesta')), 25000); pend.set(n, m => { clearTimeout(reloj); pend.delete(n); m.error ? no(Error(m.error.message)) : ok(m.result); }); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: n, method, params }) + '\n'); });
  const usar = async (name, args = {}) => { const r = await pedir('tools/call', { name, arguments: args }); const x = (r.content || []).map(c => c.text || '').join(''); if (r.isError) throw Error(x.slice(0, 200)); return JSON.parse(x); }, cerrar = () => { p.stdin.end(); p.kill(); };
  try {
    await pedir('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'claude-code', version: '1' } }); p.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
    return { usar, cerrar };
  } catch (e) { cerrar(); throw e; }
}
export async function conAtas(hacer) { const l = await abrirLinea(); try { return await hacer(l.usar); } finally { l.cerrar(); } }
// Para lecturas repetidas: conectar tarda de 1 a 10 s y leer, milésimas. Se mantiene una conexión y solo se rehace cuando falla.
export function lineaAtas(abrir = abrirLinea) {
  let l = null; const soltar = x => { if (l === x) l = null; x?.then(y => y.cerrar(), () => {}); };
  return { async leer(hacer) { const esta = l ??= abrir(); try { return await hacer((await esta).usar); } catch (e) { soltar(esta); throw e; } }, cerrar: () => soltar(l) };
}
async function atasReal(panel) {
  try { return await conAtas(async usar => {
    const v = await usar('workspace_get_overview'), conectado = !!(await usar('connectors_get_info')).connected?.some(c => c.connectionState === 'Connected');
    const VENTANAS = ['custom:nqacademy.panel', 'custom:nqacademy.lectura', 'custom:nqacademy.contexto', 'custom:nqacademy.grandes', 'custom:nqacademy.velocidad'], faltan = VENTANAS.filter(k => !v.modules.some(x => x.typeKey === k)); let abiertas = VENTANAS.length - faltan.length;
    if (faltan.length && v.modules.length && conectado) { // antes de conectar, el perfil aún se está cargando
      const c = ((await usar('instruments_search', { query: 'MNQ' })).items || []).filter(x => /^MNQ[HMUZ]\d$/.test(x.code)), usado = v.modules.map(x => x.instrument?.code).find(x => /^MNQ[HMUZ]\d$/.test(x || '')), it = c.find(x => x.code === usado) || c[0];
      for (const k of faltan) { const m = (await usar('modules_open', { typeKey: k, instrument: { code: /grandes|velocidad/.test(k) ? it.code.slice(1) : it.code, exchange: it.exchange }, placement: 'window' })).module;
      if (k === VENTANAS[0] && Object.keys(panel).length) await usar('settings_patch', { scope: 'module', moduleId: m.id, changes: panel });
      await usar('modules_set_always_on_top', { moduleId: m.id, enabled: true }); abiertas++; }
    }
    let puente = 0; for (const g of v.modules.filter(x => /^M?(NQ|ES)/.test(x.instrument?.code || ''))) try { if (JSON.stringify(await usar('module_get_details', { moduleId: g.moduleId || g.id })).includes('NQA · Puente')) puente++; } catch { /* módulo sin detalle */ }
    return { conectado, puente, dobleFuente: /quantower|starter/i.test(await ps("Get-Process | Where-Object { $_.Path -like '*\\Quantower\\*' } | ForEach-Object ProcessName")), panel: abiertas === VENTANAS.length, perfil: v.workspace?.name || v.workspace || v.name || '' };
  }); } catch { return null; }
}
const leer = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); } catch { return d; } };
export async function principal({ ahora = Date.now(), forzar = false } = {}) {
  const sesion = sesionCercana(ahora) || (forzar ? { clave: 'prueba-' + ahora, nombre: 'prueba' } : null), previo = leer(ESTADO, {});
  if (!sesion || (previo.clave === sesion.clave && previo.ok)) return null; // fuera de hora, festivo o ya abierta: no se reabre lo que la persona cerró
  const cfg = leer(CONFIG, {});
  const r = await abrirSesion({ sesion, panel: cfg.panel, pestanas, abrirPagina: lanzar, atas: atasReal,
    puente: () => fetch('http://127.0.0.1:8765/estado', { signal: AbortSignal.timeout(4000) }).then(x => x.ok).catch(() => false),
    atasAbierto: async () => /OFT\.PlatformX/.test(await ps("Get-Process OFT.PlatformX -ErrorAction SilentlyContinue | ForEach-Object ProcessName")),
    abrirAtas: () => lanzar(cfg.atas || 'C:\\Program Files\\ATAS X\\OFT.PlatformX.exe') });
  fs.writeFileSync(ESTADO, JSON.stringify({ ...r, hora: new Date().toISOString() }, null, 1));
  fs.appendFileSync(REGISTRO, r.pasos.map(x => `${new Date().toISOString()} ${r.clave} ${x.ok ? 'OK' : 'FALLO'} ${x.paso}: ${x.detalle}\n`).join(''));
  if (!r.ok) await enviarTelegram('⚠️ La apertura automática no quedó completa:\n' + r.pasos.filter(x => !x.ok).map(x => `· ${x.paso}: ${x.detalle}`).join('\n'));
  if (!r.ok && sesion.nombre !== 'londres') await ps("1..3 | ForEach-Object { [System.Media.SystemSounds]::Exclamation.Play(); Start-Sleep -Milliseconds 900 }");
  return r;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  const r = await principal({ forzar: process.argv.includes('--forzar') });
  console.log(r ? r.pasos.map(x => `${x.ok ? 'OK' : 'FALLO'} · ${x.paso}: ${x.detalle}`).join('\n') : 'Nada que abrir ahora.'); process.exit(r && !r.ok ? 2 : 0);
}
