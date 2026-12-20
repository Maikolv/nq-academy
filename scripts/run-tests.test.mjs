import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { descubrir, ejecutar } from './run-tests.mjs';
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nqa-runner-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const d of ['scripts/sub', 'bridge/sub', 'otro']) fs.mkdirSync(path.join(root, d), { recursive: true });
  return root;
}
test('Runner: descubre recursivamente scripts y bridge, sin depender del shell', async t => {
  const root = fixture(t), source = "import test from 'node:test';test('sintético',()=>{});";
  for (const f of ['scripts/sub/a.test.mjs', 'bridge/sub/b.test.mjs', 'otro/ignorado.test.mjs']) fs.writeFileSync(path.join(root, f), source);
  assert.equal(descubrir(root).length, 2);
  const r = await ejecutar({ root, minimo: 2, salida: () => {} });
  assert.equal(r.codigo, 0); assert.equal(r.encontradas, 2); assert.equal(r.aprobadas, 2);
  assert.equal((await ejecutar({ root, minimo: 3, salida: () => {} })).codigo, 1);
});
test('Runner: cero archivos o un caso fallido nunca producen falso verde', async t => {
  const root = fixture(t); assert.equal((await ejecutar({ root, minimo: 1, salida: () => {} })).codigo, 1);
  fs.writeFileSync(path.join(root, 'bridge/sub/falla.test.mjs'), "import test from 'node:test';test('fallo deliberado aislado',()=>{throw Error('fixture');});");
  const r = await ejecutar({ root, minimo: 1, salida: () => {} });
  assert.equal(r.codigo, 1); assert.equal(r.fallidas, 1);
});

test('Runner: un handle abierto no bloquea indefinidamente la puerta ni produce verde', {timeout:15000},async t=>{
 const root=fixture(t);fs.writeFileSync(path.join(root,'scripts','colgado.test.mjs'),"import test from 'node:test';test('handle sintético abierto',()=>{setInterval(()=>{},1000);});");
 let texto='';const r=await ejecutar({root,minimo:1,plazo_ms:1500,salida:s=>texto+=s});assert.equal(r.codigo,1);assert.equal(r.agotado,true);assert.match(texto,/Tiempo máximo de batería agotado/);assert.match(texto,/Puerta de pruebas: FALLIDA/);
});
