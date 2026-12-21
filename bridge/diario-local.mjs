// Snapshot privado del flujo normal del perfil. No recibe claves, cuentas ni notas libres.
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const simbolos=['MNQ','NQ','ES','MES'],medidas=['precio','vwap','cvd','delta','libro','rvol','retC','retV','ice','dMin','dMax'];
const modos=['SIN_BE','1R_NETO','TP1_TOCA','QUIEBRE_ESTRUCTURAL_VELA_CERRADA'],colas=new Map();
const texto=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\u0000-\u001f]/.test(v);
const id=v=>(typeof v==='string'||typeof v==='number'&&Number.isFinite(v))&&texto(String(v),120);
export function limpiarSnapshot(p) {
 if(!p||p.version!==1||!Array.isArray(p.operaciones)||p.operaciones.length>20000||!p.por_contrato||typeof p.por_contrato!=='object')throw Error('Snapshot inválido');
 const operaciones=new Map();
 for(const o of p.operaciones){
  if(!o||!id(o.id)||!simbolos.includes(o.simbolo)||typeof o.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(o.day)||!Number.isFinite(Date.parse(o.day))||typeof o.cerrada!=='boolean'||!(o.pnl_neto_usd===null||Number.isFinite(o.pnl_neto_usd)))throw Error('Operación inválida');
  const traza={lado:null};for(const k of ["id_alerta","contrato_vencimiento","be_modo"]){if(o[k]==null)continue;if(!texto(o[k],k==="id_alerta"?512:32))throw Error("Traza inválida");traza[k]=o[k];}if(traza.be_modo&&!modos.includes(traza.be_modo))throw Error("BE inválido");if(traza.contrato_vencimiento&&new RegExp("^"+o.simbolo+"[FGHJKMNQUVXZ]\\d{1,4}$").test(traza.contrato_vencimiento)!==true)throw Error("Vencimiento inválido");for(const k of ["entry_time_ms","exit_time_ms","entrada","salida","contratos","sl_efectivo","tp1","tp2","be_neto"]){if(o[k]==null)continue;if(!Number.isFinite(o[k])||o[k]<=0||k==="contratos"&&!Number.isInteger(o[k]))throw Error("Traza numérica inválida");traza[k]=o[k];}if(traza.entry_time_ms&&traza.exit_time_ms<traza.entry_time_ms)throw Error("Horas inválidas");if(o.lado!=null){if(!["LONG","SHORT","LARGO","CORTO"].includes(o.lado))throw Error("Lado inválido");traza.lado=["LONG","LARGO"].includes(o.lado)?"LONG":"SHORT";}
  operaciones.set(String(o.id),{...traza,id:String(o.id),day:o.day,simbolo:o.simbolo,cerrada:o.cerrada,pnl_neto_usd:o.pnl_neto_usd,...(texto(o.setup,80)?{setup:o.setup}:{}),...(typeof o.en_plan==='boolean'?{en_plan:o.en_plan}:{})});
 }
 const por_contrato={};
 for(const s of simbolos){
  const entrada=p.por_contrato[s];if(!entrada)continue;
  if(!Array.isArray(entrada.reglas)||entrada.reglas.length>30||!entrada.cfg||typeof entrada.cfg!=='object')throw Error('Reglas inválidas');
  const reglas=entrada.reglas.map(r=>{if(!r||!id(r.id)||!texto(r.lista,30)||['__proto__','constructor','prototype'].includes(r.lista)||!medidas.includes(r.m)||!['>','>=','<','<='].includes(r.op)||!Number.isFinite(r.v))throw Error('Regla inválida');return {id:String(r.id),lista:r.lista,m:r.m,op:r.op,v:r.v,...(r.gatillo===true?{gatillo:true}:{}),...(r.obligatoria===false?{obligatoria:false}:{})};});
  const cfg={};for(const lista of new Set(reglas.map(r=>r.lista))){const c=entrada.cfg[lista];if(!c)continue;
   if(!Number.isFinite(c.sl)||c.sl<=0||!Number.isFinite(c.tp)||c.tp<=0||![1,-1].includes(c.dir))throw Error('TP/SL propios inválidos');
   if(c.objetivo!=null&&!["arriba","abajo"].includes(c.objetivo))throw Error("Objetivo inválido");cfg[lista]={sl:c.sl,tp:c.tp,dir:c.dir,...(c.objetivo?{objetivo:c.objetivo}:{}),...(modos.includes(c.be_modo)?{be_modo:c.be_modo}:{}),...(Number.isFinite(c.t)?{t:c.t}:{})};
  }
  por_contrato[s]={reglas,cfg};
 }
 return {version:1,operaciones:[...operaciones.values()],por_contrato};
}
export async function guardarSnapshot(raiz,payload) {
 // Registrar la cola antes de ceder el turno: realpath asíncrono podía invertir dos envíos.
 const limpio=limpiarSnapshot(payload),real=fs.realpathSync(path.resolve(raiz)),repo=fs.realpathSync(fileURLToPath(new URL('../',import.meta.url))),rel=path.relative(repo,real);
 if(rel===''||!path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep))throw Error('Diario privado fuera del repositorio');
 const anterior=colas.get(real)||Promise.resolve();
 const trabajo=anterior.catch(()=>{}).then(async()=>{
  const destino=path.join(real,'diario-snapshot.json'),contenido=JSON.stringify(limpio,null,2)+'\n';
  try{if((await fs.promises.lstat(destino)).isSymbolicLink())throw Error('Destino enlazado no permitido');if(await fs.promises.readFile(destino,'utf8')===contenido)return {guardado:true,sin_cambios:true,operaciones:limpio.operaciones.length,neto_conocido:limpio.operaciones.filter(o=>o.cerrada&&Number.isFinite(o.pnl_neto_usd)).length};}catch(e){if(e.code!=='ENOENT')throw e;}
  const temporal=path.join(real,`.diario-snapshot-${randomUUID()}.tmp`);
  try{await fs.promises.writeFile(temporal,contenido,{flag:'wx',encoding:'utf8'});await fs.promises.rename(temporal,destino);}finally{await fs.promises.rm(temporal,{force:true});}
  return {guardado:true,sin_cambios:false,operaciones:limpio.operaciones.length,neto_conocido:limpio.operaciones.filter(o=>o.cerrada&&Number.isFinite(o.pnl_neto_usd)).length};
 });
 colas.set(real,trabajo);try{return await trabajo;}finally{if(colas.get(real)===trabajo)colas.delete(real);}
}
