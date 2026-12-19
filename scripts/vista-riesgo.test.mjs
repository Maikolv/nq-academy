import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {navegador,conNavegador} from './fixtures/navegador.mjs';
test('Vista: confluencia, riesgo, veto, perfil y JSON funcionan sin tocar el puente real', {skip:!navegador||typeof WebSocket==='undefined',timeout:45000},async()=>{
 await conNavegador(async({evaluar,pausa})=>{
  assert.equal(await evaluar('window.__requestsPuente'),0,'no consulta la máquina al abrir la página');
  await evaluar("document.getElementById('tab-evaluador').click();document.getElementById('ejemplo').click()");
  assert.equal(await evaluar("document.getElementById('estado-mtf').textContent"),'ESCENARIO_CONFLUENTE');
  assert.equal(await evaluar("document.getElementById('contratos').textContent"),'4');assert.equal(await evaluar("document.getElementById('disp-icebergs').disabled"),true);assert.equal(await evaluar("document.getElementById('disp-gamma').checked"),false);
  await evaluar(`(()=>{const componentes=Object.fromEntries([...document.querySelectorAll('[id^="disp-"]')].map(x=>[x.id.slice(5),{disponible:x.checked,estado_dir:1,calidad:.75}]));const datos={datos_sinteticos:true,componentes,sesgo:{disponible:true,m15:1,h1:1},protecciones:{noticia:true}};const d=new DataTransfer();d.items.add(new File([JSON.stringify(datos)],'test-sintetico.json',{type:'application/json'}));document.getElementById('snapshot').files=d.files;document.getElementById('snapshot').dispatchEvent(new Event('change'));})()`);await pausa(80);assert.equal(await evaluar("document.getElementById('estado-mtf').textContent"),'BLOQUEADO_POR_PROTECCION');await evaluar("document.getElementById('manual').click()");
  await evaluar("document.getElementById('sl_base').value='101';document.getElementById('sl_base').dispatchEvent(new Event('input'))");assert.equal(await evaluar("document.getElementById('contratos').textContent"),'0');assert.match(await evaluar("document.getElementById('error').textContent"),/Geometría/);
  await evaluar("document.getElementById('sl_base').value='90';document.getElementById('sl_base').dispatchEvent(new Event('input'));document.getElementById('feed-manual').value='CORTE';document.getElementById('feed-manual').dispatchEvent(new Event('input'))");assert.equal(await evaluar("document.getElementById('estado-mtf').textContent"),'BLOQUEADO_POR_FEED');assert.equal(await evaluar("document.getElementById('estado-plan').textContent"),'ESPERAR');assert.equal(await evaluar("document.getElementById('escalera').childElementCount"),0);
  await evaluar("document.getElementById('dll_limite').value='555';document.getElementById('guardar-perfil').click();document.getElementById('copiar').click()");await pausa(30);const json=JSON.parse(await evaluar('window.__copiado'));assert.equal(json.riesgo.contratos,0);assert.equal(json.meta.datos_sinteticos,true);assert.equal(json.velas,undefined);assert.equal(await evaluar("JSON.parse(localStorage.getItem('nqa.escenarios.perfiles.v1')).Tradeify25k.dll_limite"),'555');
  await evaluar("document.getElementById('conectar').click()");await pausa(150);assert.equal(await evaluar('window.__requestsPuente'),1);assert.equal(await evaluar("document.getElementById('estado-plan').textContent"),'ESPERAR');
 });
});
test('Vista: sin desbordes a 360, 768, 1440 y 1920 px, fuente IBM local y SVG legible', {skip:!navegador||typeof WebSocket==='undefined',timeout:45000},async()=>{
 await conNavegador(async({enviar,evaluar,pausa})=>{
  await evaluar("document.getElementById('tab-evaluador').click();document.getElementById('ejemplo').click();document.getElementById('tab-calculadora').click()");
  assert.equal(await evaluar("document.fonts.check('13px \"IBM Plex Mono\"')"),true);
  assert.equal(await evaluar('getComputedStyle(document.body).backgroundColor'),'rgb(0, 0, 0)');
  for(const width of[360,768,1440,1920]){
   await enviar('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});await pausa(60);
   const r=await evaluar('({scroll:document.documentElement.scrollWidth,ancho:innerWidth})');assert.ok(r.scroll<=r.ancho+1,JSON.stringify(r));
   await evaluar("document.getElementById('tab-evaluador').click()");const e=await evaluar('({scroll:document.documentElement.scrollWidth,ancho:innerWidth})');assert.ok(e.scroll<=e.ancho+1,'Evaluador: '+JSON.stringify(e));await evaluar("document.getElementById('tab-calculadora').click()");
   if(process.env.NQA_CAPTURAS&&[360,1440].includes(width)){const p=await enviar('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});fs.mkdirSync(process.env.NQA_CAPTURAS,{recursive:true});fs.writeFileSync(path.join(process.env.NQA_CAPTURAS,`riesgo-${width}.png`),Buffer.from(p.data,'base64'));}
  }
 });
});
test('Herramienta: enlace en Inicio y rutas locales explícitas, sin exponer scripts privados', async()=>{
 const {staticFile}=await import('../bridge/puente.mjs');
 for(const f of ['/herramientas/riesgo.html','/herramientas/riesgo.css','/herramientas/riesgo.js','/scripts/riesgo.mjs','/scripts/confluencia.mjs','/scripts/indicadores.mjs','/bridge/calendario.mjs','/assets/fonts/IBMPlexMono-Regular.woff2'])assert.ok(staticFile(f),f);
 for(const f of ['/scripts/update.mjs','/src/sync.js','/bridge/puente.mjs','/herramientas/../puente.log','/assets/fonts/../../.git/config'])assert.equal(staticFile(f),null,f);
 assert.match(fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),/href="herramientas\/riesgo.html"/);
});
