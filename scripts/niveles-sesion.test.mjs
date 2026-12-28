import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {spawn} from 'node:child_process';import {fileURLToPath,pathToFileURL} from 'node:url';
import {contextoNiveles,crearCalculoNiveles,crearServicioNiveles} from '../bridge/niveles-sesion.mjs';
const t=s=>Date.parse(s),trade=(s,k,h,p,v=1)=>({type:'trade',symbol:s,contract:k,time:t(h),recv:t(h),price:p,size:v,side:'B'});
test('Sesiones: 17:00 Asia, 02:00 NY, Londres desde08:15, calendario México',()=>{
 const a=contextoNiveles(t('2026-12-21T23:00Z'));assert.equal(a.fase,'Asia');assert.equal(a.dia,'2026-12-22');assert.equal(a.previo,'2026-12-21');
 assert.equal(contextoNiveles(t('2026-12-22T07:59Z')).fase,'Asia');const b=contextoNiveles(t('2026-12-22T08:00Z'));assert.equal(b.fase,'NY');assert.equal(b.ventanas.Asia[0],t('2026-12-21T23:00Z'));assert.equal(b.ventanas.Asia[1],t('2026-12-22T08:00Z'));assert.equal(b.ventanas.Londres,undefined);
 assert.ok(contextoNiveles(t('2026-12-22T14:15Z')).ventanas.Londres);assert.equal(contextoNiveles(t('2026-12-20T16:00Z')).valido,false);
});
test('Niveles: VWAP, POC y pivotes de NY; cuatro contratos y vencimientos separados, parcial explícito',()=>{
 const c=crearCalculoNiveles(t('2026-12-22T08:00Z'));
 for(const [i,s]of ['NQ','MNQ','ES','MES'].entries()){const d=i*100;for(const e of [trade(s,s+'H7','2026-12-21T14:30Z',100+d,2),trade(s,s+'H7','2026-12-21T14:31Z',104+d),trade(s,s+'H7','2026-12-21T20:59Z',102+d),trade(s,s+'H7','2026-12-21T23:30Z',106+d),trade(s,s+'H7','2026-12-22T07:50Z',98+d)])c.evento(e);}
 c.evento(trade('NQ','NQM7','2026-12-21T15:00Z',900));c.evento(trade('NQ','MNQH7','2026-12-21T15:00Z',999));c.evento(trade('NQ','NQ','2026-12-21T15:00Z',999));
 const r=c.resultado();for(const [i,s]of ['NQ','MNQ','ES','MES'].entries()){const n=Object.fromEntries(r.contratos[s+'H7'].niveles.map(l=>[l.nombre,l]));assert.equal(n.PDH.precio,104+i*100);assert.equal(n.PDL.precio,100+i*100);assert.equal(n.PDC.precio,102+i*100);assert.equal(n.VWAP.precio,101.5+i*100);assert.equal(n.POC.precio,100+i*100);assert.equal(n.Pivote.precio,102+i*100);assert.equal(n.R1.precio,104+i*100);assert.equal(n.S1.precio,100+i*100);assert.equal(n['Asia High'].precio,106+i*100);assert.equal(n['Asia Low'].precio,98+i*100);assert.ok(Object.values(n).every(l=>l.parcial));}
 assert.equal(r.contratos.NQM7.niveles.find(l=>l.nombre==='PDH').precio,900);assert.equal(r.contratos.NQ,undefined);
});
test('Niveles: cobertura real no parcial, empate POC al menor, Londres y sesión completa',()=>{
 const c=crearCalculoNiveles(t('2026-12-22T14:15Z'));for(let m=t('2026-12-21T14:30Z');m<t('2026-12-21T21:00Z');m+=60000)c.evento({type:'trade',symbol:'MNQ',contract:'MNQH7',time:m,recv:m,price:100,size:1});
 c.evento(trade('MNQ','MNQH7','2026-12-22T09:00Z',103));c.evento(trade('MNQ','MNQH7','2026-12-22T14:00Z',99));const r=c.resultado(),n=r.contratos.MNQH7.niveles;assert.equal(n.find(l=>l.nombre==='PDH').parcial,false);assert.equal(n.find(l=>l.sesion==='Londres'&&l.nombre==='High').precio,103);assert.equal(n.find(l=>l.sesion==='Londres'&&l.nombre==='Low').precio,99);
 const a=crearCalculoNiveles(t('2026-12-21T23:00Z'));a.evento(trade('MNQ','MNQH7','2026-12-21T14:30Z',100));a.evento(trade('MNQ','MNQH7','2026-12-21T20:00Z',104));assert.equal(a.resultado().contratos.MNQH7.niveles.find(l=>l.nombre==='POC').precio,100);assert.ok(a.resultado().contratos.MNQH7.niveles.some(l=>l.nombre==='Sesión completa High'));
});
test('Niveles: Pivote/R1/S1 al tick0.25 desde fórmula sin redondear; VWAP conserva precisión',()=>{
 for(const s of ['NQ','MNQ','ES','MES']){const c=crearCalculoNiveles(t('2026-12-22T08:00Z'));for(const [h,p,v]of [['2026-12-21T14:30Z',100,1],['2026-12-21T15:00Z',101,1],['2026-12-21T20:59Z',100.25,3]])c.evento(trade(s,s+'H7',h,p,v));const n=Object.fromEntries(c.resultado().contratos[s+'H7'].niveles.map(n=>[n.nombre,n.precio]));assert.equal(n.Pivote,100.5);assert.equal(n.R1,100.75);assert.equal(n.S1,99.75);assert.equal(n.VWAP,100.35);assert.equal(n.PDH,101);assert.equal(n.PDL,100);assert.equal(n.PDC,100.25);}
});
test('Servicio: lector real en worker, snapshot temporal, caché por fase sin bloquear recepción',async tcase=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'nqa-niveles-'));tcase.after(()=>fs.rmSync(d,{recursive:true,force:true}));fs.writeFileSync(path.join(d,'eventos-2026-12-21.jsonl'),JSON.stringify(trade('MES','MESH7','2026-12-21T14:30Z',100))+'\n');
 const s=crearServicioNiveles({grabar:d,ahora:()=>t('2026-12-21T23:00Z')});assert.equal(s.consultar().estado,'CALCULANDO');await s.esperar();const r=s.consultar();assert.equal(r.estado,'CALCULADO');assert.equal(r.contratos.MESH7.niveles.find(l=>l.nombre==='PDH').precio,100);assert.equal(s.consultar(),r);
});
test('Niveles HTTP: puerto0, worker real y datos temporales; la página HTTPS no accede directamente',async tcase=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'nqa-niveles-http-')),grabar=path.join(d,'eventos');fs.mkdirSync(grabar);const reloj=path.join(d,'reloj.mjs');fs.writeFileSync(reloj,"Date.now=()=>Date.parse('2026-12-22T08:00Z');");fs.writeFileSync(path.join(grabar,'eventos-2026-12-21.jsonl'),JSON.stringify(trade('NQ','NQH7','2026-12-21T15:00Z',100))+'\n');
 const child=spawn(process.execPath,['--import',pathToFileURL(reloj).href,fileURLToPath(new URL('../bridge/puente.mjs',import.meta.url)),'--port','0','--grabar',grabar],{windowsHide:true,stdio:['ignore','ignore','pipe']});let log='',puerto=0;child.stderr.on('data',b=>{log+=b;puerto=+/127\.0\.0\.1:(\d+)/.exec(log)?.[1]||0;});const salida=new Promise(r=>child.once('exit',r));
 try{for(let n=0;n<150&&!puerto;n++)await new Promise(r=>setTimeout(r,20));assert.ok(puerto,log);const url='http://127.0.0.1:'+puerto;let dato;for(let n=0;n<100;n++){const r=await fetch(url+'/niveles-sesion');assert.ok([200,202].includes(r.status));dato=await r.json();if(dato.estado!=='CALCULANDO')break;await new Promise(r=>setTimeout(r,20));}assert.equal(dato.estado,'CALCULADO');assert.equal(dato.contratos.NQH7.niveles.find(l=>l.nombre==='PDH').precio,100);assert.equal((await fetch(url+'/niveles-sesion',{headers:{Origin:'https://app.tradesea.ai'}})).status,403);assert.equal((await fetch(url+'/estado',{headers:{Accept:'application/json'}})).status,200);
 }finally{child.kill();await salida;fs.rmSync(d,{recursive:true,force:true});}
});

