import test from 'node:test';
import assert from 'node:assert/strict';
import { INSTRUMENTOS, claveContrato, ajustesContrato, estadoContrato } from './contratos.mjs';
test('Contratos: dólares por punto/tick, proxies y claves independientes', () => {
  for (const [s, p] of [['NQ',20],['MNQ',2],['ES',50],['MES',5]]) {
    assert.equal(INSTRUMENTOS[s].valor_punto,p); assert.equal(INSTRUMENTOS[s].valor_tick,p*.25); assert.equal(INSTRUMENTOS[s].tick,.25);
    assert.equal(INSTRUMENTOS[s].proxy_opciones, s.endsWith('NQ')?'QQQ/NDX':'SPY/SPX'); assert.equal(claveContrato('reglas',s),`nq2.reglas.${s}`);
  }
  assert.equal(new Set(Object.keys(INSTRUMENTOS).map(s=>claveContrato('reglasCfg',s))).size,4);
});
test('Contratos: distancias no se heredan y un feed ausente no usa el precio de otro', () => {
  const ajustes={NQ:{naked_poc_max_pts:150},ES:{naked_poc_max_pts:12}};
  assert.equal(ajustesContrato('NQ',ajustes).naked_poc_max_pts,150); assert.equal(ajustesContrato('ES',ajustes).naked_poc_max_pts,12); assert.equal(ajustesContrato('MES',ajustes).naked_poc_max_pts,null);
  const t={feed:{MNQ:{ultimo_tick_ms:1000,latencia_ms:7}}};assert.equal(estadoContrato(t,'MNQ',2000).tiempo_sin_tick_ms,1000);
  for(const s of ['NQ','ES','MES']){assert.equal(estadoContrato(t,s).estado,'SIN_DATOS_CONTRATO');assert.equal(estadoContrato(t,s).mensaje,'sin datos de '+s);}
  assert.throws(()=>claveContrato('reglas','BTC'));assert.throws(()=>claveContrato('../privado','MNQ'));
});
