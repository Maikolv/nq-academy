import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { sesionDia, partesZona, fechaMexico } from '../bridge/calendario.mjs';
import { avisoCorte, tocaRevisar } from '../bridge/supervision.mjs';
import { ventana } from '../bridge/revisar-dia.mjs';
test('NY canónico: ambos cambios DST 2027 conservan RTH, IB y cierre + 1 min', () => {
  for (const [dia, h] of [['2027-03-12', 15], ['2027-03-15', 14], ['2027-11-05', 14], ['2027-11-08', 15]]) {
    const s = sesionDia(dia);
    assert.equal(+partesZona(s.revision_ms).hour, h); assert.equal(partesZona(s.revision_ms).minute, '01');
    assert.equal(s.cierre_ms - s.inicio_ms, 390 * 60000); assert.equal(s.ib_fin_ms - s.inicio_ms, 3600000);
    assert.equal(tocaRevisar(s.revision_ms - 1, ''), ''); assert.equal(tocaRevisar(s.revision_ms, ''), dia);
    assert.equal(tocaRevisar(s.revision_ms, dia), ''); assert.deepEqual(ventana('eventos-' + dia + '.jsonl'), [s.inicio_ms, s.cierre_ms]);
  }
});
test('Corte: no cuenta el silencio previo a RTH; límite estricto >2 min y fin de sesión', () => {
  const s = sesionDia('2027-07-06'), ultimo = s.inicio_ms - 3600000;
  for (const delta of [-1, 0, 60000, 120000]) assert.equal(avisoCorte(s.inicio_ms + delta, ultimo, false), false);
  assert.equal(avisoCorte(s.inicio_ms + 120001, ultimo, false), true);
  assert.equal(avisoCorte(s.cierre_ms, ultimo, false), false);
  assert.equal(avisoCorte(s.inicio_ms + 120001, ultimo, true), false);
});
test('Calendario 2027: nueve fechas verificadas CME y fuera de cobertura nunca certifica COMPLETA', () => {
  for (const dia of ['2027-01-01', '2027-03-26', '2027-12-24']) assert.equal(sesionDia(dia).sin_sesion, true);
  for (const dia of ['2027-01-18', '2027-02-15', '2027-05-31', '2027-06-18', '2027-07-05', '2027-09-06', '2027-11-25', '2027-11-26']) {
    const s = sesionDia(dia); assert.equal(s.anticipada, true); assert.equal(s.calendario_validado, true); assert.equal(s.advertencia,'');assert.equal(+partesZona(s.cierre_ms,'America/New_York').hour,13);assert.equal(+partesZona(s.cierre_ms,'America/New_York').minute,dia==='2027-11-26'?15:0);
  }
  assert.equal(sesionDia('2027-12-23').anticipada,false);assert.equal(+partesZona(sesionDia('2027-12-23').cierre_ms,'America/New_York').hour,16);
  assert.equal(sesionDia('2028-01-04').calendario_validado, false); assert.equal(sesionDia('2027-02-30'), null);
});
test('Todos los laborables de 2027 tienen cobertura validada, cierre y revisión posteriores a apertura',()=>{let n=0;for(let t=Date.parse('2027-01-01T12:00Z');t<Date.parse('2028-01-01T12:00Z');t+=86400000){const d=new Date(t);if([0,6].includes(d.getUTCDay()))continue;const s=sesionDia(d.toISOString().slice(0,10));assert.ok(s.cobertura_calendario&&s.calendario_validado,s.dia);assert.ok(s.cierre_ms>s.inicio_ms);assert.equal(s.revision_ms,s.cierre_ms+60000);n++;}assert.equal(n,261);});
test('Archivo México y revisión son idénticos bajo TZ UTC, Adak y Tokyo', () => {
  assert.equal(fechaMexico(Date.parse('2026-12-22T03:00:00Z')), '2026-12-21');
  const url = new URL('../bridge/supervision.mjs', import.meta.url).href, resultados = [];
  for (const TZ of ['UTC', 'America/Adak', 'Asia/Tokyo']) {
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', `import {fechaLocal,tocaRevisar} from ${JSON.stringify(url)};const t=Date.parse('2026-12-22T03:00:00Z');console.log(JSON.stringify([fechaLocal(t),tocaRevisar(t,'')]));`], { env: { ...process.env, TZ }, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr); resultados.push(JSON.parse(r.stdout));
  }
  assert.deepEqual(resultados, Array(3).fill(['2026-12-21', '2026-12-21']));
});
