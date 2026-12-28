// Cálculos locales sobre operaciones grabadas; no conoce plataformas ni órdenes.
import fs from 'node:fs';import path from 'node:path';import readline from 'node:readline';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {fechaMexico,diaAnterior,partesZona,sesionDia,instanteNY,ZONA_NY} from './calendario.mjs';
import {crearRevision} from './revisar-dia.mjs';
// Hora de Nueva York: Asia 18:00–03:00, Londres 03:00–09:15, sesión completa 18:00–17:00. En México cambia sola con su horario de verano.
const siguiente=d=>new Date(Date.parse(d+'T12:00Z')+86400000).toISOString().slice(0,10);
export function contextoNiveles(ahora){
 const p=partesZona(ahora,ZONA_NY),min=+p.hour*60+ +p.minute,dia=p.year+'-'+p.month+'-'+p.day,asia=min>=1080||min<180,operativo=min>=1080?siguiente(dia):dia;
 let previo=diaAnterior(operativo);for(let n=0;sesionDia(previo)?.sin_sesion&&n<14;n++)previo=diaAnterior(previo);
 const ny=sesionDia(previo),valido=sesionDia(operativo)?.calendario_validado&&!sesionDia(operativo).sin_sesion;
 const ventanas={NY:[ny.inicio_ms,ny.cierre_ms],completa:[instanteNY(diaAnterior(previo),1080),instanteNY(previo,1020)]};
 if(!asia){ventanas.Asia=[instanteNY(diaAnterior(operativo),1080),instanteNY(operativo,180)];if(min>=555)ventanas.Londres=[instanteNY(operativo,180),instanteNY(operativo,555)];}
 return {dia:operativo,previo,fase:asia?'Asia':'NY',valido,ventanas,clave:operativo+':'+(asia?'Asia':'NY')+':'+Boolean(ventanas.Londres)};
}
function agregado(v,s){return {revision:crearRevision(v[0],v[1],s),max:-Infinity,min:Infinity,cierre:null,ultimo:-Infinity,pv:0,volumen:0,perfil:new Map(),operaciones:0};}
export function crearCalculoNiveles(ahora){
 const contexto=contextoNiveles(ahora),contratos=new Map();
 return {contexto,evento(e){
  if(!e||!['trade','book'].includes(e.type)||!Number.isFinite(e.recv))return;
  const m=/^(MNQ|MES|NQ|ES)[FGHJKMNQUVXZ]\d{1,4}$/.exec(e.contract||'');if(!m||m[1]!==e.symbol)return;
  if(!Object.values(contexto.ventanas).some(([a,b])=>e.recv>=a&&e.recv<b))return;
  let c=contratos.get(e.contract);if(!c){c=Object.fromEntries(Object.entries(contexto.ventanas).map(([n,v])=>[n,agregado(v,e.symbol)]));contratos.set(e.contract,c);}
  for(const [n,[a,b]]of Object.entries(contexto.ventanas)){
   const r=c[n];r.revision.evento(e);const t=e.time??e.recv;
   if(e.type!=='trade'||t<a||t>=b||![e.price,e.size].every(v=>Number.isFinite(v)&&v>0)||Math.abs(e.price*4-Math.round(e.price*4))>1e-6)continue;
   r.max=Math.max(r.max,e.price);r.min=Math.min(r.min,e.price);if(t>=r.ultimo){r.ultimo=t;r.cierre=e.price;}r.pv+=e.price*e.size;r.volumen+=e.size;r.operaciones++;r.perfil.set(e.price,(r.perfil.get(e.price)||0)+e.size);
  }
 },resultado(){
  const salida={estado:contexto.valido?'CALCULADO':'SIN_SESION',dia:contexto.dia,previo:contexto.previo,fase:contexto.fase,calculado_ms:ahora,origen:'grabacion_local',criterio:'Operaciones por time (recv si falta); cobertura por recv; POC por volumen a precio, empate al menor; pivotes clásicos de NY',contratos:{}};
  for(const [codigo,c]of contratos){const niveles=[],resumen={};
   for(const [n,r]of Object.entries(c)){const rev=r.revision.resultado();resumen[n]={completa:rev.completa&&contexto.valido&&r.operaciones>0,operaciones:r.operaciones,cortes:rev.cortes.length,cobertura_ms:rev.tiempo_cubierto_ms};}
   const poner=(sesion,nombre,precio,n)=>{if(Number.isFinite(precio)&&precio>0&&contexto.valido)niveles.push({sesion,nombre,precio,parcial:!resumen[n].completa,fuente:n,desde_ms:contexto.ventanas[n][0],hasta_ms:contexto.ventanas[n][1]});};
   const ny=c.NY,fase=contexto.fase;poner(fase,'PDH',ny.max,'NY');poner(fase,'PDL',ny.min,'NY');poner(fase,'PDC',ny.cierre,'NY');
   if(ny.volumen>0){poner(fase,'VWAP',ny.pv/ny.volumen,'NY');const poc=[...ny.perfil].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0][0];poner(fase,'POC',poc,'NY');const p=(ny.max+ny.min+ny.cierre)/3,tick=v=>Math.round(v*4)/4;poner(fase,'Pivote',tick(p),'NY');poner(fase,'R1',tick(2*p-ny.min),'NY');poner(fase,'S1',tick(2*p-ny.max),'NY');}
   if(fase==='Asia'){poner(fase,'Sesión completa High',c.completa.max,'completa');poner(fase,'Sesión completa Low',c.completa.min,'completa');}
   else{poner(fase,'Asia High',c.Asia.max,'Asia');poner(fase,'Asia Low',c.Asia.min,'Asia');if(c.Londres){poner('Londres','High',c.Londres.max,'Londres');poner('Londres','Low',c.Londres.min,'Londres');}}
   salida.contratos[codigo]={simbolo:/^(MNQ|MES|NQ|ES)/.exec(codigo)[1],vencimiento:codigo,niveles,resumen};
  }return salida;
 }};
}
export async function calcularNivelesArchivo({grabar,ahora=Date.now()}){
 const c=crearCalculoNiveles(ahora),dias=new Set();for(const [a,b]of Object.values(c.contexto.ventanas)){for(let d=fechaMexico(a),fin=fechaMexico(b-1);d<=fin;d=siguiente(d))dias.add(d);}
 const leidos=[],ausentes=[];for(const d of [...dias].sort()){
  const nombre='eventos-'+d+'.jsonl',archivo=path.join(grabar,nombre);if(!fs.existsSync(archivo)){ausentes.push(nombre);continue;}
  // Snapshot de tamaño: no persigue al grabador activo ni carga el día en memoria.
  const tam=fs.statSync(archivo).size;if(!tam)continue;
  for await(const l of readline.createInterface({input:fs.createReadStream(archivo,{end:tam-1})})){try{c.evento(JSON.parse(l));}catch{/* línea parcial no es un dato */}}
  leidos.push(nombre);
 }return {...c.resultado(),archivos:leidos,ausentes};
}
export function crearServicioNiveles({grabar,ahora=Date.now,ejecutar}={}){
 let cache=null,trabajo=null,reintentar=0;
 const lanzar=ejecutar||((t)=>new Promise((resolve,reject)=>{const w=new Worker(new URL('./niveles-sesion.mjs',import.meta.url),{execArgv:[],resourceLimits:{maxOldGenerationSizeMb:128},workerData:{tipo:'niveles',grabar,ahora:t}}),limite=setTimeout(()=>{void w.terminate();reject(Error('Tiempo de cálculo agotado'));},90000);w.once('message',v=>{clearTimeout(limite);resolve(v);});w.once('error',e=>{clearTimeout(limite);reject(e);});w.once('exit',codigo=>{clearTimeout(limite);if(codigo)reject(Error('Trabajador terminado: '+codigo));});}));
 return {consultar(){const t=ahora(),ctx=contextoNiveles(t);if(cache?.clave===ctx.clave&&cache.dato.estado!=='ERROR')return cache.dato;
  if(!trabajo&&t>=reintentar){trabajo=Promise.resolve().then(()=>lanzar(t)).then(dato=>{cache={clave:ctx.clave,dato};},()=>{cache={clave:ctx.clave,dato:{estado:'ERROR',motivo:'No se pudo calcular la grabación local',contratos:{}}};reintentar=ahora()+30000;}).finally(()=>{trabajo=null;});}
  return cache?.clave===ctx.clave?cache.dato:{estado:'CALCULANDO',dia:ctx.dia,fase:ctx.fase,contratos:{}};
 },async esperar(){await trabajo;}};
}
if(!isMainThread&&workerData?.tipo==='niveles')parentPort.postMessage(await calcularNivelesArchivo(workerData));
