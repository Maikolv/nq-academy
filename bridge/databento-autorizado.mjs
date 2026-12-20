// Alcance máximo histórico: MNQ.c.0 trades+mbp-10 <=10 USD de crédito. No es permiso de descarga.
// Vigente: cotizar el 22 y esperar AUTORIZO importe nuevo; saldo y aprobación recientes obligatorios.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {run} from './databento.mjs';import {fechaMexico,partesZona} from './calendario.mjs';import {calidadDatabento} from './databento-calidad.mjs';import {salidaExterna} from './laboratorio.mjs';
const ETIQUETA='AUTORIZACION-MNQ-2026-12-21-10USD-CREDITO';
export async function descargarAutorizado({ahora=Date.now(),credito=null,autorizacion=null,dir='C:/datos-locales/fase3-mnq-2026-12-21',ledger=path.join(os.homedir(),'nq-databento-gastos.json'),request=fetch,env=process.env,key,log=console.log}={}){
 const p=partesZona(ahora),min=+p.hour*60+ +p.minute;
 if(fechaMexico(ahora)!=='2026-12-22'||(min>=495&&min<=901))throw Error('Solo se permite el 22-dic fuera de la ventana protegida. No se descargó nada.');
 dir=path.resolve(dir);if(!salidaExterna(dir))throw Error('Destino fuera del repositorio obligatorio');
 fs.mkdirSync(dir,{recursive:true});const lock=path.join(dir,'descarga.lock');
 try{fs.writeFileSync(lock,JSON.stringify({pid:process.pid,hora_ms:ahora}),{flag:'wx'});}catch{throw Error('Descarga bloqueada por candado; diagnosticar antes de repetir.');}
 try{
  const anterior=fs.existsSync(ledger)?JSON.parse(fs.readFileSync(ledger,'utf8')):[],reservado=anterior.filter(r=>r.etiqueta===ETIQUETA).reduce((n,r)=>n+r.usd,0);
  if(!Number.isFinite(reservado)||reservado>10)throw Error('Ledger no permite confirmar presupuesto disponible');
  const cotizaciones={},base=['2026-12-21','2026-12-21'],opciones=tipo=>['--tipo',tipo,'--horas','09:30-16:00','--simbolo','MNQ.c.0'];
  const dep={request,env,key,now:ahora,ledger,log:()=>{}};
  // Destino en la cotización permite excluir piezas ya pagadas; ask nunca autoriza esta primera pasada.
  for(const tipo of ['trades','mbp-10'])await run([...base,dir,...opciones(tipo)],{...dep,cotizacion:q=>cotizaciones[tipo]=q.usd,ask:async()=>''});
  const total=Object.values(cotizaciones).reduce((a,b)=>a+b,0);log(`Cotización pendiente MNQ.c.0: ${total.toFixed(2)} USD; tope restante ${(10-reservado).toFixed(2)} USD.`);
  if(!Number.isFinite(total)||total>10-reservado+1e-9)throw Error('La cotización supera la autorización de 10 USD. No se descargó nada.');
  if(!credito||credito.origen!=='portal_databento'||!Number.isFinite(credito.comprobado_ms)||ahora-credito.comprobado_ms<0||ahora-credito.comprobado_ms>300000||!Number.isFinite(credito.usd)||credito.usd<total)throw Error('No se confirmó crédito existente suficiente en el portal. No se descargó nada; no se permite tarjeta ni factura.');
  const importe=Number(total.toFixed(2)),a=autorizacion;
  if(!a||a.texto!==`AUTORIZO ${importe.toFixed(2)}`||a.usd!==importe||![a.cotizacion_ms,a.aprobacion_ms].every(Number.isFinite)||a.aprobacion_ms<a.cotizacion_ms||a.aprobacion_ms>ahora||a.cotizacion_ms>ahora||ahora-a.cotizacion_ms>300000||ahora-a.aprobacion_ms>300000)throw Error(`Falta AUTORIZO ${importe.toFixed(2)} posterior a una cotización reciente. No se descargó nada.`);
  let autorizado=0;
  for(const tipo of ['trades','mbp-10']){
   await run([...base,dir,...opciones(tipo)],{...dep,etiqueta:ETIQUETA,log:t=>log(t.replace('Sale de tu crédito o de tu tarjeta.','Pago limitado al crédito existente confirmado.')),cotizacion:q=>{if(q.usd>cotizaciones[tipo]+1e-9||autorizado+q.usd>Math.min(10-reservado,credito.usd)+1e-9)throw Error('Cambió la cotización; no se autoriza sobrecoste');},ask:async texto=>{const precio=/AUTORIZO (\d+\.\d{2})/.exec(texto)?.[1];if(!precio)throw Error('Importe no reconocido');autorizado+=+precio;return `AUTORIZO ${precio}`;}});
  }
  return {estado:'DESCARGADO',usd_reservados:autorizado,calidad:await calidadDatabento(dir)};
 }finally{fs.unlinkSync(lock);}
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===fs.realpathSync(process.argv[1])){
 try{await descargarAutorizado();}catch(error){console.error(error.message);process.exitCode=1;}
}
