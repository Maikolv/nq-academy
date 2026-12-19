import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {navegador,conNavegador} from './fixtures/navegador.mjs';
test('Vista: confluencia, riesgo, veto, perfil y JSON funcionan sin tocar el puente real', {skip:!navegador||typeof WebSocket==='undefined',timeout:45000},async()=>{
 await conNavegador(async({evaluar,pausa})=>{
  assert.equal(await evaluar('window.__requestsPuente'),0,'no consulta la máquina al abrir la página');
  assert.equal(await evaluar("document.querySelector('#clc-principal [data-c=estado]').textContent"),'SIN_DATOS_CONTRATO');
  assert.match(await evaluar("document.querySelector('#clc-principal [data-c=motivo]').textContent"),/sin datos de MNQ/);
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
test('Panel CLC: checklist, riesgo, BE, JSON y corte usan motor real con fixture sintético', {skip:!navegador||typeof WebSocket==='undefined',timeout:45000},async()=>{
 await conNavegador(async({evaluar,pausa})=>{
  await evaluar(`(async()=>{const {montarPanelCLC}=await import('../scripts/panel-clc.mjs');const t=Date.parse('2026-12-21T15:00Z');window.__clcTelemetria={feed:{MNQ:{ultimo_tick_ms:t,latencia_ms:3}}};const root=document.createElement('section');root.id='fixture-clc';document.body.append(root);window.__clcPanel=montarPanelCLC(root,{ahora:()=>t,getTelemetria:()=>window.__clcTelemetria,getStore:(k,d)=>k==='nq2.journal'?[]:k==='nq2.clc.MNQ'?{sonido:false}:d,setStore:()=>{}});for(const[k,v]of Object.entries({entrada:100,sl_base:90,tp1:120,tp2:130,buffer_ticks:0,front_run_ticks:0,riesgo_configurado:100,eod_buffer_usd:1000,comision_rt:1,slippage_ticks:2}))root.querySelector('[data-p="'+k+'"]').value=v;window.__clcPanel.cargarObservaciones({datos_sinteticos:true,simbolo:'MNQ',ahora_ms:t,precio:100,protecciones:{noticia_bloqueante:false},contexto:{disponible:true,tipo_dia:'BALANCE',apertura:100,val_previo:100,vah_previo:110,pdl:90,pdh:120},participacion:{disponible:true,calendario_disponible:true,actual:{franja_ny:'10:00',volumen:200,duracion_seg:60,hasta_ms:t},historico:[{dia:'2026-12-18',franja_ny:'10:00',duracion_seg:60,volumen:100,hasta_ms:t-86400000}]},mapa:{disponible:true,niveles:[{tipo:'VAL',precio:100,disponible:true}]},ajustes:{MNQ:{borde_max_ticks:4}},flujo:{disponible:true,tipo_flujo:'REAL_CINTA_L2',lado_agresor_disponible:true,accion_hora_ms:t-3000,absorcion:{disponible:true,bloque_precios:3,esfuerzo_sin_resultado:true},reaccion:{disponible:true,tipo:'retesteo_debil',lado:'largo',hora_ms:t-1000}},playbooks:{RECHAZO_BORDE:{disponible:true,hasta_ms:t,giro_flujo:true,referencia_previa:true,retesteo_debil:true}},secreto_sintetico:'excluir'});})()`);
  await pausa(30);assert.equal(await evaluar("document.querySelector('#fixture-clc [data-c=estado]').textContent"),'ZONA_CONDICIONAL_LARGA');assert.match(await evaluar("document.querySelector('#fixture-clc [data-c=cantidad]').textContent"),/^4 contratos/);assert.match(await evaluar("document.querySelector('#fixture-clc [data-c=escalera]').textContent"),/BE neto/);
  await evaluar("document.querySelector('#fixture-clc [data-c=copiar]').click()");assert.doesNotMatch(await evaluar('window.__copiado'),/secreto_sintetico/);
  await evaluar('window.__clcTelemetria.corte_activo=true;window.__clcPanel.pintar()');assert.equal(await evaluar("document.querySelector('#fixture-clc [data-c=estado]').textContent"),'BLOQUEADO_POR_FEED');assert.equal(await evaluar("document.querySelector('#fixture-clc [data-c=escalera]').childElementCount"),0);
  await evaluar('window.__clcPanel.destruir()');
 });
});
