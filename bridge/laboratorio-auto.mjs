// Trabajador local con guardas. No descarga, no aplica umbrales, no toca cuentas.
import fs from 'node:fs';import path from 'node:path';import {execFile} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {sesionDia,fechaMexico,partesZona} from './calendario.mjs';import {revisarContratos,contratosRequeridos} from './revisar-dia.mjs';
const repo=fileURLToPath(new URL('../',import.meta.url));
export function planLaboratorio(grabar,ahora=Date.now(),simbolo='MNQ') {
 const raiz=path.dirname(path.resolve(grabar)),espera=motivo=>({estado:'EN_ESPERA',motivo,simbolo,raiz});
 const relativo=path.relative(repo,raiz);if(!relativo.startsWith('..'+path.sep)&&!path.isAbsolute(relativo))throw new Error('Laboratorio real fuera del repositorio');
 const hoy=sesionDia(fechaMexico(ahora)),p=partesZona(ahora),minuto=+p.hour*60+ +p.minute;
 // Desde las 08:15, o 15 min antes de abrir Nueva York en su horario de verano.
 if(!hoy.sin_sesion&&minuto>=Math.min(495,hoy.inicio_minutos-15)&&minuto<=901)return espera('Diferido durante la ventana protegida 08:15–15:01 México');
 const dias=fs.readdirSync(raiz).map(f=>/^fase5-(\d{4}-\d{2}-\d{2})\.txt$/.exec(f)?.[1]).filter(Boolean).filter(dia=>{
  const c=sesionDia(dia),archivo=path.join(grabar,`eventos-${dia}.jsonl`);
  return c&&!c.sin_sesion&&!c.anticipada&&c.calendario_validado&&c.revision_ms<=ahora&&fs.existsSync(archivo)&&/^\uFEFF?COMPLETA:/.test(fs.readFileSync(path.join(raiz,`fase5-${dia}.txt`),'utf8'));
 }).sort().slice(-3);
 if(dias.length<3)return espera(`Faltan 3 días COMPLETA regulares; disponibles ${dias.length}`);
 const archivoDiario=path.join(raiz,'diario-snapshot.json');if(!fs.existsSync(archivoDiario))return espera('Falta diario-snapshot.json local con 30 operaciones y reglas propias');
 let snapshot;try{snapshot=JSON.parse(fs.readFileSync(archivoDiario,'utf8'));}catch{return espera('Snapshot del diario inválido');}
 const operaciones=snapshot.operaciones||[],n=new Set(operaciones.filter(o=>o&&o.id!=null&&o.cerrada===true&&Number.isFinite(o.pnl_neto_usd)).map(o=>String(o.id))).size;
 if(n<30)return espera(`Faltan 30 operaciones cerradas únicas con neto conocido; disponibles ${n}`);
 const reglas=snapshot.por_contrato?.[simbolo];if(!Array.isArray(reglas?.reglas)||!reglas.reglas.length||!reglas.cfg)return espera(`Faltan reglas propias de ${simbolo}; no se usan plantillas de ejemplo`);
 if(reglas.reglas.some(r=>{const c=reglas.cfg[r.lista];return !c||!Number.isFinite(c.sl)||c.sl<=0||!Number.isFinite(c.tp)||c.tp<=0||![1,-1].includes(c.dir);}))return espera(`Faltan TP/SL propios de ${simbolo}; no se usan valores implícitos`);
 const archivos=dias.map(d=>path.join(grabar,`eventos-${d}.jsonl`)),firma=JSON.stringify({simbolo,dias,archivos:archivos.map(f=>[fs.statSync(f).size,fs.statSync(f).mtimeMs]),diario:fs.statSync(archivoDiario).mtimeMs});
 const marcador=path.join(raiz,'laboratorio-ultima-ejecucion.json');try{if(JSON.parse(fs.readFileSync(marcador,'utf8')).firma===firma)return {estado:'AL_DIA',motivo:'Esta evidencia ya fue analizada',simbolo,raiz};}catch{}
 return {estado:'LISTO',motivo:'Tres días completos y diario suficiente',simbolo,raiz,dias,archivos,reglas,firma,marcador};
}
async function ejecutarLocal(plan,salida,reglas) {
 await new Promise((resolve,reject)=>{
  const hijo=execFile(process.execPath,[fileURLToPath(new URL('./laboratorio.mjs',import.meta.url)),...plan.archivos,'--simbolo',plan.simbolo,'--reglas',reglas,'--salida',salida],{windowsHide:true},(error)=>error?reject(error):resolve());
  if(hijo.pid&&plan.candado)try{fs.writeFileSync(plan.candado,JSON.stringify({pid:hijo.pid,supervisor:process.pid,hora:Date.now()}));}catch(error){hijo.kill();reject(error);}
 });
}
export async function ejecutarLaboratorioAutomatico({grabar,ahora=Date.now(),simbolo='MNQ',revisar=(archivo,s)=>revisarContratos(archivo,contratosRequeridos(archivo,[s])),ejecutar=ejecutarLocal}) {
 const plan=planLaboratorio(grabar,ahora,simbolo);if(plan.estado!=='LISTO')return {estado:plan.estado,motivo:plan.motivo};
 const lock=path.join(plan.raiz,'laboratorio.lock');
 const tomar=()=>fs.writeFileSync(lock,JSON.stringify({pid:process.pid,hora:ahora}),{flag:'wx'});
 try{tomar();}catch(error){
  if(error.code!=='EEXIST')throw error;let abandonado=false;
  try{const {pid}=JSON.parse(fs.readFileSync(lock,'utf8'));if(Number.isInteger(pid)&&pid>0)try{process.kill(pid,0);}catch(e){abandonado=e.code==='ESRCH';}}catch{}
  if(!abandonado)return {estado:'EN_ESPERA',motivo:'Otro laboratorio mantiene el candado; un PID desconocido requiere diagnóstico'};
  fs.unlinkSync(lock);try{tomar();}catch(e){if(e.code==='EEXIST')return {estado:'EN_ESPERA',motivo:'Otro laboratorio adquirió el candado'};throw e;}
 }
 const temporal=path.join(plan.raiz,'resultados-plantillas.tmp.md'),reglas=path.join(plan.raiz,`laboratorio-reglas-${simbolo}.json`);
 try{
  for(const archivo of plan.archivos)if(!(await revisar(archivo,simbolo)).completa)return {estado:'EN_ESPERA',motivo:'Una grabación no supera la revisión actual; no se publica el laboratorio'};
  fs.writeFileSync(reglas,JSON.stringify(plan.reglas));plan.candado=lock;await ejecutar(plan,temporal,reglas);
  if(!fs.existsSync(temporal)||fs.statSync(temporal).size===0)throw new Error('Laboratorio sin informe válido');
  await fs.promises.rename(temporal,path.join(plan.raiz,'resultados-plantillas.md'));
  fs.writeFileSync(plan.marcador,JSON.stringify({firma:plan.firma,hora_ms:ahora,dias:plan.dias,simbolo,requiere_si_para_cambios:true}));
  return {estado:'COMPLETADO',motivo:'Informe descriptivo guardado; no aplica reglas ni acredita ventaja por sí solo'};
 }finally{fs.unlinkSync(lock);}
}
