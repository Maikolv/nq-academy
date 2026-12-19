import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {diarioPanel,registrarRevision} from './panel-clc.mjs';
test('Diario real: cuenta operaciones cerradas, conserva el plan y no inventa costos netos',()=>{
 const t=Date.parse('2026-12-21T15:00Z'),base={id:1,day:'2026-12-21',c:'MES',dir:'long',entry:100,stop:90,exit:110,qty:1,plan:true,setup:'LVN'};
 const incompleto=diarioPanel([base],t);assert.equal(incompleto.entradas_hoy,1);assert.equal(incompleto.disponible,false);assert.equal(incompleto.pnl_diario,null);assert.equal(incompleto.operaciones[0].en_plan,true);
 const r=diarioPanel([{...base,costos_totales_usd:2},{...base,id:2,exit:95,costos_totales_usd:2}],t);assert.equal(r.pnl_diario,21);assert.equal(r.perdidas_hoy,1);assert.equal(r.disponible,true);
 assert.equal(diarioPanel(null,t).disponible,false);assert.equal(diarioPanel([],t).pnl_diario,0);
});
test('Revisión de estudio: solo una sesión declarada, sin duplicados ni mercado fabricado',()=>{const sesion={id:'fixture-revision',day:'2026-12-21',simbolo:'MNQ',modo:'repeticion'},a=registrarRevision([],sesion,true,10),b=registrarRevision(a,sesion,false,20);assert.equal(b.length,1);assert.equal(b[0].en_plan,false);assert.equal(b[0].origen,'revision_declarada_por_usuario');assert.equal(registrarRevision(b,{...sesion,modo:'vivo'},true,30).length,1);});
test('BE por lista: cadena validada y cambiar SL no borra el modo guardado',()=>{
 const r=vm.runInNewContext(fs.readFileSync(new URL('../src/reglas.js',import.meta.url),'utf8')+'\n({regBeModo,regWire})');let cfg={A:{sl:10,tp:20,dir:1}},handler;const root={addEventListener:(tipo,f)=>{if(tipo==='change')handler=f;}};
 r.regWire(root,()=>[],()=>{},()=>{},()=>cfg,v=>{cfg=v;});const be={value:'TP1_TOCA',dataset:{lista:'A'},blur:()=>{}};handler({target:{closest:sel=>sel==='[data-reg-be]'?be:null}});assert.equal(r.regBeModo(cfg,'A'),'TP1_TOCA');
 const sl={value:'12',dataset:{lista:'A',regCfg:'sl'},blur:()=>{}};handler({target:{closest:sel=>sel==='[data-reg-cfg]'?sl:null}});assert.equal(cfg.A.sl,12);assert.equal(cfg.A.be_modo,'TP1_TOCA');assert.equal(r.regBeModo({},'A'),'SIN_BE');
});
