import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { avisoContrato, rollover } from '../bridge/contrato.mjs'; import { planLaboratorio } from '../bridge/laboratorio-auto.mjs'; import { postcierre } from '../bridge/postcierre.mjs';
const mx = s => Date.parse(s + ':00-06:00');
test('Contrato: vencimiento, siguiente y aviso desde 7 días antes', () => {
  assert.deepEqual(rollover('H7'), { codigo: 'H7', vence: '2027-03-19', cambio: '2027-03-15', siguiente: 'M7' }); assert.equal(rollover('Z7').siguiente, 'H8'); assert.equal(rollover('Z9').siguiente, 'H0'); assert.throws(() => rollover('K7'));
  for (const t of ['2026-12-30T13:00', '2027-01-01T09:00']) assert.equal(avisoContrato(mx(t), 'MNQH7', 'H7'), null);
  assert.equal(avisoContrato(mx('2027-03-07T12:00'), null, 'H7'), null); assert.match(avisoContrato(mx('2027-03-08T09:00'), 'MNQH7', 'H7'), /de H7 a M7 en 7 días \(15\/03\)/); assert.match(avisoContrato(mx('2027-03-12T09:00'), 'MNQH7', 'H7'), /en 3 días/);
  assert.match(avisoContrato(mx('2027-03-15T09:00'), 'MNQH7', 'H7'), /Hoy toca/); assert.match(avisoContrato(mx('2027-03-16T09:00'), 'MNQH7', 'H7'), /era el 15\/03/); assert.equal(avisoContrato(mx('2027-03-15T09:00'), 'MNQM7', 'H7'), null, 'ya se cambió');
});
test('Ventana protegida: 08:15–15:01 y desde las 07:15 con horario de verano', async t => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'nqa-ventana-')), grabar = path.join(raiz, 'eventos'); fs.mkdirSync(grabar); t.after(() => fs.rmSync(raiz, { recursive: true, force: true }));
  const plan = s => /protegida/.test(planLaboratorio(grabar, mx(s)).motivo || ''), post = async s => (await postcierre({ grabar, ahora: mx(s), propuesta: () => ({}), laboratorio: async () => ({}) })).estado === 'DIFERIDO';
  for (const [s, si] of [['2027-03-12T08:14', false], ['2027-03-12T08:15', true], ['2027-03-15T07:14', false], ['2027-03-15T07:15', true], ['2027-03-15T15:01', true], ['2027-03-15T15:02', false], ['2027-01-01T10:00', false]]) assert.equal(plan(s), si, s);
  assert.equal(await post('2027-03-12T08:15'), true); assert.equal(await post('2027-03-15T07:15'), true);
});
