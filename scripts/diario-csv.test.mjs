import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../src/diario.js', import.meta.url), 'utf8') + '\n' + fs.readFileSync(new URL('../src/diario-import.js', import.meta.url), 'utf8');
function api(extra = {}) { return vm.runInNewContext(source + ';({journalNet,journalStats,journalCsvRestoreFields,journalCsvRead,journalCsvPreview,journalCsvPlan,journalCsvMerge,journalCsvExport,journalCsvWire})', { TextEncoder, ...extra }); }
const a = api();
const head = 'fecha,contrato,direccion,setup,entrada,stop,salida,contratos,plan,nota,hora_ny,id,costos_totales_usd,contrato_vencimiento';
const line = '2026-12-21,MNQ,long,Otro,100,90,110,1,si,nota,10:00,A,4,MNQH7';
const csv = (...lines) => head + '\r\n' + (lines.length ? lines : [line]).join('\r\n');
const plain = x => JSON.parse(JSON.stringify(x));

test('CSV: BOM, separador punto y coma, comillas escapadas y notas multilínea', () => {
  const p = a.journalCsvPreview('\uFEFF' + head.replaceAll(',', ';') + '\r\n' + line.replace('nota', '"Una; nota con ""comillas""\ny otra línea"').replaceAll(',', ';'));
  assert.equal(p.errors.length, 0); assert.equal(p.entries[0].trade.note, 'Una; nota con "comillas"\ny otra línea');
  assert.equal(p.entries[0].trade.pnl_neto_usd, 16);
});

test('CSV: rechaza cabeceras incompletas, repetidas, comillas rotas y columnas sobrantes', () => {
  for (const text of ['fecha\n2026-12-21', 'fecha,fecha\nx,y', csv(line + '"'), csv().replace('"', '') + ',extra\n"sin cierre']) assert.throws(() => a.journalCsvPreview(text));
  const p = a.journalCsvPreview(csv(line + ',extra')); assert.equal(p.errors.length, 1); assert.equal(p.entries.length, 0);
});

test('CSV: fechas reales, instrumentos, dirección, cantidades y hora son estrictos', () => {
  for (const [from, to] of [['2026-12-21', '2026-02-30'], ['MNQ,long', 'ABC,long'], [',long,', ',inventado,'], [',1,si,', ',1.5,si,'], [',si,', ',quizá,'], ['10:00', '25:00'], [',100,90,110,', ',Infinity,90,110,'], [',100,90,110,', ',100,110,120,']]) {
    const p = a.journalCsvPreview(csv(line.replace(from, to))); assert.equal(p.errors.length, 1, to);
  }
});

test('CSV: vencimiento debe corresponder al instrumento y costos no se inventan', () => {
  assert.equal(a.journalCsvPreview(csv(line.replace('MNQH7', 'NQH7'))).errors.length, 1);
  assert.equal(a.journalCsvPreview(csv(line.replace(',4,MNQH7', ',-1,MNQH7'))).errors.length, 1);
  const t = a.journalCsvPreview(csv(line.replace(',4,MNQH7', ',,MNQH7'))).entries[0].trade;
  assert.equal(t.costos_totales_usd, undefined); assert.equal(t.pnl_neto_usd, undefined);
});

test('CSV: reimportación idempotente, preserva datos y no muta la lista original', () => {
  const p = a.journalCsvPreview(csv()), original = [{ id: 1, day: '2026-12-20', c: 'ES', note: 'conservar', captura: 'local' }];
  const copy = JSON.stringify(original), first = a.journalCsvMerge(p, original, 1);
  assert.equal(first.added, 1); assert.equal(first.list[1].id, 2); assert.equal(JSON.stringify(original), copy);
  assert.equal(first.list[0].captura, 'local'); const second = a.journalCsvMerge(p, first.list, 2);
  assert.equal(second.added, 0); assert.equal(second.duplicates, 1); assert.equal(second.list.length, 2);
});

test('CSV: dos operaciones iguales con IDs distintos se conservan; ID conflictivo bloquea todo', () => {
  const p = a.journalCsvPreview(csv(line, line.replace(',A,', ',B,')));
  assert.equal(a.journalCsvMerge(p, [], 10).added, 2);
  assert.equal(a.journalCsvPlan(a.journalCsvPreview(csv(line, line)), []).duplicates, 1);
  const bad = a.journalCsvPreview(csv(line, line.replace(',110,', ',120,')));
  assert.equal(a.journalCsvPlan(bad, []).errors.length, 1); assert.throws(() => a.journalCsvMerge(bad, []));
  const first = a.journalCsvMerge(a.journalCsvPreview(csv()), [], 10);
  assert.equal(a.journalCsvPlan(a.journalCsvPreview(csv(line.replace(',110,', ',120,'))), first.list).errors.length, 1);
});

test('CSV: archivos antiguos sin ID omiten coincidencias exactas y lo indican', () => {
  const p = a.journalCsvPreview(csv(line.replace(',A,', ',,'), line.replace(',A,', ',,')));
  assert.equal(p.withoutId, 2); const first = a.journalCsvMerge(p, [], 10);
  assert.equal(first.added, 1); assert.equal(first.duplicates, 1);
  assert.equal(a.journalCsvMerge(p, first.list).added, 0);
});

