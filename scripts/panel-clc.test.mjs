import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {diarioPanel,registrarRevision,crearSnapshotDiario,crearExportadorDiario} from './panel-clc.mjs';
import {limpiarSnapshot} from '../bridge/diario-local.mjs';
test('Snapshot del panel: formato real del diario, sin notas ni perfil ni costos supuestos',()=>{
 const lista=[{id:1,day:'2026-12-21',c:'MNQ',dir:'long',entry:100,stop:90,exit:110,qty:1,note:'omitir',plan:true},{id:2,day:'2026-12-21',c:'ES',dir:'short',entry:100,stop:110,exit:90,qty:1,costos_totales_usd:4}],reglas={MNQ:{reglas:[{id:'r',lista:'A',m:'precio',op:'>',v:1,nombre:'omitir'}],cfg:{A:{sl:8,tp:20,dir:1,be_modo:'SIN_BE',extra:'omitir'}}}};
 const p=crearSnapshotDiario(lista,reglas);assert.equal(p.operaciones[0].pnl_neto_usd,null);assert.equal(p.operaciones[1].pnl_neto_usd,496);assert.deepEqual(p.por_contrato.NQ,{reglas:[],cfg:{}});assert.doesNotMatch(JSON.stringify(p),/omitir|note|extra|nombre/);assert.deepEqual(limpiarSnapshot(p),p);assert.throws(()=>crearSnapshotDiario(null,{}),/carga tu diario/);
});
test('Exportador del panel: conexión explícita, confirmación real, orden y pausa',async()=>{
 let neto=1,llamadas=0;const vistos=[];const e=crearExportadorDiario({getDiario:()=>[{id:1,day:'2026-12-21',simbolo:'MES',cerrada:true,pnl_neto_usd:neto}],getReglasPorContrato:()=>({}),enviar:async(url,o)=>{llamadas++;const p=JSON.parse(o.body);vistos.push(p.operaciones[0].pnl_neto_usd);await new Promise(r=>setTimeout(r,5));return {ok:true,json:async()=>({guardado:true,operaciones:1,neto_conocido:1})};}});
 assert.equal((await e.guardar()).guardado,false);assert.equal(llamadas,0);await e.guardar({manual:true});assert.equal(e.conectado(),true);
 neto=2;const a=e.guardar();neto=3;const b=e.guardar();await Promise.all([a,b]);assert.deepEqual(vistos,[1,2,3]);e.desconectar();assert.equal((await e.guardar()).guardado,false);assert.equal(llamadas,3);
 const roto=crearExportadorDiario({getDiario:()=>[],getReglasPorContrato:()=>({}),enviar:async()=>({ok:true,json:async()=>({})})});await assert.rejects(roto.guardar({manual:true}),/sin confirmación/);assert.equal(roto.conectado(),false);
});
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
test('Panel: adaptador de extensión mantiene paridad de fuente y no importa fuera de su raíz',()=>{
 const leer=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8').replace(/\r\n/g,'\n'),original=leer('scripts/fuente-datos.mjs').replace(/'\.\/(contratos|clc|riesgo)\.mjs'/g,"'./clc-motor.mjs'");assert.equal(leer('extension/fuente-datos.mjs'),'// Generado por scripts/build.mjs; editar solo scripts/fuente-datos.mjs.\n'+original);assert.doesNotMatch(leer('extension/fuente-datos.mjs'),/from ['"]\.\.\//);
});
test('Listas: objetivo explícito sin migrar dir; guardar y editar SL conserva objetivo y flags',()=>{
 const r=vm.runInNewContext(fs.readFileSync(new URL('../src/reglas.js',import.meta.url),'utf8')+'\n({regObjetivo,regWire,regNorm})'),handlers={};let cfg={A:{sl:10,tp:20,dir:-1}},reglas=[];r.regWire({addEventListener:(k,f)=>handlers[k]=f},()=>reglas,v=>reglas=v,()=>{},()=>cfg,v=>cfg=v);assert.equal(r.regObjetivo(cfg,'A'),null);
 const objetivo={value:'arriba',dataset:{lista:'A',regCfg:'objetivo'},blur(){}};handlers.change({target:{closest:k=>k==='[data-reg-cfg]'?objetivo:null}});assert.equal(cfg.A.objetivo,'arriba');assert.equal(cfg.A.dir,1);
 const sl={value:'12',dataset:{lista:'A',regCfg:'sl'},blur(){}};handlers.change({target:{closest:k=>k==='[data-reg-cfg]'?sl:null}});assert.equal(cfg.A.objetivo,'arriba');assert.equal(cfg.A.sl,12);
 const estado={},f={elements:Object.fromEntries(Object.entries({lista:'B',nombre:'Mi regla',m:'precio',op:'>',v:'100',objetivo:''}).map(([k,value])=>[k,{value}])),querySelector:()=>estado};const enviar=()=>handlers.submit({target:{closest:()=>f},preventDefault(){}});enviar();assert.equal(reglas.length,0);assert.match(estado.textContent,/Elige objetivo/);f.elements.objetivo.value='abajo';f.elements.gatillo={checked:true};f.elements.opcional={checked:true};enviar();assert.equal(cfg.B.objetivo,'abajo');assert.equal(reglas[0].gatillo,true);assert.equal(reglas[0].obligatoria,false);
});
test('Perfil: reglas y objetivo sí; historial con precios y eventos nunca en el RPC',async()=>{
 const r=vm.runInNewContext(fs.readFileSync(new URL('../src/reglas.js',import.meta.url),'utf8')+'\n({regSync,regPerfilSinFlujo})'),llamadas=[];
 const remoto={'nq2.avisos.ES':[{entrada:123}], 'nq2.alertas':[{nivel:456}], 'nq2.eventos.MNQ':[{}], 'nq.done':{a:true}};
 const call=async(fn,body)=>{llamadas.push({fn,body});return fn==='load_progress'?{data:remoto}:{guardado:true};};await r.regSync(call,'PERFIL_SINTETICO',{simbolo:'MNQ',reglas:[{id:'r',lista:'A',m:'precio',op:'>',v:100}],cfg:{A:{objetivo:'arriba',sl:10,tp:20,dir:1,t:1}},avisos:[{lista:'A',t:1,entrada:100}]});
 assert.equal(llamadas.length,2);const p=llamadas[1].body.p_data;assert.equal(p['nq2.reglasCfg.MNQ'].A.objetivo,'arriba');assert.deepEqual(Object.keys(p).filter(k=>/^nq2\.(avisos|alertas|eventos)/.test(k)),[]);assert.equal(p['nq.done'].a,true);
});
