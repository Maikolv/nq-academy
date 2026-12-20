// Evidencia local; nunca modifica el detector ni sus umbrales.
import fs from 'node:fs';import path from 'node:path';import readline from 'node:readline';
import {sesionDia} from './calendario.mjs';import {revisarContratos,contratosRequeridos} from './revisar-dia.mjs';import {cargaReglas,salidaExterna} from './laboratorio.mjs';
export async function proponerFase6({grabar,ahora=Date.now(),simbolo='MNQ'}){
 const raiz=path.dirname(path.resolve(grabar));if(!salidaExterna(raiz))throw Error('La evidencia debe quedar fuera del repositorio');
 const dias=fs.readdirSync(raiz).map(f=>/^fase5-(\d{4}-\d{2}-\d{2})\.txt$/.exec(f)?.[1]).filter(Boolean).sort();
 for(const dia of dias){
  const s=sesionDia(dia),archivo=path.join(grabar,`eventos-${dia}.jsonl`),salida=path.join(raiz,`fase6-propuesta-${dia}.md`);
  if(s.sin_sesion||s.anticipada||!s.calendario_validado||s.revision_ms>ahora||!fs.existsSync(archivo)||!/^\uFEFF?COMPLETA:/.test(fs.readFileSync(path.join(raiz,`fase5-${dia}.txt`),'utf8')))continue;
  if(!(await revisarContratos(archivo,contratosRequeridos(archivo,[simbolo]))).completa)continue;
  if(fs.existsSync(salida))return {estado:'AL_DIA',dia,salida,aplicado:false};
  const R=cargaReglas();let L=R.libNuevo(),ultimo=null,precio=null,libros=0,profundos=0,n=0,muestra=0;
  const horas=new Map(),tam=[],dist=[],repeticiones=new Map(),muestraHasta=s.inicio_ms+1800000;
  for(let t=s.inicio_ms;t<s.cierre_ms;t+=3600000)horas.set(t,0);
  for await(const linea of readline.createInterface({input:fs.createReadStream(archivo)})){
   let e;try{e=JSON.parse(linea);}catch{continue;}
   if(e.type==='inicio'){L=R.libNuevo();repeticiones.clear();precio=null;ultimo=null;continue;}
   const t=+e.recv;if(e.symbol!==simbolo||t<s.inicio_ms||t>=s.cierre_ms||!Number.isFinite(t))continue;
   if(ultimo!==null&&t-ultimo>60000){L=R.libNuevo();repeticiones.clear();precio=null;}ultimo=t;
   if(e.type==='trade'){
    if(!['B','A','S'].includes(e.side)||!(e.price>0&&e.size>0))continue;precio=+e.price;R.libTrade(L,e.price,e.size,e.side,t);const k=(e.side==='B'?'a':'b')+e.price;repeticiones.set(k,(repeticiones.get(k)||0)+1);
   }else if(e.type==='book'){
    libros++;if(e.bids?.length>1&&e.asks?.length>1)profundos++;
    for(const q of R.libBook(L,e.bids,e.asks,t).filter(x=>x.k==='iceberg')){
     n++;if(t<muestraHasta)muestra++;tam.push(q.sz);if(precio!==null)dist.push(Math.abs(q.px-precio)/.25);
     const h=s.inicio_ms+Math.floor((t-s.inicio_ms)/3600000)*3600000;horas.set(h,(horas.get(h)||0)+1);
    }
    for(const k of repeticiones.keys())if(!L.ice[k])repeticiones.delete(k);
   }
  }
  const cuantil=(a,p)=>{a.sort((x,y)=>x-y);return a.length?a[Math.floor((a.length-1)*p)]:null;},q75=cuantil(tam,.75),q90=cuantil(dist,.9);
  const minimo=q75===null?10:Math.max(10,Math.ceil(q75)),distancia=q90===null?4:Math.max(1,Math.min(40,Math.ceil(q90)));
  const hora=t=>new Date(t).toLocaleTimeString('es-MX',{timeZone:'America/Mexico_City',hour12:false});
  const texto=`# Fase 6 · propuesta ${dia} · ${simbolo}\n\nSOLO PROPUESTA. No se aplicó ningún cambio. Requiere SÍ del usuario.\n\nSesión COMPLETA revalidada; ${(s.cierre_ms-s.inicio_ms)/3600000} horas. Libros: ${libros}; con más de un nivel por lado: ${profundos}.\nDetector actual: consumo acumulado >= máximo de 10 contratos y 2 veces el máximo visible; sin mínimo explícito de repeticiones ni distancia.\nPosibles icebergs: ${n}; ${(n/((s.cierre_ms-s.inicio_ms)/3600000)).toFixed(2)} por hora.\n\n${[...horas].map(([h,c])=>`${hora(h)}–${hora(Math.min(h+3600000,s.cierre_ms))}: ${c}`).join('\n')}\n\n## Muestra de 30 minutos\n${hora(s.inicio_ms)}–${hora(muestraHasta)}: ${muestra} marcas automáticas. Recuento manual: PENDIENTE. No se simula una revisión humana.\n\n## Candidato para contrastar, SIN aplicar\n- Tamaño mínimo acumulado: ${minimo} contratos${q75===null?' (referencia mínima actual; sin eventos para estimar percentil)':' (percentil 75 de los tamaños detectados, redondeado)'}.\n- Repeticiones de ejecución en el mismo nivel mientras permanece visible: 3 (hipótesis pendiente de validación manual; el detector actual no tiene este filtro).\n- Distancia máxima al último precio negociado: ${distancia} ticks${q90===null?' (hipótesis inicial, sin distancias observadas)':' (percentil 90 observado, limitado al rango 1–40 ticks)'}.\n- Conservar consumo >= 2 veces el máximo visible.\n\n${profundos===0?'EVIDENCIA INSUFICIENTE: no hay profundidad L2. No se considera calibrado.':'Estos conteos no identifican órdenes ocultas con certeza. Falta contraste manual de los 30 minutos y aprobación.'}\nSin aplicar reglas, sin inferir entradas/salidas, sin escribir en cuentas.\n`;
  const tmp=salida+`.${process.pid}.tmp`;try{fs.writeFileSync(tmp,texto,{flag:'wx'});try{fs.linkSync(tmp,salida);}catch(e){if(e.code!=='EEXIST')throw e;}}finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp);}
  return {estado:'PROPUESTA',dia,salida,aplicado:false,marcas:n};
 }
 return {estado:'EN_ESPERA',motivo:'Falta primer día COMPLETA regular revalidado',aplicado:false};
}
