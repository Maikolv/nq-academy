// Lo que se puede comprobar de los indicadores de ATAS sin ATAS ni compilador.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const lee=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('ATAS: los indicadores no tocan cuentas ni órdenes y solo envían a este equipo',()=>{
 const c=(lee('bridge/atas/Indicadores.cs')+lee('bridge/atas/Niveles.cs')+lee('bridge/atas/Avisos.cs')+lee('bridge/atas/Panel.cs')+lee('bridge/atas/Orden.cs')+lee('bridge/atas/Widgets.cs')+lee('bridge/atas/Cinta.cs')+lee('bridge/atas/Opciones.cs')).replace(/\/\/.*$/gm,'');
 assert.doesNotMatch(c,/TradingManager|OpenOrder|CancelOrder|ModifyOrder|ClosePosition|Portfolio|ATAS\.Strategies|ChartStrategy|DataFeedsCore|https?:\/\//);
 assert.match(lee('bridge/quantower/Envio.cs'),/"http:\/\/127\.0\.0\.1:"/);
});
test('ATAS: el calendario de cierres es el mismo que usa la extensión',()=>{
 const js=/const CIERRES=\{([^}]*)\}/.exec(lee('extension/niveles-main.js'))[1],a=[...js.matchAll(/'([\d-]+)':(\d+)/g)].map(m=>m[1]+':'+m[2]);
 const cs=/Cierres = new Dictionary<string, int> \{(.*?)\};/s.exec(lee('bridge/atas/Niveles.cs'))[1],b=[...cs.matchAll(/"([\d-]+)", (\d+)/g)].map(m=>m[1]+':'+m[2]);
 assert.ok(a.length>5);assert.deepEqual(b,a);
});
test('ATAS: las alarmas suenan una vez, en horario y se rearman',{skip:process.platform!=='win32'&&'solo en Windows'},()=>{
 const f=['bridge/atas/Niveles.cs','bridge/atas/Avisos.cs','scripts/atas-avisos-prueba.cs'].map(x=>"'"+fileURLToPath(new URL('../'+x,import.meta.url)).replaceAll("'","''")+"'").join(',');
 assert.match(execFileSync('powershell',['-NoProfile','-Command',`Add-Type -Path ${f}; [P]::Main()`],{encoding:'utf8'}),/BIEN/);
});
test('ATAS: la orden preparada respeta riesgo, límite del día y máximo de contratos',{skip:process.platform!=='win32'&&'solo en Windows'},()=>{
 const f=['bridge/atas/Niveles.cs','bridge/atas/Orden.cs','scripts/atas-orden-prueba.cs'].map(x=>"'"+fileURLToPath(new URL('../'+x,import.meta.url)).replaceAll("'","''")+"'").join(',');
 assert.match(execFileSync('powershell',['-NoProfile','-Command',`Add-Type -Path ${f}; [Q]::Probar()`],{encoding:'utf8'}),/BIEN/);
});
test('ATAS: la cinta suma órdenes partidas y mide la velocidad',{skip:process.platform!=='win32'&&'solo en Windows'},()=>{
 const f=['bridge/atas/Cinta.cs','scripts/atas-cinta-prueba.cs'].map(x=>"'"+fileURLToPath(new URL('../'+x,import.meta.url)).replaceAll("'","''")+"'").join(',');
 assert.match(execFileSync('powershell',['-NoProfile','-Command',`Add-Type -Path ${f}; [S]::Probar()`],{encoding:'utf8'}),/BIEN/);
});
