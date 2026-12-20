// Solo lectura. --aislado usa puerto 0/perfil temporal y excluye CME.
// --real permite únicamente GET de salud; --cdp es opcional y requiere depuración local ya abierta por el usuario.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {navegador,conNavegador} from './fixtures/navegador.mjs';
export const VISTAS=['hoy','inicio','lecciones','examen','tpsl','directo','biblioteca','glosario','panel','diario','sim'];
export async function auditarAislado() {
 if(!navegador||typeof WebSocket==='undefined')return {estado:'bloqueado por entorno',motivo:'Falta Chrome/Edge o WebSocket de Node 24',filas:[]};
 const filas=[],errores=[],audios=[],contratos=[];const anchos=[360,768,1440,1920];
 await conNavegador(async({enviar,evaluar,pausa,base,errores:consola})=>{
  for(const ancho of anchos){
   await enviar('Emulation.setDeviceMetricsOverride',{width:ancho,height:1000,deviceScaleFactor:1,mobile:false});
   for(const vista of VISTAS){await evaluar(`location.hash=${JSON.stringify('#'+vista)}`);await pausa(160);const r=await evaluar("({ancho:innerWidth,scroll:document.documentElement.scrollWidth,contenido:document.getElementById('app')?.textContent.trim().length||0})");filas.push({superficie:'copia aislada',vista,ancho,estado:r.contenido>0&&r.scroll<=r.ancho+1?'verificado':'sin verificar',...r});}
  }
  await evaluar("location.hash='#biblioteca'");await pausa(200);
  audios.push(...await evaluar(`(async()=>{const r=[];for(const src of document.querySelectorAll('#nblm-podcasts source')){const a=new Audio();a.preload='metadata';const duracion=await new Promise((ok,no)=>{const t=setTimeout(()=>no(Error('Audio sin metadatos')),12000);a.onloadedmetadata=()=>{clearTimeout(t);ok(a.duration);};a.onerror=()=>{clearTimeout(t);no(Error('Audio ilegible'));};a.src=src.src;});r.push({archivo:new URL(src.src).pathname,duracion_seg:duracion});a.src='';a.load();}return r;})()`));
  await enviar('Page.navigate',{url:base+'/herramientas/riesgo.html'});for(let i=0;i<100;i++){if(await evaluar("!!document.getElementById('clc-principal')?.classList.contains('clc-panel')"))break;await pausa(40);}
  for(const ancho of anchos){await enviar('Emulation.setDeviceMetricsOverride',{width:ancho,height:1000,deviceScaleFactor:1,mobile:false});const r=await evaluar("({ancho:innerWidth,scroll:document.documentElement.scrollWidth})");filas.push({superficie:'herramienta aislada',vista:'riesgo',ancho,estado:r.scroll<=r.ancho+1?'verificado':'sin verificar',...r});}
  // Revisa el código de panel en página normal con WebSocket simulado, NO la extensión instalada.
  await evaluar(`localStorage.setItem('nqa-panel',JSON.stringify({sym:'MNQ',contratos:Object.fromEntries(['NQ','MNQ','ES','MES'].map((s,i)=>[s,{reglas:[{id:s,lista:'Lista '+s,m:'precio',op:'>',v:100}],cfg:{['Lista '+s]:{sl:10+i,tp:20+i,dir:1}}}]))}))`);
  await enviar('Page.navigate',{url:base+'/extension/panel.html'});for(let i=0;i<150;i++){if(await evaluar("document.querySelector('#clc-principal')?.classList.contains('clc-panel')===true"))break;await pausa(40);}
  for(const ancho of anchos){await enviar('Emulation.setDeviceMetricsOverride',{width:ancho,height:1000,deviceScaleFactor:1,mobile:false});await pausa(80);const r=await evaluar("({ancho:innerWidth,scroll:document.documentElement.scrollWidth,clc:document.getElementById('clc-principal')?.classList.contains('clc-panel'),be:!!document.querySelector('[data-reg-be]')})");filas.push({superficie:'panel aislado',vista:'panel',ancho,estado:r.clc&&r.be&&r.scroll<=r.ancho+1?'verificado':'sin verificar',...r});}
  for(const [i,s]of ['NQ','MNQ','ES','MES'].entries()){await evaluar(`document.getElementById('sym').value=${JSON.stringify(s)};document.getElementById('sym').dispatchEvent(new Event('change'))`);await pausa(30);const r=await evaluar("({simbolo:document.getElementById('sym').value,sl:+document.querySelector('[data-reg-cfg=sl]').value,lista:document.getElementById('reg-out').textContent})");contratos.push({simbolo:s,estado:r.simbolo===s&&r.sl===10+i&&r.lista.includes('Lista '+s)?'verificado':'sin verificar'});}
  errores.push(...consola.map(s=>String(s).slice(0,300)));
 },{superficies:true,ruta:'/index.html#hoy'});
 return {estado:filas.every(f=>f.estado==='verificado')&&contratos.every(c=>c.estado==='verificado')&&audios.length===7&&audios.every(a=>a.duracion_seg>0)&&!errores.length?'verificado':'sin verificar',alcance:'52 mediciones 360/768/1440/1920; once vistas, herramienta y panel, siete metadatos de audio y cuatro contratos; puente simulado, nunca CME',filas,audios,contratos,errores_consola:errores,extension_instalada:'bloqueado por entorno',perfil_autenticado:'bloqueado por entorno'};
}
export async function auditarHTTPReal() {
 const filas=[];
 for(const [superficie,url]of [['pública','https://maikolv.github.io/nq-academy/'],['local','http://127.0.0.1:8765/estado'],['repetición','http://127.0.0.1:8766/estado']]){
  try{const r=await fetch(url,{headers:{Accept:superficie==='pública'?'text/html':'application/json'},signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error('HTTP '+r.status);if(superficie==='pública'){const s=await r.text();filas.push({superficie,estado:'verificado',evidencia:'HTTP 200; vistas en código '+VISTAS.filter(v=>s.includes('"'+v+'"')).length,limite:'No acredita publicación de cambios locales ni perfil'});}else{const j=await r.json();filas.push({superficie,estado:'verificado',inicio_utc:j.inicio_utc,supervision_activa:j.supervision?.activa,simbolos_con_telemetria:Object.keys(j.feed||{}),limite:'Solo salud HTTP; no acredita sesión completa ni ejecuta repetición'});}}
  catch(error){filas.push({superficie,estado:'bloqueado por entorno',motivo:error.message});}
 }
 return {filas};
}
async function cdpPagina(url) {
 const ws=new WebSocket(url),pendientes=new Map();let id=0;
 await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true});});
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data),p=pendientes.get(m.id);if(p){clearTimeout(p.timer);pendientes.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}});
 const enviar=(method,params={})=>new Promise((resolve,reject)=>{const n=++id,timer=setTimeout(()=>{pendientes.delete(n);reject(Error('CDP agotó tiempo'));},8000);pendientes.set(n,{resolve,reject,timer});ws.send(JSON.stringify({id:n,method,params}));});
 const evaluar=async expression=>{const r=await enviar('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error('Excepción de la página');return r.result.value;};
 return {enviar,evaluar,cerrar:()=>ws.close()};
}
export async function auditarChromeReal(baseCDP) {
 const base=new URL(baseCDP);if(base.protocol!=='http:'||!['127.0.0.1','localhost'].includes(base.hostname)||['8765','8766'].includes(base.port))throw Error('CDP debe usar un puerto local independiente abierto por el usuario');
 let tabs;try{tabs=await(await fetch(new URL('/json/list',base),{signal:AbortSignal.timeout(3000)})).json();}catch{return {estado:'bloqueado por entorno',motivo:'Chrome no expone CDP en ese puerto'};}
 const objetivos=[['pública',u=>u.startsWith('https://maikolv.github.io/nq-academy/')],['local',u=>u.startsWith('http://127.0.0.1:8765/')],['extensión instalada',u=>u.startsWith('chrome-extension://ekbooffidmfgjfkfigpajimbbckmkcff/panel.html')]],filas=[];
 for(const [superficie,seleccionar]of objetivos){const tab=tabs.find(t=>t.type==='page'&&seleccionar(t.url||''));if(!tab){filas.push({superficie,estado:'bloqueado por entorno',motivo:'Abre esta superficie en Chrome antes de verificar'});continue;}const c=await cdpPagina(tab.webSocketDebuggerUrl);try{const r=await c.evaluar("({ancho:innerWidth,scroll:document.documentElement.scrollWidth,clc:document.getElementById('clc-principal')?.classList.contains('clc-panel')||!!document.querySelector('#sim-clc.clc-panel'),perfil_panel:document.getElementById('perfil-estado')?.textContent.includes('Perfil conectado')||false})");filas.push({superficie,estado:r.scroll<=r.ancho+1?'verificado':'sin verificar',...r,limite:'Mide la vista/anchura actuales; perfil_panel es estado visual, no verificación Supabase ni prueba de una llamada'});}finally{c.cerrar();}}
 return {filas};
}
async function main(){const args=process.argv.slice(2),reporte={fecha_utc:new Date().toISOString()};if(args.includes('--real'))reporte.http=await auditarHTTPReal();else reporte.aislado=await auditarAislado();const i=args.indexOf('--cdp');if(i>=0)reporte.chrome=await auditarChromeReal(args[i+1]);console.log(JSON.stringify(reporte,null,2));const s=args.indexOf('--salida');if(s>=0)fs.writeFileSync(path.resolve(args[s+1]),JSON.stringify(reporte,null,2));if(reporte.aislado?.estado==='sin verificar')process.exitCode=1;}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(error=>{console.error(error.message);process.exitCode=1;});
