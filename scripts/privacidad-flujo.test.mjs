import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';const leer=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('Privacidad: almacenamiento de extensión persiste configuración sin historial de precios',()=>{
 const s=leer('extension/panel.js'),f=s.slice(s.indexOf('function guardarContrato'),s.indexOf('function pintarCuaderno')),salidas=[],ctx={contratos:{ES:{reglas:[],cfg:{A:{objetivo:'abajo'}},avisos:[{entrada:100}]}},sym:'MNQ',reglas:[],cfg:{A:{sl:10,objetivo:'arriba'}},almacen:{set:p=>salidas.push(p)}};
 const guardar=vm.runInNewContext(f+';guardarContrato',ctx);guardar({avisos:[{entrada:200}]});assert.doesNotMatch(JSON.stringify(salidas),/avisos|entrada/);assert.equal(salidas[0].contratos.MNQ.cfg.A.sl,10);assert.equal(salidas[0].contratos.ES.cfg.A.objetivo,'abajo');
});
test('Privacidad: backup de perfil excluye avisos/alertas/eventos y conserva diario propio',()=>{
 const s=leer('src/diario.js'),f=s.slice(s.indexOf('const BK_APP'),s.indexOf('// Devuelve solo')),mem={'nq2.avisos.MNQ':'[{"entrada":100}]','nq2.alertas':'[]','nq2.eventos.ES':'[]','nq2.journal':'[{"id":1}]','nq2.reglasCfg.MNQ':'{"A":{"objetivo":"arriba"}}'},ls={length:Object.keys(mem).length,key:i=>Object.keys(mem)[i],getItem:k=>mem[k]};
 const make=vm.runInNewContext(f+';backupMake');const p=make(ls,'');assert.deepEqual(Object.keys(p.data).sort(),['nq2.journal','nq2.reglasCfg.MNQ']);
});
test('Privacidad: seguimiento web no escribe una nueva observación de precio en store',()=>{
 const s=leer('src/sim.js'),f=s.slice(s.indexOf('function regPintar()'),s.indexOf('// ---------- Vista ----------'));let firmas=0;const ctx={document:{getElementById:()=>({})},SIM:{live:true,i:0},regDe:null,regVivo:null,regG:null,regC:null,regF:'',regRes:null,simCfg:()=>({c:'MNQ'}),simBars:()=>[[0,100,100,100,100,1]],regSegNuevo:()=>({hist:[]}),regFirma:()=>String(++firmas),cobNuevo:()=>({}),regLeerContrato:()=>[],regMedidas:()=>({}),regEval:()=>({}),regSeguir:()=>{},cobPaso:()=>{},cobAuto:()=>false,regPon:()=>{},regResultHtml:()=>'',cobHtml:()=>'',store:{set:()=>{throw Error('Flujo en perfil');}}};
 vm.runInNewContext(f+';regPintar()',ctx);
});
