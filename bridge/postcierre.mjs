// Trabajo silencioso independiente: no reinicia ni controla el puente.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {fechaMexico,partesZona,sesionDia} from './calendario.mjs';import {revisionPendiente,ejecutarRevision} from './supervision.mjs';
import {proponerFase6} from './fase6-propuesta.mjs';import {ejecutarLaboratorioAutomatico} from './laboratorio-auto.mjs';import {salidaExterna} from './laboratorio.mjs';
export async function postcierre({grabar,ahora=Date.now(),propuesta=proponerFase6,laboratorio=ejecutarLaboratorioAutomatico}){
 const raiz=path.dirname(path.resolve(grabar));if(!salidaExterna(raiz))throw Error('Postcierre solo admite datos fuera del repositorio');
 const p=partesZona(ahora),min=+p.hour*60+ +p.minute,s=sesionDia(fechaMexico(ahora));
 // Desde las 08:15, o 15 min antes de abrir Nueva York en su horario de verano.
 if(!s.sin_sesion&&min>=Math.min(495,s.inicio_minutos-15)&&min<=901)return {estado:'DIFERIDO',motivo:'Ventana protegida 08:15–15:01 México'};
 const revisiones=[];
 for(let i=0;i<400;i++){
  const dia=revisionPendiente(ahora,grabar);if(!dia)break;const r=await ejecutarRevision(grabar,dia);
  if(!/^(COMPLETA|INCOMPLETA):/.test(r.texto))throw Error('Revisión sin resultado');
  try{fs.writeFileSync(path.join(raiz,`fase5-${dia}.txt`),r.texto,{flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;else break;}
  revisiones.push({dia,resultado:r.codigo===0?'COMPLETA':'INCOMPLETA'});
 }
 return {estado:'COMPLETADO',hora_ms:ahora,revisiones,fase6:await propuesta({grabar,ahora}),fase8:await laboratorio({grabar,ahora})};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===fs.realpathSync(process.argv[1])){
 const raiz='C:/datos-locales';try{const r=await postcierre({grabar:path.join(raiz,'eventos')});fs.writeFileSync(path.join(raiz,'postcierre-ultimo.json'),JSON.stringify(r,null,2));fs.appendFileSync(path.join(raiz,'postcierre.log'),new Date().toISOString()+' '+JSON.stringify(r)+'\n');}
 catch{fs.appendFileSync(path.join(raiz,'postcierre.log'),new Date().toISOString()+' ERROR: revisar postcierre y permisos locales\n');process.exitCode=1;}
}
