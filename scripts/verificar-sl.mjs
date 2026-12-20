// Consulta explícita del usuario. Solo load_progress; nunca guarda perfil ni código.
import fs from 'node:fs';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
export async function leerSL(codigo,llamar){
 const respuesta=await llamar('load_progress',{p_code:codigo});if(!respuesta?.data)throw Error('Perfil no disponible');
 const filas=[];for(const simbolo of ['MNQ','NQ','ES','MES']){
  const dato=k=>respuesta.data[`nq2.${k}.${simbolo}`]??(simbolo==='MNQ'?respuesta.data[`nq2.${k}`]:undefined),reglas=dato('reglas'),cfg=dato('reglasCfg')||{};
  for(const lista of new Set((Array.isArray(reglas)?reglas:[]).map(r=>r.lista).filter(l=>typeof l==='string'))){const c=cfg[lista]||{},t=Number.isFinite(c.t)&&c.t>0?c.t:null;
   filas.push({contrato:simbolo,lista,sl_puntos:Number.isFinite(c.sl)&&c.sl>0?c.sl:null,ultimo_cambio_ms:t,ultimo_cambio:t?new Date(t).toISOString():'sin fecha declarada'});
  }
 }return filas;
}
export function codigoOculto(entrada=process.stdin,salida=process.stdout){
 if(!entrada.isTTY||typeof entrada.setRawMode!=='function')return Promise.reject(Error('Se requiere terminal interactiva; no pases el código en argumentos'));
 return new Promise((resolve,reject)=>{let valor='';const antes=entrada.isRaw,terminar=()=>{entrada.off('data',recibir);entrada.setRawMode(Boolean(antes));entrada.pause();salida.write('\n');};
  const recibir=trozo=>{for(const c of String(trozo)){if(c==='\u0003'){terminar();reject(Error('Consulta cancelada'));return;}if(c==='\r'||c==='\n'){terminar();resolve(valor);return;}if(c==='\u007f'||c==='\b')valor=valor.slice(0,-1);else if(c>=' '&&valor.length<80)valor+=c;}};
  salida.write('Código de perfil (oculto, nunca se guarda): ');entrada.setEncoding('utf8');entrada.setRawMode(true);entrada.on('data',recibir);entrada.resume();
 });
}
async function main(){
 if(process.argv.length!==2)throw Error('Ejecuta sin argumentos: node scripts/verificar-sl.mjs');
 const base=fs.readFileSync(new URL('../extension/sync-base.js',import.meta.url),'utf8');
 const {syncCall,syncParse}=vm.runInNewContext(base+'\n;({syncCall,syncParse})',{fetch:(u,o)=>fetch(u,{...o,signal:AbortSignal.timeout(10000)})});
 const codigo=syncParse(await codigoOculto());if(!codigo)throw Error('Código no válido');
 const filas=await leerSL(codigo,syncCall);console.log('Lectura Supabase: 1 llamada load_progress. La hora es el sello declarado por la lista.');
 if(filas.length)console.table(filas.map(({ultimo_cambio_ms,...r})=>r));else console.log('No hay listas guardadas en ese perfil.');
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===fs.realpathSync(process.argv[1]))main().catch(()=>{console.error('No se pudo completar la lectura. Revisa conexión y código; no se escribió ni se imprimió el código.');process.exitCode=1;});
