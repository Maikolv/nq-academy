// Supervisión local de la grabación. No conoce cuentas ni órdenes; no se activa en demo/repetición.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sesionDia, fechaMexico, diaAnterior } from './calendario.mjs';

export function fechaLocal(ahora) {
  return fechaMexico(ahora);
}
const habil = d => !sesionDia(fechaLocal(d))?.sin_sesion;
export function avisoCorte(ahora, ultimo, avisado) {
  const s = sesionDia(fechaLocal(ahora));
  return !avisado && !s.sin_sesion && ahora >= s.inicio_ms && ahora < s.cierre_ms && ahora - Math.max(ultimo, s.inicio_ms) > 120000;
}
export function tocaRevisar(ahora, hecho) {
  const dia = fechaLocal(ahora), s = sesionDia(dia);
  return !s.sin_sesion && +ahora >= s.revision_ms && hecho !== dia ? dia : '';
}
export function ultimoDiaCerrado(ahora) {
  let dia = fechaLocal(ahora);
  if (!tocaRevisar(ahora, '')) dia = diaAnterior(dia);
  while (sesionDia(dia).sin_sesion) dia = diaAnterior(dia);
  return new Date(dia + 'T18:00:00Z');
}
const informe = (grabar, dia) => path.join(path.dirname(grabar), `fase5-${dia}.txt`);
function informeValido(archivo) {
  if (!fs.existsSync(archivo) || !fs.statSync(archivo).isFile()) return false;
  const fd = fs.openSync(archivo, 'r'), inicio = Buffer.alloc(64);
  try { return /^\uFEFF?(COMPLETA|INCOMPLETA):/.test(inicio.subarray(0, fs.readSync(fd, inicio, 0, inicio.length, 0)).toString('utf8')); }
  finally { fs.closeSync(fd); }
}

