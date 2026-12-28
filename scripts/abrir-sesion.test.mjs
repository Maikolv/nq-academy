import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { sesionCercana, abrirSesion } from '../bridge/abrir-sesion.mjs';
const c = iso => sesionCercana(Date.parse(iso))?.clave ?? null; // México va siempre a UTC-6
test('Apertura de sesión: hora de invierno y verano, festivos y fines de semana', () => {
  assert.equal(c('2026-12-28T08:10:00-06:00'), 'ny-2026-12-28'); assert.equal(c('2026-12-28T07:10:00-06:00'), null); assert.equal(c('2026-12-28T09:29:00-06:00'), 'ny-2026-12-28'); assert.equal(c('2026-12-28T09:30:00-06:00'), null);
  assert.equal(c('2026-12-27T16:40:00-06:00'), 'asia-2026-12-27', 'domingo'); assert.equal(c('2026-12-27T08:10:00-06:00'), null); assert.equal(c('2026-12-27T15:40:00-06:00'), null);
  assert.equal(c('2026-12-25T16:40:00-06:00'), null, 'viernes'); assert.equal(c('2026-12-24T16:40:00-06:00'), null, 'víspera de Navidad'); assert.equal(c('2026-12-31T16:40:00-06:00'), null, 'víspera de Año Nuevo'); assert.equal(c('2027-01-01T08:10:00-06:00'), null);
  assert.equal(c('2027-03-15T07:10:00-06:00'), 'ny-2027-03-15', 'verano en EE. UU.'); assert.equal(c('2027-03-14T15:40:00-06:00'), 'asia-2027-03-14'); assert.equal(c('2027-03-14T16:40:00-06:00'), 'asia-2027-03-14', 'dentro de la hora de gracia: el estado evita repetir');
});
const mundo = (x = {}) => { const v = [], d = { sesion: { clave: 'k' }, pausa: async () => {}, intentos: 3, puente: async () => true, pestanas: async () => [], abrirPagina: async u => { v.push(u); }, atasAbierto: async () => false, abrirAtas: async () => { v.push('ATAS'); }, atas: async () => ({ conectado: true, panel: true, perfil: 'P' }), ...x }; return { v, r: abrirSesion(d) }; };
test('Apertura de sesión: abre lo que falta, no duplica y declara los fallos', async () => {
  let m = mundo(), r = await m.r; assert.equal(r.ok, true); assert.deepEqual(m.v, ['http://127.0.0.1:8765/', 'https://app.tradesea.ai/trade', 'ATAS']);
  m = mundo({ pestanas: async () => ['NQ Academy · Terminal', 'MNQ | Tradesea'], atasAbierto: async () => true }); r = await m.r; assert.equal(r.ok, true); assert.deepEqual(m.v, []);
  let n = 0; m = mundo({ atas: async () => (++n < 3 ? null : { conectado: true, panel: true }) }); assert.equal((await m.r).ok, true); assert.equal(m.v.filter(x => x === 'ATAS').length, 1, 'nunca lanza dos ATAS');
  m = mundo({ atas: async () => ({ conectado: false, panel: false }) }); r = await m.r; assert.equal(r.ok, false); assert.match(r.pasos.find(x => x.paso === 'Conexión de ATAS').detalle, /Conexiones/);
  m = mundo({ puente: async () => false }); r = await m.r; assert.equal(r.ok, false); assert.ok(!m.v.includes('http://127.0.0.1:8765/')); assert.ok(m.v.includes('ATAS'), 'un fallo no impide abrir lo demás');
});
test('Apertura de sesión: sin herramientas de órdenes ni de cierre', () => {
  const s = fs.readFileSync(new URL('../bridge/abrir-sesion.mjs', import.meta.url), 'utf8');
  assert.deepEqual([...new Set([...s.matchAll(/usar\('(\w+)'/g)].map(x => x[1]))].sort(), ['connectors_get_info', 'instruments_search', 'module_get_details', 'modules_open', 'modules_set_always_on_top', 'settings_patch', 'workspace_get_overview']);
  assert.doesNotMatch(s, /taskkill|Stop-Process|MessageBox|set_lock|order_/i);
});
test('Apertura: Londres también cuenta, y no los festivos', () => { assert.equal(c('2026-12-28T01:40:00-06:00'), 'londres-2026-12-28'); assert.equal(c('2027-01-01T01:40:00-06:00'), null); assert.equal(c('2026-12-28T05:00:00-06:00'), null); });
