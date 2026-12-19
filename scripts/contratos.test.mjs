import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { INSTRUMENTOS, claveContrato, ajustesContrato, estadoContrato } from './contratos.mjs';
test('Contratos: dólares por punto/tick, proxies y claves independientes', () => {
  for (const [s, p] of [['NQ',20],['MNQ',2],['ES',50],['MES',5]]) {
    assert.equal(INSTRUMENTOS[s].valor_punto,p); assert.equal(INSTRUMENTOS[s].valor_tick,p*.25); assert.equal(INSTRUMENTOS[s].tick,.25);
    assert.equal(INSTRUMENTOS[s].proxy_opciones, s.endsWith('NQ')?'QQQ/NDX':'SPY/SPX'); assert.equal(claveContrato('reglas',s),`nq2.reglas.${s}`);
  }
  assert.equal(new Set(Object.keys(INSTRUMENTOS).map(s=>claveContrato('reglasCfg',s))).size,4);
});
test('Perfil sintético: modificar ES preserva MNQ y no hereda reglas antiguas del mini', async () => {
  const r=vm.runInNewContext(fs.readFileSync(new URL('../src/reglas.js',import.meta.url),'utf8')+'\n({regSync,regContratoClave})',{URL});
  const data={'nq2.reglas':[{id:'antigua',lista:'Vieja',m:'precio',op:'>',v:1}],'nq2.reglasCfg.MNQ':{A:{sl:9,tp:18,t:1}}};const calls=[];
  const call=async(n,b)=>{calls.push(n);if(n==='load_progress')return{data};Object.assign(data,b.p_data);return{};};
  const local={simbolo:'ES',reglas:[{id:'es',lista:'A',m:'precio',op:'>',v:10}],cfg:{A:{sl:2,tp:4,t:2}},avisos:[]};
  const m=await r.regSync(call,'perfil-sintetico',local);assert.equal(m.reglas.length,1);assert.equal(data['nq2.reglas.ES'][0].id,'es');assert.equal(data['nq2.reglasCfg.MNQ'].A.sl,9);assert.equal(data['nq2.reglas'][0].id,'antigua');assert.deepEqual(calls,['load_progress','save_progress']);
  for(const s of ['NQ','MNQ','ES','MES'])assert.equal(r.regContratoClave('avisos',s),claveContrato('avisos',s));
});
test('Conflicto de perfil: combina por fecha de lista dentro de cada contrato', () => {
  const reglas=fs.readFileSync(new URL('../src/reglas.js',import.meta.url),'utf8'), sync=fs.readFileSync(new URL('../src/sync.js',import.meta.url),'utf8');
  const mem={'nq2.reglasCfg.ES':JSON.stringify({A:{sl:2,tp:4,t:9}}),'nq2.reglasCfg.MNQ':JSON.stringify({A:{sl:20,tp:40,t:3}})};
  const store={get:(k,d)=>mem[k]?JSON.parse(mem[k]):d},localStorage={setItem:(k,v)=>{mem[k]=v;}};
  const unir=vm.runInNewContext(reglas+'\n'+sync.slice(sync.indexOf('function syncReglas'),sync.indexOf('const syncPull'))+'\nsyncReglas',{store,localStorage});
  unir({'nq2.reglasCfg.ES':{A:{sl:99,tp:99,t:1}},'nq2.reglasCfg.MNQ':{A:{sl:25,tp:50,t:7}}});
  assert.equal(JSON.parse(mem['nq2.reglasCfg.ES']).A.sl,2);assert.equal(JSON.parse(mem['nq2.reglasCfg.MNQ']).A.sl,25);
});
test('Contratos: distancias no se heredan y un feed ausente no usa el precio de otro', () => {
  const ajustes={NQ:{naked_poc_max_pts:150},ES:{naked_poc_max_pts:12}};
  assert.equal(ajustesContrato('NQ',ajustes).naked_poc_max_pts,150); assert.equal(ajustesContrato('ES',ajustes).naked_poc_max_pts,12); assert.equal(ajustesContrato('MES',ajustes).naked_poc_max_pts,null);
  const t={feed:{MNQ:{ultimo_tick_ms:1000,latencia_ms:7}}};assert.equal(estadoContrato(t,'MNQ',2000).tiempo_sin_tick_ms,1000);
  for(const s of ['NQ','ES','MES']){assert.equal(estadoContrato(t,s).estado,'SIN_DATOS_CONTRATO');assert.equal(estadoContrato(t,s).mensaje,'sin datos de '+s);}
  assert.throws(()=>claveContrato('reglas','BTC'));assert.throws(()=>claveContrato('../privado','MNQ'));
});
