// Un único comando en PowerShell, Linux y CI; sin expansión de comodines del shell.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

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
export async function ejecutar({ root, minimo = 183, salida = s => process.stdout.write(s) }) {
  const files = descubrir(root);
  salida(`Descubrimiento recursivo: ${files.length} archivos de pruebas. Mínimo: ${minimo} casos.\n`);
  if (!files.length) return { codigo: 1, encontradas: 0, motivo: 'No hay archivos de pruebas' };
  // Cada ejecución es un runner independiente. La marca heredada del runner padre
  // hace que Node omita los archivos al probar este mismo runner desde node:test.
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;
  const child = spawn(process.execPath, ['--test', '--test-reporter=tap', ...files], {
    cwd: root, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe']
  });
  let tail = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', s => { salida(s); tail = (tail + s).slice(-16384); });
  child.stderr.setEncoding('utf8'); child.stderr.on('data', salida);
  const estado = await new Promise(resolve => {
    child.once('error', e => resolve({ code: 1, error: e.message }));
    child.once('close', (code, signal) => resolve({ code, signal }));
  });
  const numero = label => Number(new RegExp(`^# ${label} (\\d+)$`, 'm').exec(tail)?.[1] ?? NaN);
  const encontradas = numero('tests'), aprobadas = numero('pass'), omitidas = numero('skipped'), fallidas = numero('fail'), canceladas = numero('cancelled');
  const ok = estado.code === 0 && encontradas >= minimo && fallidas === 0 && canceladas === 0 && aprobadas + omitidas === encontradas;
  const resultado = { codigo: ok ? 0 : 1, archivos: files.length, encontradas, aprobadas, omitidas, fallidas, ...estado };
  salida(`Puerta de pruebas: ${ok ? 'VERDE' : 'FALLIDA'} · ${JSON.stringify(resultado)}\n`);
  return resultado;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = (await ejecutar({ root: fileURLToPath(new URL('../', import.meta.url)) })).codigo; }
  catch (e) { console.error(e.message); process.exitCode = 1; }
}
