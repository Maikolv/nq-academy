// Proceso aislado por el CLI: parseo síncrono sobre HTML local, sin fallback remoto.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
const require = createRequire(new URL('../herramientas/documentos/package.json', import.meta.url));
globalThis.fetch = () => { throw Error('Este lector no admite solicitudes de red.'); };
const Defuddle = require('defuddle'), { parseHTML } = require('linkedom');
const [input, originalUrl = ''] = process.argv.slice(2);
try {
  const stat = fs.statSync(input); if (!stat.isFile() || stat.size > 2 * 1024 * 1024) throw Error('HTML inválido o mayor que 2 MiB.');
  const html = fs.readFileSync(input, 'utf8'), { document } = parseHTML(html);
  const result = new Defuddle(document, { url: originalUrl || 'https://documento-local.invalid/', debug: false, markdown: false }).parse();
  const clean = parseHTML('<html><body>' + (result.content || '') + '</body></html>').document;
  clean.querySelectorAll('script,style,iframe,object,embed,noscript').forEach(node => node.remove());
  // Mantiene separación de párrafos y filas sin insertar HTML en la aplicación.
  for (const node of clean.querySelectorAll('p,div,section,article,h1,h2,h3,h4,li,tr,br')) node.appendChild(clean.createTextNode('\n'));
  const text = (clean.body.textContent || '').replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!text || text.length > 50000) throw Error('No hay texto útil o supera 50.000 caracteres; divide el documento.');
  const title = String(result.title || path.basename(input)).trim().slice(0, 160), filename = path.basename(input).slice(0, 160);
  const source = { filename, url: originalUrl, parser: 'defuddle', version: '0.19.6' };
  const id = createHash('sha256').update(JSON.stringify([title, text, source])).digest('hex');
  const report = { app: 'nq-academy-documento', v: 1, id, title, text, source, createdAt: new Date().toISOString() };
  process.stdout.write(JSON.stringify(report));
} catch (e) { console.error(e.message); process.exitCode = 1; }
