import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const leer = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
test('Build: reglas y cobertura de la extensión coinciden con src', () => {
  for (const f of ['reglas.js', 'cobertura.js']) assert.ok(leer('src/' + f) === leer('extension/' + f), 'Regenerar extension/' + f + ' con node scripts/build.mjs');
});
test('Build: transporte del perfil de extensión se genera desde src', () => {
  const s = leer('src/sync.js'), esperado = s.slice(s.indexOf('const SYNC_URL'), s.indexOf('const syncState'));
  assert.ok(esperado.length > 0);
  assert.ok(leer('extension/sync-base.js').split('\n').slice(1).join('\n') === esperado, 'Regenerar transporte del perfil con node scripts/build.mjs');
});
test('Build: motor puro de extensión conserva resultados y no importa fuera de su raíz', async () => {
  const motor=await import('../extension/clc-motor.mjs'),clc=await import('./clc.mjs'),riesgo=await import('./riesgo.mjs');
  assert.deepEqual(motor.evaluarCLC({simbolo:'ES'}),clc.evaluarCLC({simbolo:'ES'}));
  const be={simbolo:'MNQ',direccion:'largo',entrada:100,comision_rt:1.1,slippage_usd:.6};assert.deepEqual(motor.calcularBE(be),riesgo.calcularBE(be));
  assert.doesNotMatch(leer('extension/clc-motor.mjs'),/^import |\.\.\//m);
  for(const f of ['IBMPlexMono-Regular.woff2','OFL.txt'])assert.ok(fs.readFileSync(new URL('../assets/fonts/'+f,import.meta.url)).equals(fs.readFileSync(new URL('../extension/fonts/'+f,import.meta.url))));
});