test('CSV: exportar e importar conserva fórmulas como texto, comillas y apóstrofos', () => {
  for (const note of ['=1+1', '+SUM(A1)', '-nota', '@algo', "'literal", "'=1+1", 'Nota con "comillas", coma\ny línea']) {
    const p = a.journalCsvPreview(csv()), first = a.journalCsvMerge(p, [], 10); first.list[0].note = note;
    const text = a.journalCsvExport(first.list), again = a.journalCsvPreview(text);
    assert.equal(again.errors.length, 0); assert.equal(again.entries[0].trade.note, note);
    assert.equal(again.entries[0].trade.costos_totales_usd, 4); assert.equal(again.entries[0].trade.contrato_vencimiento, 'MNQH7');
    assert.equal(a.journalCsvMerge(again, first.list).added, 0);
    if (/^[=+\-@']/.test(note)) assert.ok(text.includes('"\''));
  }
});

test('CSV: límite de tamaño UTF-8, 5000 filas y rechazo de versión desconocida', () => {
  assert.throws(() => a.journalCsvPreview('é'.repeat(1048577)), /2 MiB/);
  assert.throws(() => a.journalCsvPreview(csv(...Array(5001).fill(line))), /5000/);
  assert.equal(a.journalCsvPreview(head + ',nq_csv_version\n' + line + ',99').errors.length, 1);
  assert.equal(a.journalCsvPreview(csv(line.replace('nota', 'n'.repeat(301)))).errors.length, 1);
});

function ui({ connected = false, confirm = true, quota = false } = {}) {
  const nodes = new Map(), node = id => { if (!nodes.has(id)) nodes.set(id, { disabled: true, value: '', innerHTML: '', textContent: '', files: [], handlers: {}, addEventListener(k, f) { this.handlers[k] = f; } }); return nodes.get(id); };
  let list = [], drawn = 0, writes = 0, downloads = 0;
  const b = api({ $: node, esc: s => String(s).replaceAll('<', '&lt;'), syncState: () => connected ? { code: 'TEST' } : {}, confirm: () => confirm, dToday: () => '2026-12-21', localStorage: { setItem(k, value) { if (quota) throw Error('cuota'); writes++; list = JSON.parse(value); } } });
  b.journalCsvWire({ list: () => list, draw: () => drawn++, down: () => downloads++ });
  return { node, state: () => ({ list, drawn, writes, downloads }), load: async () => { node('#j-csv-file').files = [{ size: 200, text: async () => csv() }]; await node('#j-csv-file').handlers.change(); } };
}

test('CSV UI: vista previa no escribe; confirmar descarga copia y guarda una sola vez', async () => {
  const u = ui(); await u.load(); assert.equal(u.node('#j-csv-save').disabled, false); assert.equal(u.state().writes, 0);
  u.node('#j-csv-save').handlers.click(); assert.equal(u.state().writes, 1); assert.equal(u.state().downloads, 1); assert.equal(u.state().drawn, 1); assert.equal(u.state().list.length, 1);
  u.node('#j-csv-save').handlers.click(); assert.equal(u.state().writes, 1);
});

test('CSV UI: cancelación, sincronización activa o cuota impiden la escritura', async () => {
  for (const options of [{ confirm: false }, { connected: true }, { quota: true }]) {
    const u = ui(options); await u.load(); u.node('#j-csv-save').handlers.click(); assert.equal(u.state().writes, 0); assert.equal(u.state().list.length, 0);
  }
  const u = ui(); await u.load(); u.node('#j-csv-cancel').handlers.click(); u.node('#j-csv-save').handlers.click(); assert.equal(u.state().writes, 0);
});

test('CSV UI: cargar otro archivo o cancelar descarta lecturas anteriores pendientes', async () => {
  const u = ui(); let resolve;
  u.node('#j-csv-file').files = [{ size: 200, text: () => new Promise(r => { resolve = r; }) }];
  const pending = u.node('#j-csv-file').handlers.change(); u.node('#j-csv-cancel').handlers.click(); resolve(csv()); await pending;
  assert.equal(u.node('#j-csv-save').disabled, true); assert.equal(u.state().writes, 0);
});


test('CSV: copia JSON conserva identidad/costos/vencimiento y rechaza metadatos corruptos', () => {
  const first = a.journalCsvMerge(a.journalCsvPreview(csv()), [], 10);
  const source = JSON.parse(JSON.stringify(first.list[0]));
  const restored = {...source, ...a.journalCsvRestoreFields(source, source)};
  assert.equal(restored.pnl_neto_usd, 16);
  assert.equal(a.journalCsvMerge(a.journalCsvPreview(csv()), [restored]).added, 0);
  for (const bad of [{...source, csv_source_id: 42}, {...source, costos_totales_usd: -1}, {...source, contrato_vencimiento: 'NQH7'}]) assert.throws(() => a.journalCsvRestoreFields(bad, source));
  assert.deepEqual(plain(a.journalCsvRestoreFields({note:'no copiar', otro:'no copiar'}, source)), {});
});


test('CSV y diario neto: conserva la mejora reciente de costos conocidos', () => {
  const first=a.journalCsvMerge(a.journalCsvPreview(csv()),[],10);
  const net=a.journalNet(a.journalStats(first.list).rows);
  assert.equal(net.n,1);assert.equal(net.exp,0.8);
  const unknown=a.journalCsvMerge(a.journalCsvPreview(csv(line.replace(',4,MNQH7',',,MNQH7'))),[],10);
  assert.equal(a.journalNet(a.journalStats(unknown.list).rows),null);
});
