import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { extraerDocumento } from './documentos-locales.mjs';
const python = new URL(process.platform === 'win32' ? '../herramientas/documentos-pdf/.venv/Scripts/python.exe' : '../herramientas/documentos-pdf/.venv/bin/python', import.meta.url);
const installed = fs.existsSync(python);

function pdfText(text) {
  const body = `BT /F1 12 Tf 50 750 Td (${text}) Tj ET`;
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', `<< /Length ${Buffer.byteLength(body)} >>\nstream\n${body}\nendstream`];
  let result = '%PDF-1.4\n', offsets = [0];
  objects.forEach((obj, i) => { offsets.push(Buffer.byteLength(result)); result += `${i + 1} 0 obj\n${obj}\nendobj\n`; });
  const start = Buffer.byteLength(result); result += `xref\n0 6\n0000000000 65535 f \n` + offsets.slice(1).map(x => String(x).padStart(10, '0') + ' 00000 n \n').join('');
  return result + `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
}
test('PDF nativo: texto propio, ID estable, sin OCR y salida nueva', { timeout: 60000, skip: installed ? false : 'Motor PDF opcional no instalado' }, async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nqa-pdf-test-')); t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const input = path.join(dir, 'propio.pdf'), out = path.join(dir, 'documento.json');
  fs.writeFileSync(input, pdfText('Documento propio para NQ Academy. Solo lectura local.'), 'ascii');
  const first = await extraerDocumento({ input, out, timeout: 25000 });
  assert.equal(first.parser, 'pdf-inspector'); const report = JSON.parse(fs.readFileSync(out, 'utf8'));
  assert.match(report.text, /Documento propio/); assert.equal(report.source.version, '1.21.0'); assert.equal(report.source.filename, 'propio.pdf');
  const copy = path.join(dir, 'otro.json'); await extraerDocumento({ input, out: copy, timeout: 25000 }); assert.equal(JSON.parse(fs.readFileSync(copy, 'utf8')).id, report.id);
  await assert.rejects(extraerDocumento({ input, out }), /ya existe/);
});
test('PDF nativo: archivos invalidos no crean informes falsos', { timeout: 30000, skip: installed ? false : 'Motor PDF opcional no instalado' }, async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nqa-pdf-test-')); t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const input = path.join(dir, 'roto.pdf'), out = path.join(dir, 'salida.json'); fs.writeFileSync(input, 'No es un PDF');
  await assert.rejects(extraerDocumento({ input, out })); assert.equal(fs.existsSync(out), false);
});
