// node scripts/documentos-locales.mjs --input archivo.html|archivo.pdf --out documento.json [--source https://...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';

export async function extraerDocumento({ input, source = '', out, timeout = 15000 }) {
  if (!input || !out || /^https?:/i.test(input)) throw Error('Indica un archivo HTML/PDF local y una salida JSON nueva.');
  const original = path.resolve(input), target = path.resolve(out);
  const pdf = /\.pdf$/i.test(original);
  if ((!pdf && !/\.html?$/i.test(original)) || !/\.json$/i.test(target) || original === target) throw Error('La entrada debe ser HTML/PDF y la salida un JSON distinto.');
  const limit = (pdf ? 8 : 2) * 1024 * 1024;
  const stat = fs.statSync(original); if (!stat.isFile() || stat.size > limit) throw Error(`Archivo inválido o mayor que ${pdf ? 8 : 2} MiB.`);
  if (source) { const url = new URL(source); if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw Error('La fuente debe ser HTTP/HTTPS sin credenciales; solo se guarda como referencia.'); }
  if (fs.existsSync(target)) throw Error('La salida ya existe. Elige otro nombre; no se sobrescribe.');
  if (!Number.isFinite(timeout) || timeout < 100 || timeout > 60000) throw Error('Plazo inválido.');
  const worker = fileURLToPath(new URL(pdf ? './documentos-pdf.py' : './documentos-worker.mjs', import.meta.url));
  const executable = pdf ? fileURLToPath(new URL(process.platform === 'win32' ? '../herramientas/documentos-pdf/.venv/Scripts/python.exe' : '../herramientas/documentos-pdf/.venv/bin/python', import.meta.url)) : process.execPath;
  if (!fs.existsSync(executable)) throw Error('Falta el motor PDF local; restaura el entorno indicado en DOCUMENTOS_LOCALES.md.');
  const args = pdf ? [worker, original, source] : ['--max-old-space-size=128', worker, original, source];
  const text = await new Promise((resolve, reject) => execFile(executable, args, { windowsHide: true, timeout, maxBuffer: 512 * 1024, env: pdf ? { ...process.env, FIRECRAWL_API_KEY: '', RAYON_NUM_THREADS: '1', PYTHONUTF8: '1' } : process.env }, (error, stdout, stderr) => {
    if (error) reject(Error(error.killed ? 'El lector agotó el tiempo máximo.' : (stderr.trim() || error.message)));
    else resolve(stdout);
  }));
  const report = JSON.parse(text); if (report.app !== 'nq-academy-documento' || report.v !== 1 || !report.text) throw Error('Respuesta del lector inválida.');
  fs.writeFileSync(target, JSON.stringify(report, null, 2), { encoding: 'utf8', flag: 'wx' });
  return { output: target, id: report.id, characters: report.text.length, parser: report.source.parser };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2), options = {};
    for (let i = 0; i < args.length; i += 2) { if (!['--input', '--out', '--source'].includes(args[i]) || !args[i + 1] || options[args[i]]) throw Error('Usa --input archivo.html --out nuevo.json [--source URL].'); options[args[i]] = args[i + 1]; }
    console.log(JSON.stringify(await extraerDocumento({ input: options['--input'], out: options['--out'], source: options['--source'] }), null, 2));
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
