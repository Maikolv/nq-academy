import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';
import {borrarPerfilTemporal} from './fixtures/navegador.mjs';
test('Limpieza Chrome: rechaza rutas ajenas y enlaces sin borrar su destino',async t=>{
 const ajeno=fs.mkdtempSync(path.join(os.tmpdir(),'nqa-control-'));t.after(()=>fs.rmSync(ajeno,{recursive:true,force:true}));fs.writeFileSync(path.join(ajeno,'conservar'),'fixture');
 await assert.rejects(borrarPerfilTemporal(ajeno),/fuera del perfil/);assert.equal(fs.readFileSync(path.join(ajeno,'conservar'),'utf8'),'fixture');
});
test('Limpieza Chrome: EPERM transitorio permite avanzar al event loop antes de reintentar',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nqa-browser-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));let liberado=false,intentos=0;setTimeout(()=>{liberado=true;},20);
 await borrarPerfilTemporal(dir,{borrar:async f=>{intentos++;if(!liberado)throw Object.assign(Error('Bloqueo sintético'),{code:'EPERM'});await fs.promises.rm(f,{recursive:true,force:true});}});assert.ok(intentos>=2);assert.equal(fs.existsSync(dir),false);
});
test('Limpieza Chrome Windows: reintenta un archivo realmente bloqueado hasta cerrar su handle', {skip:process.platform!=='win32',timeout:45000},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nqa-browser-')),control=fs.mkdtempSync(path.join(os.tmpdir(),'nqa-control-')),archivo=path.join(dir,'bloqueado'),listo=path.join(control,'listo'),fin=path.join(control,'fin');
 t.after(()=>{fs.rmSync(dir,{recursive:true,force:true});fs.rmSync(control,{recursive:true,force:true});});fs.writeFileSync(archivo,'fixture sintético');
 const q=s=>"'"+s.replace(/'/g,"''")+"'",script=`$ErrorActionPreference='Stop';$f=[IO.File]::Open(${q(archivo)},[IO.FileMode]::Open,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None);try{[IO.File]::WriteAllText(${q(listo)},'ok');Write-Output 'NQA_LISTO';while(-not [IO.File]::Exists(${q(fin)})){Start-Sleep -Milliseconds 20}}finally{$f.Dispose()}`;
 const hijo=spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,stdio:['ignore','pipe','pipe']}),salida=new Promise(r=>hijo.once('close',r));let reintentos=0,stderr='',stdout='';
 hijo.stderr.on('data',b=>{stderr+=b;});
 const preparado=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('El auxiliar no confirmó su bloqueo en 20 s: '+stderr)),20000);const terminar=f=>v=>{clearTimeout(timer);f(v);};hijo.stdout.on('data',b=>{stdout+=b;if(stdout.includes('NQA_LISTO'))terminar(resolve)();});hijo.once('error',terminar(reject));hijo.once('close',codigo=>terminar(reject)(Error('El auxiliar terminó antes de confirmar el bloqueo ('+codigo+'): '+stderr)));});
 try{await preparado;assert.ok(fs.existsSync(listo));assert.throws(()=>fs.readFileSync(archivo),'el handle exclusivo debe impedir una lectura real');await borrarPerfilTemporal(dir,{alReintentar:async()=>{reintentos++;fs.writeFileSync(fin,'fin');await salida;}});assert.ok(reintentos>0);assert.equal(fs.existsSync(dir),false);}
 finally{if(!fs.existsSync(fin))fs.writeFileSync(fin,'fin');await Promise.race([salida,new Promise(r=>setTimeout(r,2000))]);if(hijo.exitCode==null)hijo.kill();await salida;}
});
