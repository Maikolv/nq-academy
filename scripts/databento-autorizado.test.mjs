import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {descargarAutorizado} from '../bridge/databento-autorizado.mjs';
function fixture(t,costo='.01'){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nqa-db-scope-')),ledger=path.join(dir,'gastos.json'),ahora=Date.parse('2026-12-22T21:10Z'),compras=[];t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const request=async(url,init)=>{const cot=String(url).includes('metadata.get_cost'),q=cot?new URL(url).searchParams:init.body;assert.equal(q.get('symbols'),'MNQ.c.0');assert.equal(q.get('dataset'),'GLBX.MDP3');assert.ok(['trades','mbp-10'].includes(q.get('schema')));assert.ok(q.get('start')>='2026-12-21T14:30:00');assert.ok(q.get('end')<='2026-12-21T21:00:00');if(!cot){compras.push(q.get('schema'));return new Response('ts_event,flags,price,size,side\n2026-12-21T14:30:01Z,128,100,1,B\n');}return new Response(costo);};
 return {dir,ledger,ahora,compras,request,env:{DATABENTO_API_KEY:'clave-sintetica'},log:()=>{},credito:{origen:'portal_databento',comprobado_ms:ahora,usd:10}};
}
test('Databento limitado: fecha, saldo ausente/caduco e importe excesivo bloquean todo cobro',async t=>{
 const x=fixture(t);await assert.rejects(descargarAutorizado({...x,ahora:Date.parse('2026-12-19T22:00Z')}),/22-dic/);await assert.rejects(descargarAutorizado({...x,credito:null}),/No se confirmó crédito/);await assert.rejects(descargarAutorizado({...x,credito:{...x.credito,comprobado_ms:x.ahora-300001}}),/crédito/);await assert.rejects(descargarAutorizado({...x,credito:{...x.credito,usd:0}}),/crédito/);assert.equal(x.compras.length,0);assert.equal(fs.existsSync(x.ledger),false);
 const y=fixture(t,'1');await assert.rejects(descargarAutorizado(y),/supera/);assert.equal(y.compras.length,0);
});
test('Databento limitado: descarga solo 26 piezas autorizadas, reserva ledger y no compra MBO',async t=>{const x=fixture(t);const r=await descargarAutorizado(x);assert.equal(r.estado,'DESCARGADO');assert.equal(x.compras.length,26);assert.ok(x.compras.every(s=>s!=='mbo'));const l=JSON.parse(fs.readFileSync(x.ledger,'utf8'));assert.equal(l.length,2);assert.ok(l.every(r=>r.simbolo==='MNQ.c.0'&&r.etiqueta));assert.ok(l.reduce((n,r)=>n+r.usd,0)<=10);assert.equal(r.calidad.mbo,'NO_AUTORIZADO_NO_VALIDADO');});
test('Databento limitado: recotización mayor y reservas previas no pueden exceder autorización',async t=>{
 const x=fixture(t);let n=0;const request=async(u,i)=>{if(String(u).includes('metadata.get_cost')&&++n>26)return new Response('1');return x.request(u,i);};await assert.rejects(descargarAutorizado({...x,request}),/Cambió la cotización/);assert.equal(x.compras.length,0);assert.equal(fs.existsSync(x.ledger),false);
 fs.writeFileSync(x.ledger,JSON.stringify([{etiqueta:'AUTORIZACION-MNQ-2026-12-21-10USD-CREDITO',usd:10}]));await assert.rejects(descargarAutorizado(x),/supera/);assert.equal(x.compras.length,0);
});
