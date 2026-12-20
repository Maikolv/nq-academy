// Generado por scripts/build.mjs; editar solo scripts/despacho-alertas.mjs.
// Ciclo de vida serializado. Solo canales inyectados, nunca APIs de órdenes.
import {evaluarEscaner} from './motor-alertas.mjs';import {INSTRUMENTOS,exposicionIndices} from './clc-motor.mjs';
const finito=x=>typeof x==='number'&&Number.isFinite(x);
export function claveAlerta(contrato,lista,nivel,lado,simbolo){
 const s=INSTRUMENTOS[simbolo];if(!s||!finito(nivel)||!['LARGO','CORTO'].includes(lado)||!contrato||!lista)throw Error('Identidad de alerta inválida');
 return `${contrato}|${encodeURIComponent(String(lista))}|${(Math.round(nivel/s.tick)*s.tick).toFixed(2)}|${lado}`;
}
export function crearMotorAlertas({ahora=Date.now,registrar,sonido=()=>{},config={},comprobarExposicion=exposicionIndices}={}){
 if(typeof registrar!=='function')throw Error('Falta registro de auditoría');
 const candidatos=new Map(),activos=new Map(),ultimos=new Map();let cola=Promise.resolve();
 async function procesar(e){
  const t=ahora(),cfg={cooldown_seg:180,...config,...e.config},eventos=[];
  const responder=(q,extra={})=>({...q,emitida:false,eventos,...extra});
  let q=evaluarEscaner({...e,ahora_ms:t,config:cfg,confirmacion_desde_ms:undefined});
  if(!finito(t)||!finito(cfg.cooldown_seg)||cfg.cooldown_seg<0)return responder({...q,estado:'ESPERAR',motivo:'Reloj o cooldown no válidos'});
  const sano=q.semaforo?.color!=='ROJO'&&q.estado!=='SIN_DATOS_CONTRATO'&&['REAL_CINTA_L2','REAL_CINTA','REAL_LIBRO'].includes(e.datos?.tipo_flujo);
  async function publicar(p,avisar=false){
   await registrar(p);eventos.push(p);
   if(avisar&&cfg.sonido!==false&&!p.datos_sinteticos&&e.fuente?.tipo!=='REPLAY_LOCAL')try{await sonido(p);}catch{p.error_sonido='Sonido no confirmado';}
  }
  const registro=(r,key,id)=>{const {detalle,...p}=r;return {...p,id_alerta:id,dedup_key:key,grado:r.grado||'B',fuente:e.fuente?.tipo||'NO_IDENTIFICADA'};};
  try{
   for(const [key,p]of [...candidatos,...activos]){
    const a=p.payload,mismo=a.contrato_vencimiento===e.contrato_vencimiento,dir=a.lado==='LARGO'?1:-1,px=e.datos?.precio;
    const motivo=t>=a.expira_ms?'TTL':sano&&mismo&&finito(px)&&dir*(px-a.sl)<=0?'SL':sano&&mismo&&finito(px)&&dir*(px-a.tp1)>=0?'TP1':mismo&&a.lista===e.lista?.id&&p.firma!==JSON.stringify([e.lista,e.riesgo])?'REGLAS_EDITADAS':null;
    if(motivo){const v={...a,estado:'ALERTA_INVALIDADA',timestamp_ms:t,motivo:'Alerta invalidada: '+motivo,invalidacion_motivo:motivo};await publicar(v,true);candidatos.delete(key);activos.delete(key);ultimos.set(key,t);}
    else if(sano&&mismo&&p.sosten_id&&e.datos?.sosten?.disponible===true&&e.datos.sosten.id===p.sosten_id&&e.datos.sosten.presente===false&&!p.sosten_avisado){
     await publicar({...a,estado:'ESPERAR',timestamp_ms:t,salida_anticipada_flujo:true,motivo:'Desapareció el sostén observado de la lista'},true);p.sosten_avisado=true;
    }
   }
   if(!q.estado.startsWith('ALERTA:')&&!q.estado.startsWith('PREPARAR:')){
    for(const p of candidatos.values())if(p.payload.simbolo===e.simbolo)p.desde_ms=null;
    return responder(eventos.at(-1)||q);
   }
   const key=claveAlerta(q.contrato_vencimiento,q.lista,q.nivel,q.lado,q.simbolo);
   if(activos.has(key)){
    const aviso=eventos.find(v=>v.dedup_key===key&&v.salida_anticipada_flujo===true);
    return responder(aviso||q,{motivo:aviso?.motivo||'Duplicada: alerta vigente',id_alerta:activos.get(key).payload.id_alerta});
   }
   if(ultimos.has(key)&&t-ultimos.get(key)<cfg.cooldown_seg*1000)return responder(eventos.at(-1)||{...q,estado:'ESPERAR',motivo:'Cooldown activo'});
   const firma=JSON.stringify([e.lista,e.riesgo]),anterior=candidatos.get(key);
   if(anterior&&anterior.firma!==firma){await publicar({...anterior.payload,estado:'ALERTA_INVALIDADA',timestamp_ms:t,motivo:'Alerta invalidada: reglas o niveles editados',invalidacion_motivo:'REGLAS_EDITADAS'});candidatos.delete(key);}
   let p=candidatos.get(key);
   if(!p){p={payload:registro(q,key,`${key}|${t}`),firma,desde_ms:null,publicado:false,sosten_id:e.datos?.sosten?.disponible===true&&e.datos.sosten.presente===true?e.datos.sosten.id:null};candidatos.set(key,p);}
   if(q.estado.startsWith('PREPARAR:')&&q.condicion_pendiente==='CONFIRMACION_TEMPORAL'){
    p.desde_ms??=t;q=evaluarEscaner({...e,ahora_ms:t,config:cfg,confirmacion_desde_ms:p.desde_ms});
   }else if(q.estado.startsWith('PREPARAR:'))p.desde_ms=null;
   if(q.estado.startsWith('PREPARAR:')){
    if(!p.publicado){p.payload=registro(q,key,p.payload.id_alerta);await publicar(p.payload);p.publicado=true;}
    return responder(q,{id_alerta:p.payload.id_alerta});
   }
   const exposicion=await comprobarExposicion([...activos.values()].map(p=>p.payload),q,{...e,config:cfg});
   if(exposicion?.permitido!==true)return responder({...q,estado:'BLOQUEADO_POR_REGLA_DIARIA',contratos:0,motivo:exposicion?.motivo||'Exposición agregada no disponible',correlacion:exposicion});
   const payload={...registro(q,key,p.payload.id_alerta),correlacion:exposicion};
   await publicar(payload,true);activos.set(key,{...p,payload});candidatos.delete(key);ultimos.set(key,t);
   for(const [k,ultimo]of ultimos)if(!activos.has(k)&&!candidatos.has(k)&&t-ultimo>=cfg.cooldown_seg*1000)ultimos.delete(k);
   return responder({...q,...payload},{emitida:true});
  }catch{return responder({...q,estado:'ESPERAR',motivo:'No se confirmó el registro de auditoría; no se emite alerta'});}
 }
 function paso(e){const p=cola.then(()=>procesar(e));cola=p.catch(()=>{});return p;}
 return {paso,activos,candidatos};
}
