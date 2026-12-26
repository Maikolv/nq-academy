import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import vm from 'node:vm';
import { extraerDocumento } from './documentos-locales.mjs';
const source = fs.readFileSync(new URL('../src/documentos-locales.js', import.meta.url), 'utf8');
const api = vm.runInNewContext(source + ';({nqDocValidate,nqDocRead,nqDocPlan,nqDocBundle})', { TextEncoder, URL });
const fixture = () => ({ app: 'nq-academy-documento', v: 1, id: 'a'.repeat(64), title: 'Documento propio', text: 'Ejercicio descriptivo sin recomendaciones.', source: { filename: 'apunte.html', url: '', parser: 'defuddle', version: '0.19.6' }, createdAt: '2026-12-26T12:00:00Z' });
const plain = x => JSON.parse(JSON.stringify(x));
const installed = fs.existsSync(new URL('../herramientas/documentos/node_modules/defuddle/dist/index.js', import.meta.url));

test('Biblioteca local: contrato cerrado, exportación/importación y duplicados', () => {
  const doc = fixture(); doc.secreto = 'ignorado';
  const p = api.nqDocPlan([], api.nqDocRead(JSON.stringify(doc))); assert.equal(p.added, 1); assert.equal(p.documents[0].secreto, undefined);
  const bundle = JSON.stringify(api.nqDocBundle(p.documents)); assert.equal(api.nqDocPlan(p.documents, api.nqDocRead(bundle)).added, 0);
  assert.equal(api.nqDocPlan(p.documents, [fixture()]).duplicates, 1); assert.equal(p.documents.length, 1);
  const conflict = fixture(); conflict.text = 'distinto'; assert.throws(() => api.nqDocPlan(p.documents, [conflict]), /ID/);
});
test('Biblioteca local: limita tamaño, esquema, URLs con credenciales y cantidad', () => {
  for (const mutate of [d => d.v = 2, d => d.source.url = 'javascript:alert(1)', d => d.source.url = 'https://user:clave@example.com', d => d.text = '', d => d.source.filename = '../otro.html']) { const d = fixture(); mutate(d); assert.throws(() => api.nqDocValidate(d)); }
  assert.throws(() => api.nqDocRead('x'.repeat(2 * 1024 * 1024 + 1)), /2 MiB/);
  const many = Array.from({ length: 21 }, (_, i) => ({ ...fixture(), id: i.toString(16).padStart(64, '0') })); assert.throws(() => api.nqDocPlan([], many), /20 documentos/);
  assert.deepEqual(plain(api.nqDocRead(JSON.stringify(api.nqDocBundle([])))), []);
});

test('Defuddle real: extrae HTML local, no ejecuta scripts ni pide la URL de fuente', { timeout: 60000, skip: installed ? false : 'Motor opcional no instalado; ejecutar npm ci en herramientas/documentos para probarlo' }, async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nqa-doc-test-')); t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  let requests = 0; const server = http.createServer((req, res) => { requests++; res.end('no usar'); }); await new Promise(r => server.listen(0, '127.0.0.1', r)); t.after(() => new Promise(r => server.close(r)));
  const input = path.join(dir, 'propio.html'), out = path.join(dir, 'documento.json');
  const paragraph = 'Este apunte es una muestra original sobre la organización del diario. Describe fechas, cantidades y cálculos, sin decidir operaciones. ';
  fs.writeFileSync(input, '<html><head><title>Apunte de prueba propio</title></head><body><nav>MENU AJENO</nav><article><h1>Mi apunte</h1>' + '<p>' + paragraph.repeat(12) + '</p><p>Segundo párrafo.</p><script>fetch("http://127.0.0.1:' + server.address().port + '/script");</script></article></body></html>');
  const url = `http://127.0.0.1:${server.address().port}/solo-referencia`;
  const result = await extraerDocumento({ input, out, source: url, timeout: 25000 });
  assert.equal(result.parser, 'defuddle'); assert.equal(requests, 0);
  const doc = api.nqDocRead(fs.readFileSync(out, 'utf8'))[0]; assert.match(doc.text, /muestra original/); assert.doesNotMatch(doc.text, /<script>|fetch\(/); assert.equal(doc.source.url, url); assert.equal(doc.source.filename, 'propio.html');
  const copy = path.join(dir, 'otra.json'); await extraerDocumento({ input, out: copy, source: url, timeout: 25000 }); assert.equal(JSON.parse(fs.readFileSync(copy, 'utf8')).id, doc.id);
  await assert.rejects(extraerDocumento({ input, out, source: url }), /ya existe/); assert.equal(requests, 0);
});
test('Lector local: rechaza descarga remota, archivo incorrecto y fuente con credenciales', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nqa-doc-test-')); t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const input = path.join(dir, 'propio.html'); fs.writeFileSync(input, '<p>Prueba propia</p>');
  for (const options of [{ input: 'https://example.com/doc.html', out: path.join(dir, 'a.json') }, { input, out: input }, { input, out: path.join(dir, 'b.json'), source: 'https://user:password@example.com' }]) await assert.rejects(extraerDocumento(options));
});
