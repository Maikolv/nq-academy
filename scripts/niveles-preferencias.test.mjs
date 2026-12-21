import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {conNavegador,navegador} from './fixtures/navegador.mjs';
test('Preferencias: solo dos booleanos locales, sin perfiles ni datos de mercado',()=>{
 const mod={exports:{}},src=fs.readFileSync(new URL('../extension/preferencias-niveles.js',import.meta.url),'utf8');vm.runInNewContext(src,{module:mod});const nodos={},guardados=[];for(const id of ['niveles-activos','niveles-londres','niveles-preferencias-estado'])nodos[id]={checked:false,textContent:'',addEventListener(t,f){this.cambiar=f;}};
 mod.exports.montarPreferencias({getElementById:k=>nodos[k]},{get:(d,f)=>f(d),set:(v,f)=>{guardados.push(v);f();}});assert.equal(nodos['niveles-activos'].checked,true);assert.equal(nodos['niveles-londres'].checked,false);nodos['niveles-londres'].checked=true;nodos['niveles-londres'].cambiar();assert.equal(JSON.stringify(guardados),JSON.stringify([{nqaNivelesLondres:true}]));assert.match(nodos['niveles-preferencias-estado'].textContent,/guardada/);assert.doesNotMatch(src,/fetch\(|syncCall|sendMessage|createShape|Audio|\.click\(/);
});
test('Chrome: controles persistentes, IBM y negro, sin desbordes360–1920',{skip:!navegador||typeof WebSocket==='undefined',timeout:60000},async()=>{
 await conNavegador(async({evaluar,enviar,pausa,errores})=>{
  assert.equal(await evaluar("document.getElementById('niveles-activos').checked"),true);assert.equal(await evaluar("document.getElementById('niveles-londres').checked"),false);
  await evaluar("document.getElementById('niveles-preferencias').open=true;document.getElementById('niveles-londres').click();document.getElementById('niveles-activos').click()");const p=await evaluar("JSON.parse(localStorage.getItem('nqa-niveles-preferencias'))");assert.deepEqual(p,{nqaNivelesActivos:false,nqaNivelesLondres:true});
  for(const width of [360,768,1920]){await enviar('Emulation.setDeviceMetricsOverride',{width,height:1100,deviceScaleFactor:1,mobile:false});await pausa(20);assert.ok(await evaluar('document.documentElement.scrollWidth<=innerWidth+1'));}
  assert.equal(await evaluar('getComputedStyle(document.body).backgroundColor'),'rgb(0, 0, 0)');assert.ok(await evaluar('getComputedStyle(document.body).fontFamily.includes("IBM Plex Mono")'));assert.deepEqual(errores,[]);
 },{superficies:true,ruta:'/extension/panel.html',plazo_ms:60000});
});
