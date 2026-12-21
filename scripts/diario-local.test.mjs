import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';
import {limpiarSnapshot,guardarSnapshot} from '../bridge/diario-local.mjs';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';import {crearSnapshotDiario,observarSosten} from './panel-clc.mjs';
const fixture=()=>({version:1,operaciones:[{id:'fixture',day:'2026-12-21',simbolo:'MNQ',cerrada:true,pnl_neto_usd:null,nota:'campo sintético omitido'}],por_contrato:{MNQ:{reglas:[{id:'r',lista:'A',m:'precio',op:'>',v:1,nombre:'omitido'}],cfg:{A:{sl:10,tp:20,dir:1,be_modo:'SIN_BE',extra:'omitido'}}}},extra:'omitido'});
test('Snapshot: LONG/SHORT/null legacy, ID y niveles declarados, sin deducir lado de precio o dir',()=>{
 const t=Date.parse('2026-12-21T15:00Z'),filas=['LONG','SHORT',null,'LARGO','CORTO'].map((lado,id)=>({id,day:'2026-12-21',c:'MNQ',dir:'short',cerrada:true,pnl_neto_usd:1,entrada:100,sl_efectivo:90,tp1:120,tp2:130,be_neto:100.75,contratos:1,id_alerta:'ID-'+id,contrato_vencimiento:'MNQH7',...(lado?{lado}:{})})),p=crearSnapshotDiario(filas,{},t),q=limpiarSnapshot(p);
 assert.deepEqual(p,q);assert.deepEqual(q.operaciones.map(o=>o.lado),['LONG','SHORT',null,'LONG','SHORT']);assert.equal(q.operaciones[2].id_alerta,'ID-2');for(const k of ['entrada','sl_efectivo','tp1','tp2','be_neto','contratos'])assert.equal(q.operaciones[0][k],filas[0][k]);
 const viejo=fixture();assert.equal(limpiarSnapshot(viejo).operaciones[0].lado,null);const mal=structuredClone(p);mal.operaciones[0].lado='inventado';assert.throws(()=>limpiarSnapshot(mal),/Lado/);
});
test('Diario local: esquema cerrado, neto desconocido, duplicados y contratos separados',()=>{
 const p=fixture();p.operaciones.push({...p.operaciones[0]});p.por_contrato.ES={reglas:[],cfg:{}};const limpio=limpiarSnapshot(p);
 assert.equal(limpio.operaciones.length,1);assert.equal(limpio.operaciones[0].pnl_neto_usd,null);assert.deepEqual(limpio.por_contrato.ES,{reglas:[],cfg:{}});assert.doesNotMatch(JSON.stringify(limpio),/omitido|nota|nombre|extra/);
 for(const cambiar of [p=>p.version=0,p=>p.operaciones[0].pnl_neto_usd='1',p=>p.operaciones[0].simbolo='OTRO',p=>p.por_contrato.MNQ.cfg.A.sl=0]){const p=fixture();cambiar(p);assert.throws(()=>limpiarSnapshot(p));}
});
test('Diario local: atómico, serializa escrituras, conserva anterior y no reescribe sin cambios',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nqa-diario-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const p=fixture();await guardarSnapshot(dir,p);const f=path.join(dir,'diario-snapshot.json'),antes=fs.statSync(f).mtimeMs;
 assert.equal((await guardarSnapshot(dir,p)).sin_cambios,true);assert.equal(fs.statSync(f).mtimeMs,antes);
 const q=fixture();q.operaciones[0].pnl_neto_usd=7;await Promise.all([guardarSnapshot(dir,p),guardarSnapshot(dir,q)]);assert.equal(JSON.parse(fs.readFileSync(f,'utf8')).operaciones[0].pnl_neto_usd,7);
 await assert.rejects(guardarSnapshot(dir,{version:0}));assert.equal(JSON.parse(fs.readFileSync(f,'utf8')).operaciones[0].pnl_neto_usd,7);assert.deepEqual(fs.readdirSync(dir),['diario-snapshot.json']);
 await assert.rejects(guardarSnapshot(fileURLToPath(new URL('../',import.meta.url)),p),/fuera del repositorio/);
});
async function servidor(t,demo=false){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nqa-diario-http-')),prog=path.join(dir,'programa','bridge'),grabar=path.join(dir,'eventos');fs.mkdirSync(prog,{recursive:true});fs.mkdirSync(grabar);
 if(demo){const datos=path.join(dir,'programa','data');fs.mkdirSync(datos);fs.writeFileSync(path.join(datos,'replay.json'),JSON.stringify({sessions:[],sessionsES:[]}));}
 for(const f of ['puente.mjs','supervision.mjs','laboratorio-auto.mjs','calendario.mjs','flujo.mjs','revisar-dia.mjs','diario-local.mjs'])fs.copyFileSync(new URL('../bridge/'+f,import.meta.url),path.join(prog,f));
 let mensajes='',port=0;const child=spawn(process.execPath,[path.join(prog,'puente.mjs'),'--port','0',...(demo?['--demo']:[]),'--grabar',grabar],{stdio:['ignore','ignore','pipe'],windowsHide:true});child.stderr.on('data',b=>{mensajes+=b;port=Number(/Abre la página en http:\/\/127\.0\.0\.1:(\d+)/.exec(mensajes)?.[1]||0);});const salida=new Promise(r=>child.once('exit',r));t.after(async()=>{child.kill();await salida;fs.rmSync(dir,{recursive:true,force:true});});
 for(let i=0;!port&&i<300;i++)await new Promise(r=>setTimeout(r,20));assert.ok(port,mensajes);return {url:`http://127.0.0.1:${port}/diario-snapshot`,dir};
}
test('Diario HTTP: puerto 0, CORS limitado, sin lectura de diario ni datos reales',async t=>{
 const {url,dir}=await servidor(t),headers={Origin:'https://maikolv.github.io','Content-Type':'application/json'},p=fixture();
 assert.equal((await fetch(url,{method:'OPTIONS',headers})).status,204);
 for(const origin of ['', 'https://desconocido.invalid'])assert.equal((await fetch(url,{method:'POST',headers:{...headers,Origin:origin},body:JSON.stringify(p)})).status,403);
 assert.equal((await fetch(url,{headers})).status,405);assert.equal((await fetch(url,{method:'POST',headers,body:'{}'})).status,400);
 const r=await fetch(url,{method:'POST',headers,body:JSON.stringify(p)});assert.equal(r.status,200);assert.deepEqual(await r.json(),{guardado:true,sin_cambios:false,operaciones:1,neto_conocido:0});
 const f=path.join(dir,'diario-snapshot.json');assert.equal(JSON.parse(fs.readFileSync(f,'utf8')).operaciones.length,1);
 assert.equal((await fetch(url,{method:'POST',headers,body:'x'.repeat(1000001)})).status,413);assert.equal(JSON.parse(fs.readFileSync(f,'utf8')).version,1);
});
test('Diario HTTP: demo no permite exportar ni crea snapshot',async t=>{const {url,dir}=await servidor(t,true);assert.equal((await fetch(url,{method:'POST',headers:{Origin:'https://maikolv.github.io'},body:JSON.stringify(fixture())})).status,403);assert.equal(fs.existsSync(path.join(dir,'diario-snapshot.json')),false);});
test('Snapshot: traza declarada, costos conocidos y objetivos llegan sin inferir fills',()=>{
 const t=Date.parse('2026-12-21T15:00Z'),p=crearSnapshotDiario([{id:1,day:'2026-12-21',c:'ES',dir:'long',entry:100,stop:90,exit:120,qty:1,costos_totales_usd:4,id_alerta:'ID_DECLARADO',contrato_vencimiento:'ESH7',entry_time_ms:t,exit_time_ms:t+1000,be_modo:'1R_NETO'}],{ES:{reglas:[{id:'p',lista:'A',m:'precio',op:'>',v:90,gatillo:true}],cfg:{A:{sl:10,tp:20,dir:1,objetivo:'arriba'}}}},t);
 assert.deepEqual(limpiarSnapshot(p),p);assert.equal(p.operaciones[0].pnl_neto_usd,996);assert.equal(p.operaciones[0].id_alerta,'ID_DECLARADO');assert.equal(p.operaciones[0].entrada,100);assert.equal(p.por_contrato.ES.cfg.A.objetivo,'arriba');assert.equal(p.por_contrato.ES.reglas[0].gatillo,true);const mal=structuredClone(p);mal.operaciones[0].contrato_vencimiento='MNQH7';assert.throws(()=>limpiarSnapshot(mal),/Vencimiento/);
 const s=fs.readFileSync(new URL('../src/diario.js',import.meta.url),'utf8'),r=vm.runInNewContext(s.slice(s.indexOf('function journalInstant'),s.indexOf('// Estadísticas del diario'))+';({journalInstant,tradeCalc})',{Intl});assert.equal(r.journalInstant('2026-12-21','10:00'),t);assert.equal(r.journalInstant('2026-07-01','10:00'),Date.parse('2026-07-01T14:00Z'));assert.equal(r.journalInstant('2026-12-21',''),null);assert.equal(r.tradeCalc({c:'MES',dir:'long',entry:100,stop:90,exit:110,qty:1}).usd,50);
});
test('Sostén: ausencia fuera de profundidad visible es sin dato, no desaparición',()=>{
 const c={tipo:'MURO',lado:'BID',precio:100,minimo_visible:5},datos={contrato_vencimiento:'MNQH7',libro:{t:10,bids:[[100,6],[99.75,10]],asks:[[100.25,10]]}};assert.equal(observarSosten(c,datos,'MNQH7',11).presente,true);datos.libro.bids[0][1]=0;assert.equal(observarSosten(c,datos,'MNQH7',11).presente,false);datos.libro.bids=[[99.5,10],[99.25,10]];assert.equal(observarSosten(c,datos,'MNQH7',11).disponible,false);assert.equal(observarSosten(c,datos,'MNQZ6',11).disponible,false);
});
