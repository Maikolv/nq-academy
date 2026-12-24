import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {crearCalculoNiveles} from '../bridge/niveles-sesion.mjs';import {conNavegador,navegador} from './fixtures/navegador.mjs';
const rd=f=>fs.readFileSync(new URL('../extension/'+f,import.meta.url),'utf8'),mod={exports:{}};vm.runInNewContext(rd('niveles-main.js'),{module:mod});const {crearDibujante,resolverContrato}=mod.exports;
const t=s=>Date.parse(s),raices=['NQ','MNQ','ES','MES'];
function datos(ahora){const c=crearCalculoNiveles(ahora);for(const [i,s]of raices.entries())for(const [h,p]of [['2026-12-21T14:30Z',100],['2026-12-21T20:59Z',104],['2026-12-21T23:30Z',107],['2026-12-22T07:59Z',99],['2026-12-22T09:00Z',108],['2026-12-22T14:14Z',98]])c.evento({type:'trade',symbol:s,contract:s+'H7',recv:t(h),time:t(h),price:p+i*100,size:1});return {...c.resultado(),activos:Object.fromEntries(raices.map(s=>[s,s+'H7']))};}
function grafico(inicial='MNQH7'){
 let visible=inicial,id=0;const formas=new Map([['usuario',{text:'Mi nivel',price:1}],['minuscula',{text:'nqa privado',price:2}],['manualAsia',{text:'NQA Asia · Pivote',price:3}],['manualNY',{text:'NQA NY · VWAP',price:4}],['vieja',{text:'NQA auto · Asia · antiguo',price:3}],['ilegible',{text:null,price:4}]]),borradas=[],creadas=[];
 const metodos={symbol:()=>visible,getAllShapes:()=>[...formas.keys()].map(id=>({id,name:'HorizontalLine'})),getShapeById:id=>({getProperties:()=>{if(id==='ilegible')throw Error('Forma ajena ilegible');return {text:formas.get(id)?.text};}}),removeEntity:id=>{borradas.push(formas.get(id)?.text);formas.delete(id);},createShape:async(p,o)=>{assert.equal(o.shape,'horizontal_line');assert.equal(o.disableSave,true);assert.equal(o.overrides.horzLabelsAlign,'right');const k='nqa-'+(++id);formas.set(k,{text:o.text,price:p.price});creadas.push({id:k,p,o});return k;}};
 const chart=new Proxy(metodos,{get:(o,k)=>{if(k in o)return o[k];throw Error('Método de gráfico no autorizado: '+String(k));}}),api=new Proxy({activeChart:()=>chart},{get:(o,k)=>{if(k in o)return o[k];throw Error('API no autorizada: '+String(k));}});
 return {api,formas,borradas,creadas,cambiar:s=>{visible=s;}};
}
test('Dibujos:17:00 Asia,02:00 sustitución,08:15 Londres conserva IDs NY y dibujos ajenos',async()=>{
 let ahora=t('2026-12-21T23:00Z');const g=grafico(),d=crearDibujante(()=>g.api,()=>ahora);let r=await d.actualizar(datos(ahora));assert.equal(r.estado,'ACTUALIZADO');assert.equal(r.dibujos,10);assert.ok(g.borradas.includes('NQA auto · Asia · antiguo'));assert.ok([...g.formas.values()].filter(f=>f.text?.startsWith('NQA auto · ')).every(f=>f.text.startsWith('NQA auto · Asia ·')&&f.text.includes('parcial')));
 ahora=t('2026-12-22T08:00Z');r=await d.actualizar(datos(ahora));assert.equal(r.dibujos,10);assert.ok([...g.formas.values()].filter(f=>f.text?.startsWith('NQA auto · ')).every(f=>f.text.startsWith('NQA auto · NY ·')));const idsNY=[...g.formas.keys()].filter(k=>g.formas.get(k).text?.startsWith('NQA auto · NY ·'));
 ahora=t('2026-12-22T14:15Z');r=await d.actualizar(datos(ahora),{londres:true});assert.equal(r.dibujos,12);assert.ok(idsNY.every(k=>g.formas.has(k)),'añadir Londres no borra NY');assert.equal([...g.formas.values()].filter(f=>f.text?.startsWith('NQA auto · Londres ·')).length,2);
 await d.actualizar(datos(ahora),{londres:false});assert.ok(idsNY.every(k=>g.formas.has(k)));assert.equal([...g.formas.values()].filter(f=>f.text?.startsWith('NQA auto · Londres ·')).length,0);for(const k of ['usuario','minuscula','ilegible','manualAsia','manualNY'])assert.ok(g.formas.has(k));
 const n=g.creadas.length;await d.actualizar(datos(ahora));assert.equal(g.creadas.length,n,'sin recreación periódica de líneas iguales');
});
test('Dibujos: cuatro símbolos/alias, ningún cambio forzado, rollover sin mezclar, pausa y caducidad',async()=>{
 let ahora=t('2026-12-22T08:00Z');const g=grafico(),d=crearDibujante(()=>g.api,()=>ahora),p=datos(ahora);
 for(const s of raices){g.cambiar('RITHMIC:'+s);const r=await d.actualizar(p);assert.equal(r.vencimiento,s+'H7');assert.ok(g.creadas.slice(-10).every(f=>f.o.text.includes('['+s+'H7]')));}
 const creadas=g.creadas.length;g.cambiar('NQM7');assert.equal((await d.actualizar(p)).estado,'SIN_DATOS_SESION');assert.equal(g.creadas.length,creadas,'no dibuja H7 como M7');assert.equal(resolverContrato('NQ1!',p.activos),null);assert.equal(resolverContrato('CLH7',p.activos),null);assert.equal(resolverContrato('NQ',{NQ:'MNQH7'}),null);
 g.cambiar('NQH7');await d.actualizar(p);ahora+=46000;await d.revisar();assert.equal([...g.formas.values()].filter(f=>f.text?.startsWith('NQA auto · ')).length,0);assert.equal((await d.actualizar({estado:'PAUSADO',contratos:{}})).estado,'PAUSADO');for(const k of ['usuario','manualAsia','manualNY'])assert.ok(g.formas.has(k));
});
test('Dibujos: 404 al cargar no borra nada; errores no renuevan45s y manuales sobreviven siempre',async()=>{
 let ahora=t('2026-12-22T08:00Z');const g=grafico(),d=crearDibujante(()=>g.api,()=>ahora),inicial=[...g.formas.keys()];
 await d.revisar();await d.actualizar({estado:'PUENTE_ANTERIOR',contratos:{}});assert.deepEqual([...g.formas.keys()],inicial);assert.equal(g.borradas.length,0);
 await d.actualizar(datos(ahora));const ids=[...g.formas.keys()],borradas=g.borradas.length;
 for(const [i,e]of ['PUENTE_ANTERIOR','SIN_PUENTE','ERROR','CALCULANDO'].entries()){ahora+=10000;assert.equal((await d.actualizar({estado:e,contratos:{}})).estado,e);assert.deepEqual([...g.formas.keys()],ids);assert.equal(g.borradas.length,borradas);}
 ahora+=5000;await d.revisar();assert.deepEqual([...g.formas.keys()],ids,'se conservan hasta45s inclusive');ahora++;await d.actualizar({estado:'ERROR',contratos:{}});assert.equal([...g.formas.values()].filter(v=>v.text?.startsWith('NQA auto · ')).length,0);
 await d.actualizar(datos(ahora));const nuevas=[...g.formas.keys()];ahora+=30000;await d.actualizar({estado:'ERROR'});await d.actualizar(datos(ahora));ahora+=30000;await d.actualizar({estado:'ERROR'});assert.deepEqual([...g.formas.keys()],nuevas,'recuperación válida renueva sin recrear');
 await d.actualizar({estado:'PAUSADO'});for(const k of ['usuario','minuscula','manualAsia','manualNY','ilegible'])assert.ok(g.formas.has(k));assert.ok(g.borradas.every(s=>s.startsWith('NQA auto · ')));
});
test('Dibujos: estilo por nivel para fondo claro, Pivote y VWAP distintos en ambas sesiones',async()=>{
 const casos={Pivote:['#d500f9',3,0],VWAP:['#0033cc',3,1],PDH:['#ff9e1b',2,0],PDL:['#ff9e1b',2,0],PDC:['#ff9e1b',2,0],POC:['#8e24aa',1,1],R1:['#616161',1,2],S1:['#616161',1,2],'Asia High':['#26a69a',2,0],'Asia Low':['#ef5350',2,0],'Sesión completa High':['#455a64',1,0],'Sesión completa Low':['#455a64',1,0]};
 for(const h of ['2026-12-21T23:00Z','2026-12-22T14:15Z']){const ahora=t(h),g=grafico(),d=crearDibujante(()=>g.api,()=>ahora),p=datos(ahora);await d.actualizar(p,{londres:true});for(const n of p.contratos.MNQH7.niveles){const x=g.creadas.find(v=>v.o.text.startsWith('NQA auto · '+n.sesion+' · '+n.nombre+' [')),[color,width,style]=n.sesion==='Londres'?['#5e35b1',1,0]:casos[n.nombre];assert.ok(x,n.nombre);assert.deepEqual([x.o.overrides.linecolor,x.o.overrides.linewidth,x.o.overrides.linestyle],[color,width,style]);assert.equal(x.o.overrides.textcolor,color);assert.equal(x.o.overrides.fontsize,11);assert.equal(x.o.disableSave,true);assert.ok(x.o.text.endsWith(' · parcial'));}}
});
test('Dibujos: cambio de símbolo durante createShape retira solo NQA y vuelve a calcular',async()=>{
 const ahora=t('2026-12-22T08:00Z'),g=grafico('NQH7');let primero=true;const api={activeChart:()=>({})};
 // El contrato puede cambiar durante la promesa de TradingView.
 const chart=g.api.activeChart(),real=chart.createShape;chart.createShape=async(...a)=>{const id=await real(...a);if(primero){primero=false;g.cambiar('MESH7');}return id;};
 const d=crearDibujante(()=>g.api,()=>ahora);assert.equal((await d.actualizar(datos(ahora))).estado,'SIMBOLO_CAMBIADO');assert.ok(g.formas.has('usuario'));assert.equal((await d.revisar()).vencimiento,'MESH7');
});
test('Service worker: GET fijo, emisor restringido, MAIN, sin fetch en contenido ni envío de perfiles',async()=>{
 let receptor,instalado;const llamadas=[],peticiones=[],aplicados=[];const ctx={URL,AbortSignal,fetch:async(u,o)=>{peticiones.push({u,o});return new Response(JSON.stringify(datos(t('2026-12-22T08:00Z'))));},__nqaNiveles:{aplicar:async(d,o)=>{aplicados.push({d,o});return {estado:'ACTUALIZADO'};}},chrome:{sidePanel:{setPanelBehavior:async()=>{}},storage:{local:{get:async()=>({nqaNivelesActivos:true,nqaNivelesLondres:true})}},runtime:{onMessage:{addListener:f=>{receptor=f;}},onInstalled:{addListener:f=>{instalado=f;}}},tabs:{query:async()=>[{id:1,url:'https://app.tradesea.ai/trade'},{id:2,url:'https://app.tradesea.ai/login'},{id:3,url:'https://otra.invalid/trade'}]},scripting:{executeScript:async o=>{llamadas.push(o);return [{result:o.func?await o.func(...o.args):undefined}];}}}};
 vm.runInNewContext(rd('background.js'),ctx);for(const sender of [{url:'https://otra.invalid/trade',tab:{id:1},frameId:0},{url:'https://app.tradesea.ai/trade',tab:{id:1},frameId:1}])assert.equal(receptor({tipo:'NQA_NIVELES_SESION'},sender,()=>{}),false);assert.equal(peticiones.length,0);
 const r=await new Promise(resolve=>assert.equal(receptor({tipo:'NQA_NIVELES_SESION'},{url:'https://app.tradesea.ai/trade',tab:{id:1},frameId:0},resolve),true));assert.equal(r.estado,'ACTUALIZADO');assert.equal(peticiones.length,1);assert.equal(peticiones[0].u,'http://127.0.0.1:8765/niveles-sesion');assert.equal(peticiones[0].o.method,undefined);assert.ok(llamadas.every(o=>o.world==='MAIN'&&o.target.tabId===1));assert.equal(aplicados[0].o.londres,true);
 instalado();await new Promise(r=>setTimeout(r,0));assert.equal(llamadas.filter(o=>o.world==='ISOLATED').length,1);assert.doesNotMatch(rd('niveles-content.js')+rd('niveles-main.js'),/fetch\(|XMLHttpRequest|\.saveChartToServer\s*\(|\.(?:placeOrder|modifyOrder|cancelOrder|setSymbol|createStudy)\s*\(/i);
});
test('Contenido: solo TradeSea/trade, únicamente mensajes, sin clics ni sonidos',async()=>{
 let mensajes=0;const ctx={location:{origin:'https://app.tradesea.ai',pathname:'/trade'},setInterval:()=>1,clearInterval:()=>{},chrome:{runtime:{sendMessage:async m=>{assert.equal(m.tipo,'NQA_NIVELES_SESION');mensajes++;}}}};ctx.window=ctx;ctx.top=ctx;vm.runInNewContext(rd('niveles-content.js'),ctx);await Promise.resolve();assert.equal(mensajes,1);assert.doesNotMatch(rd('niveles-content.js'),/\.click\(|addEventListener|Audio|alert\(/);const otro={...ctx,location:{origin:'https://otra.invalid',pathname:'/trade'}};otro.window=otro;otro.top=otro;vm.runInNewContext(rd('niveles-content.js'),otro);assert.equal(mensajes,1);
});
test('Chrome aislado: manuales NQA sobreviven404/errores/caducidad; colores Pivote/VWAP, cuatro contratos',{skip:!navegador||typeof WebSocket==='undefined',timeout:60000},async()=>{
 await conNavegador(async({evaluar,errores})=>{const p=datos(t('2026-12-22T08:00Z'));const r=await evaluar(`(async()=>{
  const src=await(await fetch('/extension/niveles-main.js')).text(),m={exports:{}};new Function('module',src)(m);const resultados=[];
  for(const s of ['NQ','MNQ','ES','MES']){
   const formas=new Map([['usuario',{text:'Mi nivel'}],['manualAsia',{text:'NQA Asia · Pivote'}],['manualNY',{text:'NQA NY · VWAP'}]]),borradas=[];let n=0,ahora=${t('2026-12-22T08:00Z')};
   const chart=new Proxy({symbol:()=>s+'H7',getAllShapes:()=>[...formas.keys()].map(id=>({id})),getShapeById:id=>({getProperties:()=>formas.get(id)}),removeEntity:id=>{borradas.push(id);formas.delete(id);},createShape:async(p,o)=>{formas.set('nqa-'+(++n),{text:o.text,opciones:o});return 'nqa-'+n;}},{get:(o,k)=>{if(k in o)return o[k];throw Error('API prohibida '+String(k));}}),d=m.exports.crearDibujante(()=>({activeChart:()=>chart}),()=>ahora);
   await d.revisar();await d.actualizar({estado:'PUENTE_ANTERIOR'});const sinBorrado404=borradas.length===0&&formas.size===3;
   const estado=await d.actualizar(${JSON.stringify(p)}),automaticas=[...formas.values()].filter(v=>v.text.startsWith('NQA auto · ')),ids=[...formas.keys()],estilos={};
   for(const nivel of ['Pivote','VWAP']){const f=automaticas.find(v=>v.text.includes(' · '+nivel+' ['));estilos[nivel]=f?.opciones;}
   let conservadosErrores=true;for(const e of ['PUENTE_ANTERIOR','SIN_PUENTE','ERROR','CALCULANDO']){ahora+=10000;await d.actualizar({estado:e});conservadosErrores&&=JSON.stringify([...formas.keys()])===JSON.stringify(ids);}
   ahora+=5001;await d.actualizar({estado:'ERROR'});const caducadas=[...formas.values()].every(v=>!v.text.startsWith('NQA auto · '));await d.actualizar({estado:'PAUSADO'});
   resultados.push({s,estado,sinBorrado404,conservadosErrores,caducadas,manuales:['usuario','manualAsia','manualNY'].every(k=>formas.has(k)),estilos,etiquetas:automaticas.map(v=>v.text)});
  }return resultados;
 })()`);for(const v of r){assert.equal(v.estado.estado,'ACTUALIZADO');assert.equal(v.estado.dibujos,10);for(const k of ['sinBorrado404','conservadosErrores','caducadas','manuales'])assert.equal(v[k],true,v.s+':'+k);assert.ok(v.etiquetas.every(t=>t.includes('parcial')));for(const [nivel,color,tipo]of [['Pivote','#d500f9',0],['VWAP','#0033cc',1]]){const o=v.estilos[nivel];assert.equal(o.disableSave,true);assert.equal(o.overrides.linecolor,color);assert.equal(o.overrides.textcolor,color);assert.equal(o.overrides.linewidth,3);assert.equal(o.overrides.linestyle,tipo);assert.equal(o.overrides.fontsize,11);}}assert.deepEqual(errores,[]);},{superficies:true,plazo_ms:60000});
});

const {nivelesDeVelas,ventanas,caducada,CIERRES}=mod.exports,plano=x=>JSON.parse(JSON.stringify(x));
function velas(desde,hasta,precio,saltar=()=>false){const r=[];for(let k=t(desde);k<t(hasta);k+=60000)if(!saltar(k)){const p=precio(k);r.push({time:k,open:p,high:p+1,low:p-1,close:p,volume:10});}return r;}
test('Velas: el calendario copiado coincide con el del puente y las ventanas también',async()=>{
 const {EXCEPCIONES_SESION}=await import('../bridge/calendario.mjs'),{contextoNiveles}=await import('../bridge/niveles-sesion.mjs');
 const esperado={};for(const [d,e]of Object.entries(EXCEPCIONES_SESION)){if(e.sin_sesion)esperado[d]=0;else if(e.cierre_ny_minutos)esperado[d]=e.cierre_ny_minutos;}assert.deepEqual(plano(CIERRES),esperado);
 for(let d=t('2026-12-21T00:07Z');d<t('2027-12-30T00:00Z');d+=7*3600000+86400000){const a=ventanas(d),b=contextoNiveles(d);assert.equal(Boolean(a),b.valido,new Date(d).toISOString());if(!a)continue;assert.equal(a.previo,b.previo);assert.equal(a.fase,b.fase);assert.deepEqual(plano(a.v),plano(b.ventanas),new Date(d).toISOString());}
});
test('Velas: niveles por sesión, extremos exactos, hueco parcial y día sin sesión',()=>{
 const hora=t('2026-12-22T14:15Z'),precio=k=>k===t('2026-12-21T16:00Z')?200:k===t('2026-12-21T17:00Z')?50:k===t('2026-12-21T20:59Z')?110:k===t('2026-12-22T03:00Z')?300:k===t('2026-12-22T07:59Z')?20:k===t('2026-12-22T10:00Z')?400:100;
 const n=nivelesDeVelas(velas('2026-12-20T23:00Z','2026-12-22T14:15Z',precio),hora),v=k=>n.find(x=>x.sesion+' '+x.nombre===k);
 assert.equal(v('NY PDH').precio,201);assert.equal(v('NY PDL').precio,49);assert.equal(v('NY PDC').precio,110);assert.equal(v('NY Asia High').precio,301);assert.equal(v('NY Asia Low').precio,19);assert.equal(v('Londres High').precio,401);assert.equal(v('NY Pivote').precio,120);assert.equal(n.length,12);assert.ok(n.every(x=>!x.parcial));
 const roto=nivelesDeVelas(velas('2026-12-20T23:00Z','2026-12-22T14:15Z',precio,k=>k>=t('2026-12-22T01:00Z')&&k<t('2026-12-22T01:30Z')),hora);assert.ok(roto.filter(x=>x.fuente==='Asia').every(x=>x.parcial));assert.ok(roto.filter(x=>x.fuente==='NY').every(x=>!x.parcial));
 assert.equal(nivelesDeVelas([],t('2026-12-25T15:00Z')).length,0);
});
test('Velas: dibuja sin Quantower ni puente, cambia de sesión solo, respeta la pausa y vuelve al respaldo',async()=>{
 let ahora=t('2026-12-21T23:00Z'),falla=false,lecturas=0;const g=grafico('CME:MNQ'),leer=async()=>{lecturas++;if(falla)throw Error('x');return {codigo:'MNQH7',velas:velas('2026-12-17T23:00Z','2026-12-22T14:20Z',()=>100)};},d=crearDibujante(()=>g.api,()=>ahora,leer),espera=()=>new Promise(r=>setTimeout(r,5));
 const autos=()=>[...g.formas.values()].filter(f=>f.text?.startsWith('NQA auto · ')).map(f=>f.text);
 await d.actualizar({estado:'SIN_PUENTE',contratos:{}});await espera();let r=await d.revisar();assert.equal(r.origen,'velas_plataforma');assert.equal(r.dibujos,10);assert.equal(r.parciales,0);assert.ok(autos().every(x=>x.includes('Asia · ')&&x.includes('[MNQH7]')));
 for(let i=0;i<5;i++){ahora+=60000;await d.actualizar({estado:'SIN_PUENTE',contratos:{}});}assert.equal(autos().length,10,'no caduca sin puente');assert.equal(lecturas,1,'una sola lectura por sesión');
 ahora=t('2026-12-22T08:00Z');await d.revisar();await espera();await d.revisar();assert.equal(autos().length,10);assert.ok(autos().every(x=>x.includes('NQA auto · NY · ')));
 ahora=t('2026-12-22T14:15Z');await d.actualizar({estado:'SIN_PUENTE'},{londres:true});await espera();await d.revisar();assert.equal(autos().filter(x=>x.includes('Londres')).length,2);
 await d.actualizar({estado:'PAUSADO',contratos:{}});assert.equal(autos().length,0);const n=lecturas;await d.revisar();await espera();assert.equal(lecturas,n,'en pausa no lee');
 falla=true;ahora=t('2026-12-22T14:16Z');g.cambiar('CME:NQ');await d.actualizar(datos(ahora));await espera();r=await d.actualizar(datos(ahora));assert.equal(r.origen,'grabacion_local');assert.equal(r.vencimiento,'NQH7');
 for(const k of ['usuario','manualAsia','manualNY','ilegible'])assert.ok(g.formas.has(k));
});
test('Líneas del autor: caducan solas al cambiar de día y las de hoy se quedan',async()=>{
 assert.equal(caducada('NQA Autor · 22-dic · QQQ 672 techo','2026-12-23'),true);assert.equal(caducada('NQA Autor · 23-dic · QQQ 672 techo','2026-12-23'),false);assert.equal(caducada('NQA NY · Mín Asia (gráfico)','2026-12-23'),true);for(const x of ['Mi nivel','NQA NY · VWAP','NQA Autor · sin fecha','nqa autor · 22-dic · x'])assert.equal(caducada(x,'2026-12-23'),false);
 const ahora=t('2026-12-22T14:15Z'),g=grafico('CME:MNQ');g.formas.set('v',{text:'NQA Autor · 21-dic · a',price:1});g.formas.set('h',{text:'NQA Autor · 22-dic · b',price:1});const d=crearDibujante(()=>g.api,()=>ahora,async()=>({codigo:'MNQH7',velas:[]}));await d.actualizar({estado:'SIN_PUENTE'});assert.ok(!g.formas.has('v'));assert.ok(g.formas.has('h'));assert.ok(g.formas.has('usuario'));
});
