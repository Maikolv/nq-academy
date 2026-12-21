// Generado por scripts/build.mjs; editar solo scripts/fuente-datos.mjs.
// Interfaz de lectura. Construirla no abre conexiones; no contiene transporte de órdenes.
import {identidadContrato,crearArchivoContratos} from './clc-motor.mjs';
export const TIPOS_FUENTE=Object.freeze(['QUANTOWER_LOCAL','RITHMIC_TEST','REPLAY_LOCAL','HYPERLIQUID_PUBLICO']);
const finito=Number.isFinite,coinPorRaiz={NQ:'xyz:XYZ100',MNQ:'xyz:XYZ100',ES:'xyz:SP500',MES:'xyz:SP500'};
const copia=v=>structuredClone(v);
const diaFlujo=t=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t)).map(x=>[x.type,x.value]));return new Date(Date.UTC(+p.year,+p.month-1,+p.day+(+p.hour>=18?1:0))).toISOString().slice(0,10);};
export function crearFuenteDatos({tipo='QUANTOWER_LOCAL',ahora=Date.now,crearSocket=url=>new WebSocket(url),obtenerEstado,transporte,eventos=[],url='ws://127.0.0.1:8765'}={}){
 if(!TIPOS_FUENTE.includes(tipo))throw Error('Fuente desconocida');
 if(tipo==='QUANTOWER_LOCAL'){const u=new URL(url);if(u.protocol!=='ws:'||!['127.0.0.1','localhost','[::1]'].includes(u.hostname)||u.username||u.password||u.pathname!=='/')throw Error('Quantower exige WebSocket loopback de lectura');}
 const cache=new Map(),niveles=crearArchivoContratos(),suscriptores=new Set(),replay=eventos.slice().sort((a,b)=>a.recv-b.recv);let socket,soltar,activo=false,seleccion=null,telemetria=null,cursor=0,reloj=0,generacion=0,repeticion=tipo==='REPLAY_LOCAL';
 const tiempo=()=>tipo==='REPLAY_LOCAL'?reloj:ahora();
 const notificar=()=>{for(const f of suscriptores)try{f();}catch{/* un consumidor no interrumpe la recepción */}};
 function recibir(e){
  if(!activo||!e||!seleccion)return false;
  if(e.type==='repeticion'){repeticion=true;cache.clear();notificar();return false;}
  const c=e.contract||e.contrato_vencimiento,esHL=tipo==='HYPERLIQUID_PUBLICO',id=identidadContrato(c),t=e.recv??e.time;
  if((!esHL&&(!id||id.simbolo!==e.symbol))||e.symbol!==seleccion.simbolo||!finito(t)||t>tiempo()||t<=0||!['trade','book'].includes(e.type))return false;
  const dia=diaFlujo(t);let s=cache.get(c);
  if(!s||s.dia!==dia){s={dia,cvd:0,delta:0,minuto:null,vol:0,pv:0,px:null,tick:null,ultimo:0,minutos:new Map(),book:null};cache.set(c,s);}
  if(t<s.ultimo)return false;
  if(e.type==='trade'){
   if(!finito(e.price)||e.price<=0||!finito(e.size)||e.size<=0||!['A','B','S'].includes(e.side))return false;
   const m=Math.floor(t/60000),delta=(e.side==='B'?1:-1)*e.size;if(s.minuto!==m){s.delta=0;s.minuto=m;}s.delta+=delta;s.cvd+=delta;s.pv+=e.price*e.size;s.vol+=e.size;s.px=e.price;s.tick=t;
   s.minutos.set(m,(s.minutos.get(m)||0)+e.size);for(const k of s.minutos.keys())if(k<m-20)s.minutos.delete(k);
  }else{
   const valido=a=>Array.isArray(a)&&a.length>0&&a.every(l=>Array.isArray(l)&&finito(l[0])&&l[0]>0&&finito(l[1])&&l[1]>=0);
   if(!valido(e.bids)||!valido(e.asks))return false;const bids=e.bids.slice(0,20),asks=e.asks.slice(0,20),suma=a=>a.reduce((n,l)=>n+l[1],0),b=suma(bids),a=suma(asks);s.book={bids,asks,t,imb:b+a>0?100*(b-a)/(b+a):null};
  }
  s.ultimo=t;while(cache.size>8)cache.delete(cache.keys().next().value);notificar();return true;
 }
 function leer(simbolo=seleccion?.simbolo,contrato=seleccion?.contrato_vencimiento){
  const t=tiempo(),s=cache.get(contrato),id=identidadContrato(contrato),esHL=tipo==='HYPERLIQUID_PUBLICO';
  if(!activo||!s||(!esHL&&id?.simbolo!==simbolo)||s.tick==null)return {estado:'SIN_DATOS_CONTRATO',motivo:'sin datos de '+(contrato||simbolo||'contrato'),fuente:{tipo:repeticion?'REPLAY_LOCAL':tipo},telemetria:{feed:{}},datos:{tipo_flujo:'NO_DISPONIBLE',disponibilidad:{gamma:false,rvol:false,icebergs:false}}};
  const libro=s.book&&t-s.book.t<=5000&&s.book.t<=t,cinta=t-s.tick<=5000&&s.tick<=t,slot=(valor,disponible,hasta)=>({valor:disponible?valor:null,disponible,estimado:false,hasta_ms:hasta});
  const minutos=Array.from({length:20},(_,i)=>s.minuto-i-1),rvol=cinta&&minutos.every(m=>s.minutos.has(m)),media=rvol?minutos.reduce((n,m)=>n+s.minutos.get(m),0)/20:0;
  const f=telemetria?.feed?.[simbolo],feed=tipo==='REPLAY_LOCAL'?{ultimo_tick_ms:s.tick,latencia_ms:0}:f?{...f,ultimo_tick_ms:Math.min(f.ultimo_tick_ms??0,s.tick)}:{ultimo_tick_ms:s.tick,latencia_ms:null};
  return {estado:'DATOS_RECIBIDOS',fuente:{tipo:repeticion?'REPLAY_LOCAL':tipo,mercado:esHL?'PERPETUO_NO_CME':'CME',alcance:'desde_conexion'},datos_sinteticos:repeticion,ahora_ms:t,simbolo,contrato_vencimiento:contrato,telemetria:{...telemetria,feed:{[simbolo]:feed}},datos:{precio:s.px,contrato_vencimiento:contrato,tipo_flujo:libro&&cinta?'REAL_CINTA_L2':cinta?'REAL_CINTA':'NO_DISPONIBLE',disponibilidad:{cinta,libro:!!libro,rvol:rvol&&media>0,gamma:false,icebergs:false},metricas:{cvd:slot(s.cvd,cinta,s.tick),delta:slot(s.delta,cinta,s.tick),vwap:slot(s.px-s.pv/s.vol,cinta,s.tick),libro:slot(s.book?.imb,!!libro&&finito(s.book.imb),s.book?.t),rvol:slot(media>0?s.minutos.get(s.minuto)/media:null,rvol&&media>0,s.tick),gamma:slot(null,false,null),gex:slot(null,false,null)},libro:libro?copia(s.book):null}};
 }
 async function refrescarEstado(){
  if(!activo||tipo==='REPLAY_LOCAL')return;const turno=generacion;let nueva=null;
  try{if(obtenerEstado)nueva=await obtenerEstado();else if(tipo==='QUANTOWER_LOCAL'){const u=new URL(url.replace(/^ws:/,'http:'));u.pathname='/estado';const r=await fetch(u,{headers:{Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(2000)});if(!r.ok)throw Error('Sin estado');nueva=await r.json();}}catch{nueva=null;}if(turno===generacion){telemetria=nueva;notificar();}
 }
 function desconectar(){generacion++;activo=false;socket?.close();socket=null;soltar?.();soltar=null;telemetria=null;notificar();}
 async function conectar(s){
  desconectar();if(!s?.simbolo||!coinPorRaiz[s.simbolo]||tipo!=='HYPERLIQUID_PUBLICO'&&identidadContrato(s.contrato_vencimiento)?.simbolo!==s.simbolo)throw Error('Selecciona vencimiento concreto; no se convierte un alias en contrato');
  seleccion={...s,contrato_vencimiento:tipo==='HYPERLIQUID_PUBLICO'?'HYPERLIQUID:'+coinPorRaiz[s.simbolo]:s.contrato_vencimiento};cache.clear();repeticion=tipo==='REPLAY_LOCAL';
  if(tipo==='RITHMIC_TEST'&&typeof transporte?.suscribir!=='function')return {estado:'bloqueado por entorno',motivo:'Falta transporte Rithmic Test autorizado de solo lectura'};
  activo=true;const turno=generacion;
  if(tipo==='RITHMIC_TEST'){soltar=transporte.suscribir(copia(seleccion),e=>{if(turno===generacion)recibir(e);});await refrescarEstado();return {estado:'CONECTADO'};}
  if(tipo==='REPLAY_LOCAL'){cursor=0;reloj=0;return {estado:'REPLAY_LISTO'};}
  const esHL=tipo==='HYPERLIQUID_PUBLICO',coin=coinPorRaiz[s.simbolo];socket=crearSocket(esHL?'wss://api.hyperliquid.xyz/ws':url);
  socket.onopen=()=>{if(!activo||turno!==generacion)return;if(esHL)for(const type of ['trades','l2Book'])socket.send(JSON.stringify({method:'subscribe',subscription:{type,coin}}));else socket.send(JSON.stringify({type:'subscribe',symbol:s.simbolo}));};
  socket.onclose=()=>{if(turno!==generacion)return;activo=false;telemetria=null;notificar();};socket.onerror=()=>{if(turno!==generacion)return;telemetria=null;notificar();};
  socket.onmessage=ev=>{if(turno!==generacion||!activo)return;let m;try{m=JSON.parse(ev.data);}catch{return;}if(!esHL){recibir(m);return;}if(m.channel==='trades')for(const tr of Array.isArray(m.data)?m.data:[])if(tr.coin===coin)recibir({type:'trade',symbol:s.simbolo,contract:seleccion.contrato_vencimiento,price:+tr.px,size:+tr.sz,side:tr.side,time:+tr.time,recv:+tr.time});if(m.channel==='l2Book'&&m.data?.coin===coin&&Array.isArray(m.data.levels)){const par=a=>a.map(l=>[+l.px,+l.sz]);recibir({type:'book',symbol:s.simbolo,contract:seleccion.contrato_vencimiento,recv:+m.data.time,bids:par(m.data.levels[0]||[]),asks:par(m.data.levels[1]||[])});}};
  await refrescarEstado();return {estado:'CONECTANDO'};
 }
 return {get tipo(){return repeticion?'REPLAY_LOCAL':tipo;},conectar,desconectar,recibir,leer,refrescarEstado,niveles,suscribir(f){suscriptores.add(f);return()=>suscriptores.delete(f);},avanzar(t){if(tipo!=='REPLAY_LOCAL'||!finito(t)||t<reloj)throw Error('Reloj replay inválido');reloj=t;while(cursor<replay.length&&replay[cursor].recv<=t)recibir(replay[cursor++]);return leer();}};
}