// Recupera primero el día hábil cerrado más reciente sin informe; después, los anteriores
// hasta la primera grabación disponible. No inventa informes anteriores a esa carpeta.
export function revisionPendiente(ahora, grabar) {
  const d = ultimoDiaCerrado(ahora), ultimo = fechaLocal(d);
  const dias = fs.readdirSync(grabar).map(f => /^eventos-(\d{4}-\d{2}-\d{2})\.jsonl$/.exec(f)?.[1]).filter(f => f && f <= ultimo).sort();
  const primero = dias[0] || ultimo;
  while (fechaLocal(d) >= primero) {
    const dia = fechaLocal(d), f = informe(grabar, dia);
    if (habil(d) && !informeValido(f)) return dia;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return '';
}

export async function ejecutarRevision(grabar, dia) {
  const sesion = sesionDia(dia);
  if (!sesion || sesion.sin_sesion) return { codigo: 0, texto: 'SIN_SESION: ' + dia + '\n' };
  const archivo = path.join(grabar, `eventos-${dia}.jsonl`);
  const cierre = String(Math.floor(sesion.cierre_minutos / 60)).padStart(2, '0') + ':' + String(sesion.cierre_minutos % 60).padStart(2, '0');
  const inicio = String(Math.floor(sesion.inicio_minutos / 60)).padStart(2, '0') + ':' + String(sesion.inicio_minutos % 60).padStart(2, '0');
  if (!fs.existsSync(archivo)) return { codigo: 2, texto: `INCOMPLETA: sesión de ${inicio} a ${cierre} America/Mexico_City · MNQ\nNo existe el archivo de grabación ${path.basename(archivo)}. No se pueden medir duración ni cortes.\n` };
  return new Promise((resolve, reject) => {
    execFile(process.execPath, [fileURLToPath(new URL('./revisar-dia.mjs', import.meta.url)), archivo, '--simbolo', 'MNQ'], { encoding: 'utf8', windowsHide: true }, (error, salida, errores) => {
      const codigo = error ? error.code : 0;
      if (codigo !== 0 && codigo !== 2) return reject(new Error(errores || error?.message || 'La revisión no terminó.'));
      resolve({ codigo, texto: salida });
    });
  });
}

export function crearSupervision({ grabar, activo, ahora = Date.now, revisar = ejecutarRevision, sonido = async () => ({ ok: false, detalle: 'sonido no disponible' }), registrar = console.error, laboratorio = async opciones => (await import('./laboratorio-auto.mjs')).ejecutarLaboratorioAutomatico(opciones) }) {
  const inicio = ahora(), contratos = ['NQ', 'MNQ', 'ES', 'MES'];
  const por_contrato = Object.fromEntries(contratos.map(s => [s, { ultimoDato: null, ultimoCorte: null, corte_activo: false }]));
  const estado = { activa: Boolean(activo), ultimoDato: inicio, ultimaRevision: null, revisionEnCurso: '', ultimoCorte: null, por_contrato,
    get cortes_activos() { return contratos.filter(s => por_contrato[s].corte_activo); },
    // Compatibilidad con consumidores antiguos: la bandera global indica caída de TODO el flujo.
    // Un corte aislado degrada solo feed[contrato], no los otros tres.
    get corte_activo() { return this.cortes_activos.length === contratos.length; } };
  const avisadoDia = {};
  let trabajo = null, reintentar = 0, sonidos = Promise.resolve();
  let siguienteLaboratorio = 0, ultimoMotivo = '';
  async function comprobarLaboratorio(t) {
    if(t<siguienteLaboratorio)return;siguienteLaboratorio=t+60000;
    try { const r=await laboratorio({grabar,ahora:t});estado.laboratorio={hora:t,...r};const motivo=r.estado+': '+r.motivo;if(motivo!==ultimoMotivo){registrar('Laboratorio '+motivo);ultimoMotivo=motivo;} }
    catch(error){estado.laboratorio={hora:t,estado:'ERROR',motivo:error.message};if(error.message!==ultimoMotivo){registrar('Laboratorio ERROR: '+error.message);ultimoMotivo=error.message;}}
  }
  const recibido = evento => {
    if (!estado.activa || !evento || !contratos.includes(evento.symbol) || !['trade', 'book'].includes(evento.type)) return false;
    const p = por_contrato[evento.symbol];
    const t = ahora();
    if (p.corte_activo) p.ultimoCorte.hasta = t;
    p.ultimoDato = t; p.corte_activo = false; delete avisadoDia[evento.symbol];
    estado.ultimoDato = t;
    return true;
  };
  async function pulso() {
    if (!estado.activa) return;
    const t = ahora();
    const diaActual = fechaLocal(t);
    for (const symbol of contratos) {
      const p = por_contrato[symbol], ultimo = p.ultimoDato ?? inicio;
      if (!avisoCorte(t, ultimo, avisadoDia[symbol] === diaActual)) continue;
      avisadoDia[symbol] = diaActual; p.corte_activo = true;
      const corte = p.ultimoCorte = estado.ultimoCorte = { symbol, detectado: t, desde: Math.max(ultimo, sesionDia(diaActual).inicio_ms), hasta: null, sonido: 'pendiente' };
      registrar(symbol + ': sin datos desde ' + new Date(corte.desde).toLocaleString('es', { hour12: false, timeZone: 'America/Mexico_City' }) + '.');
      // Serializados para que varios contratos caídos no superpongan sus sonidos.
      // Cada resultado pertenece al corte que lo pidió, aunque llegue tras una recuperación.
      sonidos = sonidos.then(() => sonido(corte)).then(r => { corte.sonido = (r.ok ? 'comando completado' : 'ERROR') + ': ' + r.detalle; }).catch(e => { corte.sonido = 'ERROR: ' + e.message; });
    }
    if (trabajo) return trabajo;
    if (t < reintentar) return;
    let dia;
    try { dia = revisionPendiente(t, grabar); }
    catch (e) { estado.ultimaRevision = { dia: '', hora: ahora(), resultado: 'ERROR', detalle: e.message }; reintentar = t + 60000; registrar('No pude buscar informes pendientes: ' + e.message); return; }
    if (!dia) { await comprobarLaboratorio(t); return; }
    estado.revisionEnCurso = dia;
    // Se reserva antes de llamar al trabajador: dos pulsos no pueden revisar el mismo archivo a la vez.
    trabajo = Promise.resolve().then(async () => {
      try {
        const r = await revisar(grabar, dia), resultado = /^(COMPLETA|INCOMPLETA):/.exec(r.texto || '')?.[1];
        if (!resultado || r.codigo !== (resultado === 'COMPLETA' ? 0 : 2)) throw new Error('Resultado de revisión inválido.');
        const destino = informe(grabar, dia), temporal = destino + '.tmp';
        await fs.promises.writeFile(temporal, r.texto, 'utf8');
        await fs.promises.rename(temporal, destino);
        estado.ultimaRevision = { dia, hora: ahora(), resultado, detalle: r.texto.split(/\r?\n/)[0], archivo: destino };
        registrar(`Revisión ${dia}: ${resultado}; informe guardado.`);
        await comprobarLaboratorio(ahora());
      } catch (e) {
        estado.ultimaRevision = { dia, hora: ahora(), resultado: 'ERROR', detalle: e.message };
        reintentar = ahora() + 60000;
        registrar(`Revisión ${dia}: ERROR: ${e.message}`);
      } finally { estado.revisionEnCurso = ''; trabajo = null; }
    });
    return trabajo;
  }
  const hora = t => new Date(t).toLocaleString('es', { hour12: false, timeZone: 'America/Mexico_City' });
  const texto = () => {
    if (!estado.activa) return 'Supervisión de grabación: inactiva\n';
    const r = estado.ultimaRevision, c = estado.ultimoCorte;
    return 'Grabación local: activa · día America/Mexico_City\nRevisión automática: cierre RTH + 1 min America/New_York (15:01 México invierno; 14:01 verano); recupera días pendientes\nAviso de corte: solo sonido, sin ventana, sesión RTH 09:30-16:00 America/New_York; silencio >2 min dentro de sesión; independiente para NQ, MNQ, ES y MES\n' +
      `Revisión en curso: ${estado.revisionEnCurso || 'ninguna'}\n` +
      'Laboratorio (este arranque): ' + (estado.laboratorio ? `${hora(estado.laboratorio.hora)} · ${estado.laboratorio.estado} · ${estado.laboratorio.motivo}` : 'sin comprobar') + '\n' +
      'Última revisión (este arranque): ' + (r ? `${hora(r.hora)} · día ${r.dia || 'desconocido'} · ${r.resultado} · ${r.detalle}` : 'ninguna; no se ha ejecutado') + '\n' +
      'Último corte (este arranque): ' + (c ? `${c.symbol}; detectado ${hora(c.detectado)}; sin datos desde ${hora(c.desde)}; ${c.hasta ? 'recuperado ' + hora(c.hasta) : 'sin recuperar'}; sonido ${c.sonido}` : 'ninguno detectado') + '\n' +
      contratos.map(s => { const p = por_contrato[s], corte = p.ultimoCorte; return `${s}: último dato ${p.ultimoDato === null ? 'no recibido' : hora(p.ultimoDato)}; último corte ${corte ? `${hora(corte.detectado)}; ${p.corte_activo ? 'sin recuperar' : 'recuperado ' + hora(corte.hasta)}; sonido ${corte.sonido}` : 'ninguno detectado'}`; }).join('\n') + '\n';
  };
  return { estado, recibido, pulso, texto };
}
