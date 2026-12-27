// CDP para probar NUESTRA página en un navegador headless y perfil temporal propio.
// No usa perfiles del usuario ni automatiza Quantower/Tradesea. Cero librerías externas.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import http from 'node:http';import {spawn,execFile} from 'node:child_process';import {fileURLToPath} from 'node:url';
export const navegador = [process.env.NQA_BROWSER,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium'].find(x=>x&&fs.existsSync(x));
const pausaLimpieza=ms=>new Promise(r=>setTimeout(r,ms));
function validarPerfilTemporal(dir) {
 const destino=path.resolve(dir),temporal=path.resolve(os.tmpdir());
 if(path.dirname(destino)!==temporal||!/^nqa-browser-[\w-]+$/.test(path.basename(destino)))throw Error('Ruta de limpieza fuera del perfil temporal propio');
 if(fs.existsSync(destino)){const stat=fs.lstatSync(destino);if(!stat.isDirectory()||stat.isSymbolicLink()||path.dirname(fs.realpathSync(destino))!==fs.realpathSync(temporal))throw Error('Perfil temporal no es un directorio propio directo');}
 return destino;
}
export async function borrarPerfilTemporal(dir,{plazo_ms=20000,alReintentar=async()=>{},borrar=f=>fs.promises.rm(f,{recursive:true,force:true,maxRetries:0})}={}) {
 const destino=validarPerfilTemporal(dir),inicio=Date.now();let intento=0;
 while(true){validarPerfilTemporal(destino);try{await borrar(destino);return;}catch(error){
  if(!['EPERM','EACCES','EBUSY','ENOTEMPTY'].includes(error.code)||Date.now()-inicio>=plazo_ms)throw error;
  await alReintentar(++intento);await pausaLimpieza(Math.min(1000,50*2**Math.min(intento,5)));
 }}
}
async function cerrarProcesosPerfil(dir) {
 validarPerfilTemporal(dir);if(process.platform!=='win32')return;
 const script="$nqaPerfil='"+dir.replace(/'/g,"''")+"';$nqaPids=@(Get-CimInstance Win32_Process -Filter \"Name='chrome.exe' OR Name='msedge.exe' OR Name='crashpad_handler.exe'\" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($nqaPerfil) } | Select-Object -ExpandProperty ProcessId);foreach($nqaPid in $nqaPids){Stop-Process -Id $nqaPid -Force -ErrorAction SilentlyContinue};if($nqaPids.Count){Wait-Process -Id $nqaPids -Timeout 5 -ErrorAction SilentlyContinue}";
 await new Promise(resolve=>execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,timeout:8000},()=>resolve()));
}
// Un solo reintento, y únicamente si Chrome no llegó a abrir: un fallo de la prueba nunca se repite.
export async function conNavegador(prueba, opciones={}) {
 try{return await abrirNavegador(prueba,opciones);}catch(e){if(!/^No se abrió CDP/.test(e.message)||opciones.signal?.aborted)throw e;return abrirNavegador(prueba,opciones);}
}
async function abrirNavegador(prueba, opciones={}) {
 const root=fileURLToPath(new URL('../../',import.meta.url)),dir=fs.mkdtempSync(path.join(os.tmpdir(),'nqa-browser-'));
 const tipos={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.ico':'image/x-icon','.m4a':'audio/mp4'};
 const servidor=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),ruta=u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname),f=path.resolve(root,'.'+ruta);
  if(opciones.interceptar?.(req,res))return;
  if(opciones.superficies&&ruta==='/data/replay.json'){res.writeHead(200,{'content-type':'application/json'});return res.end('{"sessions":[],"sessionsES":[]}');} // nunca usa replay local ignorado ni CME
  const permitido=['herramientas','scripts','bridge','assets',...(opciones.superficies?['extension','data','audio']:[])].some(d=>f.startsWith(path.join(root,d)+path.sep))||(opciones.superficies&&['/index.html','/manifest.webmanifest','/sw.js'].includes(ruta));
  if(!f.startsWith(path.resolve(root)+path.sep)||!permitido){res.writeHead(403);return res.end();}fs.readFile(f,(e,b)=>{res.writeHead(e?404:200,{'content-type':tipos[path.extname(f)]||'text/plain'});res.end(e?'No existe':b);});});
 await new Promise(r=>servidor.listen(0,'127.0.0.1',r));const base=`http://${opciones.serviceWorker?'localhost':'127.0.0.1'}:${servidor.address().port}`;
 const hijo=spawn(navegador,['--headless=new','--mute-audio','--disable-gpu','--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:'ignore',windowsHide:true});
 let error,falloOriginal;hijo.once('error',e=>{error=e;});const salida=new Promise(r=>hijo.once('close',r));let ws,contador=0;const pendientes=new Map();
 const control=new AbortController();let cerrado=false;
 const cancelar=()=>control.abort(opciones.signal?.reason||Error('Prueba de navegador cancelada'));
 opciones.signal?.addEventListener('abort',cancelar,{once:true});if(opciones.signal?.aborted)cancelar();
 const limite=setTimeout(()=>control.abort(Error('Plazo del navegador de prueba agotado')),opciones.plazo_ms??45000);
 const abortada=new Promise((_,rechazar)=>{const f=()=>rechazar(control.signal.reason);if(control.signal.aborted)f();else control.signal.addEventListener('abort',f,{once:true});});
 const pausa=async ms=>{if(control.signal.aborted)throw control.signal.reason;await new Promise(r=>setTimeout(r,ms));if(control.signal.aborted)throw control.signal.reason;};
 try {
  const trabajar=async()=>{
  for(let i=0;!fs.existsSync(path.join(dir,'DevToolsActivePort'));i++){if(error)throw error;if(i>180)throw new Error('No se abrió CDP del navegador de prueba');await pausa(100);}
  const puerto=fs.readFileSync(path.join(dir,'DevToolsActivePort'),'utf8').split('\n')[0],tabs=await(await fetch(`http://127.0.0.1:${puerto}/json/list`)).json();
  ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true});});
  const errores=[];ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errores.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errores.push(m.params.args.map(a=>a.value||a.description||'').join(' '));if(pendientes.has(m.id)){const p=pendientes.get(m.id);pendientes.delete(m.id);clearTimeout(p.timer);m.error?p.reject(new Error(m.error.message)):p.resolve(m.result);}});
  const enviar=(method,params={})=>new Promise((resolve,reject)=>{if(cerrado||control.signal.aborted)return reject(control.signal.reason||Error('Navegador cerrado'));const id=++contador,timer=setTimeout(()=>{pendientes.delete(id);reject(new Error('CDP agotó tiempo: '+method));},8000);pendientes.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));});
  const evaluar=async expression=>{const r=await enviar('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.text+': '+JSON.stringify(r.exceptionDetails.exception));return r.result.value;};
  await enviar('Page.enable');await enviar('Runtime.enable');
  await enviar('Page.addScriptToEvaluateOnNewDocument',{source:`window.__requestsPuente=0;window.__copiado='';Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{window.__copiado=s;}}});const realFetch=window.fetch;window.fetch=(u,o)=>{if(String(u).startsWith('http://127.0.0.1:8765/')){window.__requestsPuente++;return Promise.resolve(new Response(JSON.stringify({ahora_ms:Date.now(),feed:{MNQ:{ultimo_tick_ms:Date.now(),latencia_ms:0}},corte_activo:true}),{headers:{'content-type':'application/json'}}));}return realFetch(u,o);};`});
  if(opciones.superficies)await enviar('Page.addScriptToEvaluateOnNewDocument',{source:`window.WebSocket=class{static OPEN=1;static CLOSED=3;constructor(){this.readyState=3;}send(){}close(){this.readyState=3;}};`});
  await enviar('Page.navigate',{url:base+(opciones.ruta||'/herramientas/riesgo.html')});
  for(let i=0;i<150;i++){if(await evaluar(opciones.ruta?"document.readyState==='complete'&&document.body!==null":"document.getElementById('clc-principal')?.classList.contains('clc-panel')===true"))break;await pausa(50);}
  await evaluar('document.fonts.ready.then(()=>true)');
  await prueba({enviar,evaluar,pausa,base,errores,perfilTemporal:dir});
  await enviar('Browser.close').catch(()=>{});
  };
  await Promise.race([trabajar(),abortada]);
 } catch(error){falloOriginal=error;throw error;} finally {
  cerrado=true;clearTimeout(limite);opciones.signal?.removeEventListener('abort',cancelar);if(!control.signal.aborted)control.abort(Error('Navegador de prueba cerrado'));
  for(const p of pendientes.values()){clearTimeout(p.timer);p.reject(new Error('Se cerró el navegador de prueba'));}pendientes.clear();ws?.close();
  await Promise.race([salida,pausaLimpieza(1000)]);
  if(hijo.exitCode==null&&hijo.pid){if(process.platform==='win32')await new Promise(r=>execFile('taskkill.exe',['/PID',String(hijo.pid),'/T','/F'],{windowsHide:true,timeout:5000},()=>r()));else hijo.kill();}
  await Promise.race([salida,pausaLimpieza(3000)]);servidor.closeAllConnections();await new Promise(r=>servidor.close(r));
  try{await cerrarProcesosPerfil(dir);await borrarPerfilTemporal(dir,{alReintentar:n=>n===1||n%5===0?cerrarProcesosPerfil(dir):Promise.resolve()});}
  catch(error){if(falloOriginal)throw new AggregateError([falloOriginal,error],'Prueba y limpieza fallaron: '+falloOriginal.message+'; '+error.message);throw error;}
 }
}
