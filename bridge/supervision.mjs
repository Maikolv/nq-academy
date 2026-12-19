// Supervisión local de la grabación. No conoce cuentas ni órdenes; no se activa en demo/repetición.
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sesionDia } from './calendario.mjs';

export function fechaLocal(ahora) {
  const d = new Date(ahora), dos = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}
const habil = d => !sesionDia(fechaLocal(d))?.sin_sesion;
export function avisoCorte(ahora, ultimo, avisado) {
  const d = new Date(ahora), m = d.getHours() * 60 + d.getMinutes();
  return !avisado && habil(d) && m >= 505 && m < sesionDia(fechaLocal(d)).cierre_minutos && ahora - ultimo > 120000;
}
export function tocaRevisar(ahora, hecho) {
  const d = new Date(ahora), dia = fechaLocal(ahora);
  return habil(d) && d.getHours() * 60 + d.getMinutes() >= sesionDia(dia).cierre_minutos + 1 && hecho !== dia ? dia : '';
}
export function ultimoDiaCerrado(ahora) {
  const d = new Date(ahora);
  if (!tocaRevisar(ahora, '')) d.setDate(d.getDate() - 1);
  while (!habil(d)) d.setDate(d.getDate() - 1);
  d.setHours(12, 0, 0, 0);
  return d;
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
    d.setDate(d.getDate() - 1);
  }
  return '';
}

export async function ejecutarRevision(grabar, dia) {
  const sesion = sesionDia(dia);
  if (!sesion || sesion.sin_sesion) return { codigo: 0, texto: 'SIN_SESION: ' + dia + '\n' };
  const archivo = path.join(grabar, `eventos-${dia}.jsonl`);
  const cierre = String(Math.floor(sesion.cierre_minutos / 60)).padStart(2, '0') + ':' + String(sesion.cierre_minutos % 60).padStart(2, '0');
  if (!fs.existsSync(archivo)) return { codigo: 2, texto: `INCOMPLETA: sesión de 8:30 a ${cierre} · MNQ\nNo existe el archivo de grabación ${path.basename(archivo)}. No se pueden medir duración ni cortes.\n` };
  return new Promise((resolve, reject) => {
    execFile(process.execPath, [fileURLToPath(new URL('./revisar-dia.mjs', import.meta.url)), archivo, '--simbolo', 'MNQ'], { encoding: 'utf8' }, (error, salida, errores) => {
      const codigo = error ? error.code : 0;
      if (codigo !== 0 && codigo !== 2) return reject(new Error(errores || error?.message || 'La revisión no terminó.'));
      resolve({ codigo, texto: salida });
    });
  });
}

export function crearSupervision({ grabar, activo, ahora = Date.now, revisar = ejecutarRevision, sonido = async () => ({ ok: false, detalle: 'sonido no disponible' }), registrar = console.error }) {
  const estado = { activa: Boolean(activo), ultimoDato: ahora(), ultimaRevision: null, revisionEnCurso: '', ultimoCorte: null };
  let avisado = false, trabajo = null, reintentar = 0;
  const recibido = () => {
    const t = ahora();
    if (avisado && estado.ultimoCorte) estado.ultimoCorte.hasta = t;
    estado.ultimoDato = t; avisado = false;
  };
  async function pulso() {
    if (!estado.activa) return;
    const t = ahora();
    if (avisoCorte(t, estado.ultimoDato, avisado)) {
      avisado = true;
      const corte = estado.ultimoCorte = { detectado: t, desde: estado.ultimoDato, hasta: null, sonido: 'pendiente' };
      registrar('Sin datos desde ' + new Date(corte.desde).toLocaleString('es', { hour12: false }) + '.');
      Promise.resolve().then(sonido).then(r => { corte.sonido = (r.ok ? 'comando completado' : 'ERROR') + ': ' + r.detalle; }, e => { corte.sonido = 'ERROR: ' + e.message; });
    }
    if (trabajo) return trabajo;
    if (t < reintentar) return;
    let dia;
    try { dia = revisionPendiente(t, grabar); }
    catch (e) { estado.ultimaRevision = { dia: '', hora: ahora(), resultado: 'ERROR', detalle: e.message }; reintentar = t + 60000; registrar('No pude buscar informes pendientes: ' + e.message); return; }
    if (!dia) return;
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
      } catch (e) {
        estado.ultimaRevision = { dia, hora: ahora(), resultado: 'ERROR', detalle: e.message };
        reintentar = ahora() + 60000;
        registrar(`Revisión ${dia}: ERROR: ${e.message}`);
      } finally { estado.revisionEnCurso = ''; trabajo = null; }
    });
    return trabajo;
  }
  const hora = t => new Date(t).toLocaleString('es', { hour12: false });
  const texto = () => {
    if (!estado.activa) return 'Supervisión de grabación: inactiva\n';
    const r = estado.ultimaRevision, c = estado.ultimoCorte;
    return 'Grabación local: activa\nRevisión automática: lun-vie desde 15:01 (hora local); recupera días pendientes\nAviso de corte: solo sonido, sin ventana, lun-vie 08:25-15:00 (hora local)\n' +
      `Revisión en curso: ${estado.revisionEnCurso || 'ninguna'}\n` +
      'Última revisión (este arranque): ' + (r ? `${hora(r.hora)} · día ${r.dia || 'desconocido'} · ${r.resultado} · ${r.detalle}` : 'ninguna; no se ha ejecutado') + '\n' +
      'Último corte (este arranque): ' + (c ? `detectado ${hora(c.detectado)}; sin datos desde ${hora(c.desde)}; ${c.hasta ? 'recuperado ' + hora(c.hasta) : 'sin recuperar'}; sonido ${c.sonido}` : 'ninguno detectado') + '\n';
  };
  return { estado, recibido, pulso, texto };
}
