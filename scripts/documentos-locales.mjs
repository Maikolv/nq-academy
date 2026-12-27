// node scripts/documentos-locales.mjs --input archivo.html|archivo.pdf --out documento.json [--source https://...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';

export async function extraerDocumento({ input, source = '', out, timeout = 60000, voice = 'auto' }) {
  if (!input || !out || /^https?:/i.test(input)) throw Error('Indica un archivo local y una salida JSON nueva.');
  const original = path.resolve(input), target = path.resolve(out);
  const pdf = /\.pdf$/i.test(original);
  const image = /\.(png|jpe?g|bmp|tiff?)$/i.test(original), speech = /\.wav$/i.test(original), native = image || speech;
  if (!['auto', 'windows', 'whisper'].includes(voice)) throw Error('El lector de voz debe ser auto, windows o whisper.');
  const voicePython = fileURLToPath(new URL('../herramientas/documentos-voz/.venv/Scripts/python.exe', import.meta.url));
  const voiceConfig = fileURLToPath(new URL('../herramientas/documentos-voz/modelo-local.json', import.meta.url));
  const whisper = speech && (voice === 'whisper' || (voice === 'auto' && fs.existsSync(voicePython) && fs.existsSync(voiceConfig)));
  if (whisper && (!fs.existsSync(voicePython) || !fs.existsSync(voiceConfig))) throw Error('Falta el lector o modelo de voz local; no se descarga automáticamente.');
  if ((!pdf && !native && !/\.html?$/i.test(original)) || !/\.json$/i.test(target) || original === target) throw Error('La entrada debe ser HTML, PDF, imagen o WAV y la salida un JSON distinto.');
  if (native && process.platform !== 'win32') throw Error('OCR y voz locales requieren Windows y su idioma ya instalado.');
  const limit = (pdf || native ? 8 : 2) * 1024 * 1024;
  const stat = fs.statSync(original); if (!stat.isFile() || stat.size > limit) throw Error(`Archivo inválido o mayor que ${limit / 1024 / 1024} MiB.`);
  if (source) { const url = new URL(source); if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw Error('La fuente debe ser HTTP/HTTPS sin credenciales; solo se guarda como referencia.'); }
  if (fs.existsSync(target)) throw Error('La salida ya existe. Elige otro nombre; no se sobrescribe.');
  if (!Number.isFinite(timeout) || timeout < 100 || timeout > 60000) throw Error('Plazo inválido.');
  const worker = fileURLToPath(new URL(whisper ? './documentos-voz.py' : native ? './documentos-windows.ps1' : pdf ? './documentos-pdf.py' : './documentos-worker.mjs', import.meta.url));
  const executable = whisper ? voicePython : native ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe') : pdf ? fileURLToPath(new URL(process.platform === 'win32' ? '../herramientas/documentos-pdf/.venv/Scripts/python.exe' : '../herramientas/documentos-pdf/.venv/bin/python', import.meta.url)) : process.execPath;
  if (!fs.existsSync(executable)) throw Error('Falta el motor PDF local; restaura el entorno indicado en DOCUMENTOS_LOCALES.md.');
  const args = whisper ? [worker, original] : native ? ['-NoProfile', '-NonInteractive', '-File', worker, '-Modo', image ? 'ocr' : 'speech', '-Archivo', original] : pdf ? [worker, original, source] : ['--max-old-space-size=128', worker, original, source];
  const text = await new Promise((resolve, reject) => execFile(executable, args, { windowsHide: true, timeout, maxBuffer: 512 * 1024, env: pdf ? { ...process.env, FIRECRAWL_API_KEY: '', RAYON_NUM_THREADS: '1', PYTHONUTF8: '1' } : process.env }, (error, stdout, stderr) => {
    if (error) reject(Error(error.killed ? 'El lector agotó el tiempo máximo.' : (stderr.trim() || error.message)));
    else resolve(stdout);
  }));
  let report = JSON.parse(text.replace(/^\uFEFF/, ''));
  if (native) {
    if (report.parser !== (whisper ? 'faster-whisper' : image ? 'windows-ocr' : 'windows-speech') || typeof report.text !== 'string' || !report.text.trim() || report.text.length > 50000) throw Error('Texto reconocido vacío o no compatible.');
    const title = path.basename(original, path.extname(original)).slice(0, 160), content = report.text.trim(), reference = { filename: path.basename(original).slice(0, 160), url: source, parser: report.parser, version: `${report.version}-${report.language}` };
    report = { app: 'nq-academy-documento', v: 1, id: createHash('sha256').update(JSON.stringify([title, content, reference])).digest('hex'), title, text: content, source: reference, createdAt: new Date().toISOString() };
  }
  if (report.app !== 'nq-academy-documento' || report.v !== 1 || !report.text) throw Error('Respuesta del lector inválida.');
  fs.writeFileSync(target, JSON.stringify(report, null, 2), { encoding: 'utf8', flag: 'wx' });
  return { output: target, id: report.id, characters: report.text.length, parser: report.source.parser };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2), options = {};
    for (let i = 0; i < args.length; i += 2) { if (!['--input', '--out', '--source', '--voice'].includes(args[i]) || !args[i + 1] || options[args[i]]) throw Error('Usa --input archivo --out nuevo.json [--source URL] [--voice auto|windows|whisper].'); options[args[i]] = args[i + 1]; }
    console.log(JSON.stringify(await extraerDocumento({ input: options['--input'], out: options['--out'], source: options['--source'], voice: options['--voice'] }), null, 2));
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
