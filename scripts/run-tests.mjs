// Un único comando en PowerShell, Linux y CI; sin expansión de comodines del shell.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, execFile } from 'node:child_process';

export function descubrir(root) {
  const files = [];
  const visitar = dir => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const f = path.join(dir, e.name);
      if (e.isDirectory()) visitar(f);
      else if (e.isFile() && e.name.endsWith('.test.mjs')) files.push(f);
    }
  };
  for (const dir of ['scripts', 'bridge']) visitar(path.join(root, dir));
  return files.sort();
}
export async function ejecutar({ root, minimo = 183, salida = s => process.stdout.write(s), plazo_ms = 540000 }) {
  if (!Number.isFinite(plazo_ms) || plazo_ms <= 0) throw Error('Plazo de pruebas inválido');
  const files = descubrir(root);
  salida(`Descubrimiento recursivo: ${files.length} archivos de pruebas. Mínimo: ${minimo} casos.\n`);
  if (!files.length) return { codigo: 1, encontradas: 0, motivo: 'No hay archivos de pruebas' };
  // Cada ejecución es un runner independiente. La marca heredada del runner padre
  // hace que Node omita los archivos al probar este mismo runner desde node:test.
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;
  // Chrome, csc y PowerShell compiten por la misma RAM: un archivo cada vez, en ambos sistemas.
  const child = spawn(process.execPath, ['--test', '--test-concurrency=1', '--test-reporter=tap', ...files], {
    cwd: root, env, windowsHide: true, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe']
  });
  let tail = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', s => { salida(s); tail = (tail + s).slice(-16384); });
  child.stderr.setEncoding('utf8'); child.stderr.on('data', salida);
  const estado = await new Promise(resolve => {
    let agotado = false, finalizado = false, respaldo;
    const terminar = resultado => { if (finalizado) return; finalizado = true; clearTimeout(reloj); clearTimeout(respaldo); resolve({ ...resultado, agotado }); };
    const reloj = setTimeout(() => {
      agotado = true; salida(`Tiempo máximo de batería agotado (${plazo_ms} ms); se detiene solo su proceso hijo y descendientes.\n`);
      if (process.platform === 'win32' && child.pid) execFile('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, timeout: 5000 }, () => { if (!finalizado) child.kill(); });
      else { try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } }
      respaldo = setTimeout(() => { child.stdout.destroy(); child.stderr.destroy(); terminar({ code: 1, signal: 'TIEMPO_AGOTADO' }); }, 7000);
    }, plazo_ms);
    child.once('error', e => terminar({ code: 1, error: e.message }));
    child.once('close', (code, signal) => terminar({ code, signal }));
  });
  const numero = label => Number(new RegExp(`^# ${label} (\\d+)$`, 'm').exec(tail)?.[1] ?? NaN);
  const encontradas = numero('tests'), aprobadas = numero('pass'), omitidas = numero('skipped'), fallidas = numero('fail'), canceladas = numero('cancelled');
  const ok = !estado.agotado && estado.code === 0 && encontradas >= minimo && fallidas === 0 && canceladas === 0 && aprobadas + omitidas === encontradas;
  const resultado = { codigo: ok ? 0 : 1, archivos: files.length, encontradas, aprobadas, omitidas, fallidas, ...estado };
  salida(`Puerta de pruebas: ${ok ? 'VERDE' : 'FALLIDA'} · ${JSON.stringify(resultado)}\n`);
  return resultado;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = (await ejecutar({ root: fileURLToPath(new URL('../', import.meta.url)) })).codigo; }
  catch (e) { console.error(e.message); process.exitCode = 1; }
}