test('Horario de verano de Nueva York: 12 y 15 de marzo de 2027, minutas de la Fed y Año Nuevo',async()=>{
 const {sesionDia,instanteNY}=await import('../bridge/calendario.mjs'),mx=s=>Date.parse(s+':00-06:00');
 for(const [dia,abre,cierra]of [['2026-12-30','08:30','15:00'],['2027-03-12','08:30','15:00'],['2027-03-15','07:30','14:00']]){const s=sesionDia(dia);assert.equal(s.inicio_ms,mx(dia+'T'+abre));assert.equal(s.cierre_ms,mx(dia+'T'+cierra));assert.equal(s.sin_sesion,false);}
 assert.equal(instanteNY('2026-12-30',840),mx('2026-12-30T13:00'),'minutas: 14:00 de Nueva York');assert.equal(sesionDia('2027-01-01').sin_sesion,true);assert.equal(contextoNiveles(mx('2027-01-01T09:00')).valido,false);
 const i=contextoNiveles(mx('2027-03-12T09:00')),v=contextoNiveles(mx('2027-03-15T09:00'));
 assert.deepEqual(i.ventanas.Asia,[mx('2027-03-11T17:00'),mx('2027-03-12T02:00')]);assert.deepEqual(i.ventanas.Londres,[mx('2027-03-12T02:00'),mx('2027-03-12T08:15')]);
 assert.deepEqual(v.ventanas.Asia,[mx('2027-03-14T16:00'),mx('2027-03-15T01:00')]);assert.deepEqual(v.ventanas.Londres,[mx('2027-03-15T01:00'),mx('2027-03-15T07:15')]);assert.equal(v.previo,'2027-03-12');
 assert.equal(contextoNiveles(mx('2027-03-14T16:30')).dia,'2027-03-15','el domingo del cambio Asia abre a las 16:00 de México');
});
