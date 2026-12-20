// Diagnóstico explícito, sin reiniciar tareas ni plataformas. Su única escritura es un temporal propio.
import fs from 'node:fs';import path from 'node:path';import {randomUUID} from 'node:crypto';import {execFile} from 'node:child_process';import {fileURLToPath} from 'node:url';import {sesionDia,fechaMexico} from './calendario.mjs';
export async function comprobarEscritura(dir){const f=path.join(dir,`.nqa-listo-${randomUUID()}.tmp`);try{await fs.promises.writeFile(f,'comprobacion',{flag:'wx'});return true;}catch{return false;}finally{await fs.promises.rm(f,{force:true}).catch(()=>{});}}
async function windows(){
 if(process.platform!=='win32')throw Error('Diagnóstico Windows no disponible');
 const ruta=fileURLToPath(new URL('./siempre.ps1',import.meta.url)).replace(/'/g,"''");
 const ps=`$ErrorActionPreference='Stop';$v=@(Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object {$_.CommandLine -and $_.CommandLine.Contains('${ruta}') -and $_.CommandLine -notmatch '-NombreMutex|-Puerto\\s+0|-RaizDatos'});$s=New-Object -ComObject 'Schedule.Service';$s.Connect();$t=$s.GetFolder('\\').GetTask('NQ Academy - Puente');[pscustomobject]@{vigilantes=$v.Count;prioridad=$t.Definition.Settings.Priority;habilitada=$t.Enabled}|ConvertTo-Json -Compress`;
 return new Promise((ok,no)=>execFile('powershell.exe',['-NoProfile','-NonInteractive','-Command',ps],{windowsHide:true,timeout:15000},(e,out)=>{if(e)return no(Error('No se pudo consultar la tarea de Windows'));try{ok(JSON.parse(out));}catch{no(Error('Respuesta Windows inválida'));}}));
}
export async function comprobarListo({dia=fechaMexico(Date.now()),eventos='C:\\datos-locales\\eventos',url='http://127.0.0.1:8765/estado',consultarWindows=windows,request=fetch,escribir=comprobarEscritura,sonidoSinVentanas}={}){
 const comprobaciones=[],anotar=(nombre,cumple,detalle)=>comprobaciones.push({nombre,cumple:Boolean(cumple),detalle});
 try{const w=await consultarWindows();anotar('Vigilante único',w.vigilantes===1,`${w.vigilantes} vigilantes de producción`);anotar('Tarea Priority=4',w.prioridad===4&&w.habilitada,`prioridad ${w.prioridad}; habilitada ${w.habilitada}`);}catch(e){anotar('Windows',false,e.message);}
 try{const r=await request(url,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(4000)});if(r.status!==200)throw Error('HTTP '+r.status);const j=await r.json();anotar('Puente HTTP 200',j.supervision?.activa===true,'grabación/supervisión '+Boolean(j.supervision?.activa));}catch{anotar('Puente HTTP 200',false,'sin respuesta válida; no se reinicia');}
 anotar('Escritura en eventos',await escribir(eventos),'archivo temporal propio, retirado al terminar');
 const sonido=sonidoSinVentanas??!(/MessageBox|Popup|ShowBalloonTip/.test(fs.readFileSync(new URL('./supervision.mjs',import.meta.url),'utf8')+fs.readFileSync(new URL('./puente.mjs',import.meta.url),'utf8')));
 anotar('Corte sin ventanas',sonido,'solo sonido del puente; testigo visual deshabilitado por defecto; audibilidad no acreditada');
 const calendario=sesionDia(dia);anotar('Calendario',calendario?.calendario_validado,calendario?.advertencia||calendario?.motivo||'fecha inválida');
 return {estado:comprobaciones.every(c=>c.cumple)?'LISTO':'NO LISTO',dia,comprobaciones};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===fs.realpathSync(process.argv[1])){const i=process.argv.indexOf('--dia'),r=await comprobarListo({...(i>0?{dia:process.argv[i+1]}:{})});if(process.argv.includes('--json'))console.log(JSON.stringify(r,null,2));else{console.log(r.estado+' · '+r.dia);for(const c of r.comprobaciones)console.log((c.cumple?'OK':'FALTA')+' · '+c.nombre+': '+c.detalle);}if(r.estado!=='LISTO')process.exitCode=2;}
