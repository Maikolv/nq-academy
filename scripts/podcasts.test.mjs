import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
import {staticFile} from '../bridge/puente.mjs';
import {navegador,conNavegador} from './fixtures/navegador.mjs';
test('Podcasts locales: MIME de audio permitido y rutas ajenas rechazadas',()=>{assert.equal(staticFile('/audio/piso-0.m4a').type,'audio/mp4');for(const p of ['/audio/../datos-locales/claves.m4a','/audio/clave.key','/audio/sub/archivo.m4a','/audio/%2e%2e/archivo.m4a'])assert.equal(staticFile(p),null,p);});
test('Podcasts: inventario de audio y ocho reproductores coinciden en ambos sentidos',()=>{
 const raiz=fileURLToPath(new URL('../',import.meta.url)),src=fs.readFileSync(path.join(raiz,'src/engine.js'),'utf8');
 assert.ok(src.includes('última sesión guardada. El entorno operativo'),'punto tras guardada');
 const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),ctx={esc,store:{get:()=>''},regCuadernoHtml:()=>'',vozSaltos:off=>'<i data-saltos="'+!off+'"></i>'};
 const {PODCASTS,nblmHtml}=vm.runInNewContext(src.slice(src.indexOf('const NBLM_SRC'),src.indexOf('function biblioteca()'))+';({PODCASTS,nblmHtml})',ctx);
 const recorrer=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(f=>f.isDirectory()?recorrer(path.join(dir,f.name)): [path.relative(path.join(raiz,'audio'),path.join(dir,f.name)).replaceAll(path.sep,'/')]);
 const disco=recorrer(path.join(raiz,'audio')).sort(),lista=Array.from(PODCASTS,p=>p[0]).sort();assert.equal(new Set(lista).size,8);assert.deepEqual(lista,disco,'archivo sin reproductor o reproductor sin archivo');
 const html=nblmHtml([]);assert.equal((html.match(/<audio controls preload="none"/g)||[]).length,8);assert.equal((html.match(/<audio\b[^>]*\bsrc="audio\//g)||[]).length,8);assert.equal((html.match(/<\/audio><div[^>]*><i data-saltos="true">/g)||[]).length,8,'cada podcast lleva sus botones de retroceder y avanzar');assert.doesNotMatch(html,/<source\b|Podcasts aún no cargados/);
 for(const p of PODCASTS){assert.match(p[0],/^[a-z0-9-]+\.m4a$/);assert.ok(html.includes('src="audio/'+p[0]+'"'));assert.ok(html.includes(esc(p[1])));const stat=fs.statSync(path.join(raiz,'audio',p[0]));assert.ok(stat.size>0);assert.ok(stat.size<=25*1000000,'avisar antes de publicar archivos mayores de 25 MB');}
});
test('Podcasts Chrome: primer Play con SW activo, render y salir/volver sin cortar audio', {skip:!navegador||typeof WebSocket==='undefined',timeout:60000},async contexto=>{
 let retener=false;const pendientes=[];
 const interceptar=(req,res)=>{
  const m=/\/data\/(market|feed|academy)\.json$/.exec(new URL(req.url,'http://localhost').pathname);if(!m)return false;
  const servir=()=>{res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(m[1]==='market'?{last:0}:m[1]==='feed'?{videos:[]}:[]));};
  if(retener)pendientes.push(servir);else servir();return true;
 };
 await conNavegador(async({enviar,evaluar,pausa,base,errores})=>{
  await evaluar('navigator.serviceWorker.ready.then(()=>true)');
  for(let i=0;i<80&&!await evaluar('!!navigator.serviceWorker.controller');i++)await pausa(50);
  assert.equal(await evaluar('!!navigator.serviceWorker.controller'),true,'SW real debe controlar la página');
  retener=true;await enviar('Page.navigate',{url:base+'/index.html?podcast-inicial=1#biblioteca'});
  for(let i=0;i<120;i++){if(await evaluar("document.querySelectorAll('#nblm-podcasts audio').length===8"))break;await pausa(40);}
  assert.equal(await evaluar('!!navigator.serviceWorker.controller'),true);
  const p=await evaluar(`(()=>{const a=document.querySelector('#nblm-podcasts audio');window.__podcastInicial=a;window.__pausasPodcast=0;a.addEventListener('pause',()=>window.__pausasPodcast++);a.scrollIntoView({block:'center'});const r=a.getBoundingClientRect();return {src:a.getAttribute('src'),networkState:a.networkState,readyState:a.readyState,x:r.left+20,y:r.top+r.height/2};})()`);
  assert.match(p.src||'',/audio\/piso-0\.m4a$/,'src debe estar directamente en el primer audio');assert.notEqual(p.networkState,3);
  for(let i=0;i<80&&pendientes.length<2;i++)await pausa(25);
  assert.ok(pendientes.length>=2,'market/feed siguen retenidos antes del primer Play');
  await enviar('Input.dispatchMouseEvent',{type:'mousePressed',x:p.x,y:p.y,button:'left',clickCount:1});await enviar('Input.dispatchMouseEvent',{type:'mouseReleased',x:p.x,y:p.y,button:'left',clickCount:1});
  for(let i=0;i<120;i++){if(await evaluar('window.__podcastInicial.currentTime>0.2&&!window.__podcastInicial.paused'))break;await pausa(40);}
  assert.equal(await evaluar('window.__podcastInicial.currentTime>0.2&&!window.__podcastInicial.paused'),true,'clic nativo debe reproducir antes de liberar datos');
  const antes=await evaluar('window.__podcastInicial.currentTime');await evaluar('render();biblioteca();');await pausa(300);
  assert.equal(await evaluar("document.querySelector('#nblm-podcasts audio')===window.__podcastInicial&&window.__podcastInicial.isConnected&&!window.__podcastInicial.paused"),true,'redibujar no desconecta ni reemplaza audio');
  retener=false;for(const liberar of pendientes.splice(0))liberar();await pausa(500);
  assert.equal(await evaluar("document.querySelector('#nblm-podcasts audio')===window.__podcastInicial&&!window.__podcastInicial.paused&&window.__podcastInicial.currentTime>"+antes),true,'redibujado por market/feed conserva reproducción');
  for(const vista of ['inicio','glosario','diario']){
   const t=await evaluar('window.__podcastInicial.currentTime');
   await evaluar(`document.querySelector('#nav [data-go="${vista}"]').click()`);await pausa(300);
   assert.equal(await evaluar(`location.hash==='#${vista}'&&window.__podcastInicial.isConnected&&!window.__podcastInicial.paused&&window.__podcastInicial.currentTime>${t}`),true,`audio sigue al salir a ${vista}`);
   assert.equal(await evaluar("document.getElementById('app').contains(window.__podcastInicial)"),false,'audio no invade la vista elegida');
   await evaluar("document.querySelector('#nav [data-go=biblioteca]').click()");await pausa(300);
   assert.equal(await evaluar("location.hash==='#biblioteca'&&document.querySelector('#nblm-podcasts audio')===window.__podcastInicial&&document.getElementById('app').contains(window.__podcastInicial)&&!window.__podcastInicial.paused"),true,'volver conserva el mismo reproductor y su reproducción');
   assert.equal(await evaluar("document.querySelectorAll('#nblm-podcasts audio').length"),8,'sin reproductores duplicados');
  }
  assert.equal(await evaluar('window.__pausasPodcast'),0);assert.deepEqual(errores,[]);await evaluar('window.__podcastInicial.pause()');
 },{superficies:true,serviceWorker:true,interceptar,signal:contexto.signal,ruta:'/index.html#hoy'});
});

test('Chrome: cancelar un cuerpo colgado cierra y limpia su perfil temporal', {skip:!navegador||typeof WebSocket==='undefined',timeout:45000},async()=>{
 const control=new AbortController();let perfil;
 await assert.rejects(conNavegador(async({perfilTemporal})=>{perfil=perfilTemporal;control.abort(Error('cancelación sintética del navegador'));await new Promise(()=>{});},{superficies:true,signal:control.signal,ruta:'/index.html#hoy'}),/cancelación sintética/);
 assert.ok(perfil);assert.equal(fs.existsSync(perfil),false);
});
