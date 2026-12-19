// CDP para probar NUESTRA página en un navegador headless y perfil temporal propio.
// No usa perfiles del usuario ni automatiza Quantower/Tradesea. Cero librerías externas.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import http from 'node:http';import {spawn,spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
export const navegador = [process.env.NQA_BROWSER,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium'].find(x=>x&&fs.existsSync(x));
export async function conNavegador(prueba) {
 const root=fileURLToPath(new URL('../../',import.meta.url)),dir=fs.mkdtempSync(path.join(os.tmpdir(),'nqa-browser-'));
 const tipos={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml'};
 const servidor=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(!f.startsWith(root)||!['herramientas','scripts','bridge','assets'].some(d=>f.startsWith(path.join(root,d)+path.sep))){res.writeHead(403);return res.end();}fs.readFile(f,(e,b)=>{res.writeHead(e?404:200,{'content-type':tipos[path.extname(f)]||'text/plain'});res.end(e?'No existe':b);});});
 await new Promise(r=>servidor.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${servidor.address().port}`;
 const hijo=spawn(navegador,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:'ignore',windowsHide:true});
 let error;hijo.once('error',e=>{error=e;});const salida=new Promise(r=>hijo.once('exit',r));let ws,contador=0;const pendientes=new Map();
 const pausa=ms=>new Promise(r=>setTimeout(r,ms));
 try {
  for(let i=0;!fs.existsSync(path.join(dir,'DevToolsActivePort'));i++){if(error)throw error;if(i>180)throw new Error('No se abrió CDP del navegador de prueba');await pausa(100);}
  const puerto=fs.readFileSync(path.join(dir,'DevToolsActivePort'),'utf8').split('\n')[0],tabs=await(await fetch(`http://127.0.0.1:${puerto}/json/list`)).json();
  ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true});});
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(pendientes.has(m.id)){const p=pendientes.get(m.id);pendientes.delete(m.id);clearTimeout(p.timer);m.error?p.reject(new Error(m.error.message)):p.resolve(m.result);}});
  const enviar=(method,params={})=>new Promise((resolve,reject)=>{const id=++contador,timer=setTimeout(()=>{pendientes.delete(id);reject(new Error('CDP agotó tiempo: '+method));},8000);pendientes.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));});
  const evaluar=async expression=>{const r=await enviar('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.text+': '+JSON.stringify(r.exceptionDetails.exception));return r.result.value;};
  await enviar('Page.enable');await enviar('Runtime.enable');
  await enviar('Page.addScriptToEvaluateOnNewDocument',{source:`window.__requestsPuente=0;window.__copiado='';Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{window.__copiado=s;}}});const realFetch=window.fetch;window.fetch=(u,o)=>{if(String(u).startsWith('http://127.0.0.1:8765/')){window.__requestsPuente++;return Promise.resolve(new Response(JSON.stringify({ahora_ms:Date.now(),feed:{MNQ:{ultimo_tick_ms:Date.now(),latencia_ms:0}},corte_activo:true}),{headers:{'content-type':'application/json'}}));}return realFetch(u,o);};`});
  await enviar('Page.navigate',{url:base+'/herramientas/riesgo.html'});
  for(let i=0;i<150;i++){if(await evaluar("document.getElementById('disp-rsi')!==null && document.getElementById('hora').value!==''"))break;await pausa(50);}
  await evaluar('document.fonts.ready.then(()=>true)');
  await prueba({enviar,evaluar,pausa});
  await enviar('Browser.close').catch(()=>{});
 } finally {
  for(const p of pendientes.values()){clearTimeout(p.timer);p.reject(new Error('Se cerró el navegador de prueba'));}pendientes.clear();ws?.close();
  if(hijo.exitCode==null){if(process.platform==='win32')spawnSync('taskkill.exe',['/PID',String(hijo.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});else hijo.kill();}
  await Promise.race([salida,pausa(3000)]);servidor.closeAllConnections();await new Promise(r=>servidor.close(r));
  if(process.platform==='win32'){
   const script="$nqaPerfil='"+dir.replace(/'/g,"''")+"';Get-CimInstance Win32_Process -Filter \"Name='chrome.exe' OR Name='msedge.exe' OR Name='crashpad_handler.exe'\" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($nqaPerfil) } | ForEach-Object { Stop-Process -Id $_.ProcessId -ErrorAction SilentlyContinue }";
   spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,stdio:'ignore',timeout:8000});
  }
  if(path.dirname(path.resolve(dir))!==path.resolve(os.tmpdir())||!path.basename(dir).startsWith('nqa-browser-'))throw new Error('Ruta de limpieza fuera del perfil temporal propio');
  fs.rmSync(dir,{recursive:true,force:true,maxRetries:30,retryDelay:200});
 }
}
