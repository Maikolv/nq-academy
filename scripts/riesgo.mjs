// Cálculo determinista de hipótesis del usuario. Nunca opera ni recomienda entradas.
import { INSTRUMENTOS } from './contratos.mjs';
export { INSTRUMENTOS } from './contratos.mjs';
export const PERFILES=Object.freeze({
  Tradeify25k:{nombre:'Tradeify 25k · plantilla editable',objetivo:1500,consistencia:.4,dll_activo:false,dll_limite:600,eod_drawdown:1000,limites:{MNQ:10,NQ:1,MES:10,ES:1}},
  LucidFlex25K:{nombre:'LucidFlex 25K · plantilla editable',objetivo:1500,consistencia:null,dll_activo:false,dll_limite:600,eod_drawdown:1000,limites:{MNQ:10,NQ:1,MES:10,ES:1}}
});
for(const i of Object.values(INSTRUMENTOS))Object.freeze(i);
for(const p of Object.values(PERFILES)){Object.freeze(p.limites);Object.freeze(p);}
const numero=x=>typeof x==='number'&&Number.isFinite(x),noNeg=(x,n)=>{if(!numero(x)||x<0)throw new Error(n+' debe ser un número >=0.');return x;};
const tickValido=(p,t)=>Math.abs(p/t-Math.round(p/t))<1e-7;
export const MODOS_BE=Object.freeze(['SIN_BE','1R_NETO','TP1_TOCA','QUIEBRE_ESTRUCTURAL_VELA_CERRADA']);
export const AVISO_ANTI_LAG='Anti-lag: el BE calculado no acredita ejecución ni protección; requiere feed sano. Antecedente de BE fallido: $505.64.';
export function calcularBE(e) {
  const s=INSTRUMENTOS[e.simbolo],dir=e.direccion==='largo'?1:e.direccion==='corto'?-1:0;
  if(!s||!dir||!numero(e.entrada)||e.entrada<=0)throw new Error('BE: contrato, dirección o entrada inválidos');
  const modo=e.be_modo==='QUIEBRE_ESTRUCTURAL'?'QUIEBRE_ESTRUCTURAL_VELA_CERRADA':e.be_modo||'SIN_BE';if(!MODOS_BE.includes(modo))throw new Error('Modo BE inválido');
  const costo=noNeg(e.comision_rt??0,'Comisión RT')+noNeg(e.slippage_usd??0,'Slippage USD');
  const pts_be=Math.ceil((costo/s.valor_punto)/s.tick-1e-9)*s.tick, be_neto=e.entrada+dir*pts_be;
  const evidencia=e.evento_hora_ms!=null&&numero(e.evento_hora_ms)&&numero(e.ahora_ms)&&e.evento_hora_ms<=e.ahora_ms;
  const unoR=numero(e.precio_actual)&&numero(e.riesgo_por_contrato)&&e.riesgo_por_contrato>0&&dir*(e.precio_actual-e.entrada)*s.valor_punto-costo>=e.riesgo_por_contrato;
  const activado=e.feed_sano===true&&evidencia&&(modo==='1R_NETO'?unoR:modo==='TP1_TOCA'?e.tp1_tocado===true:modo==='QUIEBRE_ESTRUCTURAL_VELA_CERRADA'?e.quiebre_estructural===true&&e.vela_cerrada===true:false);
  return {modo,pts_be,be_neto,activado,solo_lectura:true,advertencia:AVISO_ANTI_LAG};
}
export function progresoDiario(operaciones=[],sesiones=[]) {
  const unicas=[...new Map(operaciones.filter(o=>o&&o.id!=null&&o.cerrada===true).map(o=>[String(o.id),o])).values()],por_setup={};
  for(const o of unicas)if(o.setup)por_setup[o.setup]=(por_setup[o.setup]||0)+1;
  const etiquetadas=unicas.filter(o=>typeof o.en_plan==='boolean'),n_plan=etiquetadas.filter(o=>o.en_plan).length;
  const repMapa=new Map();for(const s of sesiones)if(s?.id!=null&&String(s.id).trim()&&s.modo==='repeticion'&&s.completa===true){const anterior=repMapa.get(String(s.id));if(!anterior||(s.t??0)>=(anterior.t??0))repMapa.set(String(s.id),s);}
  const rep=[...repMapa.values()],repEtiquetadas=rep.filter(s=>typeof s.en_plan==='boolean'),repPlan=repEtiquetadas.filter(s=>s.en_plan).length;
  return {operaciones:unicas.length,meta20:unicas.length>=20,meta30:unicas.length>=30,por_setup,setup20:Object.keys(por_setup).filter(k=>por_setup[k]>=20),sesiones_repeticion:rep.length,dentro_plan_pct:etiquetadas.length?100*n_plan/etiquetadas.length:null,meta_plan90:etiquetadas.length>0&&n_plan/etiquetadas.length>=.9,repeticiones_dentro_plan_pct:repEtiquetadas.length?100*repPlan/repEtiquetadas.length:null,meta_repeticion90:repEtiquetadas.length>0&&repPlan/repEtiquetadas.length>=.9};
}
export function calcularRiesgo(e={}) {
  let c=e.confluencia;
  if(e.clc){
    const q=e.clc,d=e.diario;
    if(!q.clc_completo||!['ZONA_CONDICIONAL_LARGA','ZONA_CONDICIONAL_CORTA'].includes(q.estado))return {estado:q.estado||'ESPERAR',contratos:0,bloqueado:true,motivo:q.motivo||'CLC incompleto'};
    const f=e.telemetria?.feed?.[e.simbolo],t=e.ahora_ms;
    if(![t,q.ahora_ms,f?.ultimo_tick_ms,f?.latencia_ms].every(numero)||t<q.ahora_ms||t-q.ahora_ms>5000||t<f.ultimo_tick_ms||t-f.ultimo_tick_ms>5000||f.latencia_ms<0||f.latencia_ms>5000||e.telemetria.corte_activo)return {estado:'BLOQUEADO_POR_FEED',contratos:0,bloqueado:true,motivo:'Anti-lag: /estado ausente, viejo o con corte',advertencia:AVISO_ANTI_LAG};
    if(d?.disponible!==true||!['entradas_hoy','perdidas_hoy'].every(k=>Number.isInteger(d[k])&&d[k]>=0))return {estado:'ESPERAR',contratos:0,bloqueado:true,motivo:'Falta diario de hoy'};
    c={estado:'ESCENARIO_CONFLUENTE',direccion_escenario:q.direccion_escenario,solo_simulacion:q.solo_simulacion};
  }
  if(!c||c.estado!=='ESCENARIO_CONFLUENTE'||c.veto)return {estado:'ESPERAR',contratos:0,bloqueado:true,motivo:c?.veto||'Confluencia insuficiente o no evaluada.',solo_simulacion:Boolean(c?.solo_simulacion)};
  const s=INSTRUMENTOS[e.simbolo];if(!s)throw new Error('Símbolo inválido.');
  if(!PERFILES[e.perfil||'Tradeify25k'])throw new Error('Perfil desconocido.');
  const perfil={...PERFILES[e.perfil||'Tradeify25k'],...e.perfil_config},dir=e.direccion==='largo'?1:e.direccion==='corto'?-1:0;
  const diario=e.diario||{},maxEntradas=e.max_entradas??3,maxPerdidas=e.max_perdidas??3;
  if(!Number.isInteger(maxEntradas)||maxEntradas<1||!Number.isInteger(maxPerdidas)||maxPerdidas<1)throw new Error('Límites diarios inválidos');
  if((diario.entradas_hoy??0)>=maxEntradas||(diario.perdidas_hoy??0)>=maxPerdidas||diario.dll_tocado||(perfil.dll_activo&&e.pnl_diario<=-perfil.dll_limite))return {estado:'BLOQUEADO_POR_REGLA_DIARIA',contratos:0,bloqueado:true,motivo:'Límite diario alcanzado'};
  if(!dir)throw new Error('Dirección de hipótesis inválida.');
  if(c.direccion_escenario!=null&&c.direccion_escenario!==dir)return {estado:'ESPERAR',contratos:0,bloqueado:true,motivo:'Hipótesis contraria al escenario evaluado.'};
  for(const k of ['entrada','sl_base','tp1','tp2'])if(!numero(e[k])||e[k]<=0)throw new Error('Precio inválido: '+k);
  for(const k of ['entrada','tp1','tp2'])if(!tickValido(e[k],s.tick))throw new Error(k+' debe coincidir con el tick 0.25.');
  const comision=noNeg(e.comision_rt??0,'Comisión RT'),desliz=noNeg(e.slippage_ticks??0,'Slippage')*s.valor_tick;
  const gammaNeg=e.regimen_gamma==='NEGATIVA',factor_regimen=(gammaNeg||e.noticia_macro_fuerte===true)?0.5:1;
  const buffer=(e.buffer_modo==='atr'?noNeg(e.atr,'ATR')*noNeg(e.mult_atr??1,'Multiplicador ATR'):e.buffer_modo==='ticks'||!e.buffer_modo?noNeg(e.buffer_ticks??0,'Buffer ticks')*s.tick:NaN)*(gammaNeg?2:1);
  if(!numero(buffer))throw new Error('Modo de buffer inválido.');
  const bruto=e.sl_base-dir*buffer,sl=(dir>0?Math.floor(bruto/s.tick+1e-9):Math.ceil(bruto/s.tick-1e-9))*s.tick;
  const fr=noNeg(e.front_run_ticks??0,'Front-run ticks');if(!Number.isInteger(fr))throw new Error('Front-run ticks debe ser entero');
  const tp1=e.tp1-dir*fr*s.tick,tp2=e.tp2-dir*fr*s.tick;
  if(dir*(e.entrada-e.sl_base)<=0||dir*(e.entrada-sl)<=0||dir*(tp1-e.entrada)<=0||dir*(tp2-tp1)<0||sl<=0)throw new Error('Geometría inválida: SL < Entrada < TP1 <= TP2 para largo, inversa para corto.');
  const sl_pts=Math.abs(e.entrada-sl),riesgo_por_contrato=sl_pts*s.valor_punto+comision+desliz;
  const pnl=e.pnl_diario??0;if(!numero(pnl))throw new Error('PnL diario inválido.');
  const dll_restante=perfil.dll_activo?Math.max(0,noNeg(perfil.dll_limite,'DLL')+Math.min(0,pnl)):Infinity;
  const dll_seguro=Math.max(0,dll_restante-noNeg(e.reserva_dll_usd??0,'Reserva DLL'));
  const eod_seguro=Math.max(0,noNeg(e.eod_buffer_usd,'Buffer EOD real')-noNeg(e.reserva_eod_usd??0,'Reserva EOD'));
  const maximo=Math.min(noNeg(e.riesgo_configurado,'Riesgo configurado')*factor_regimen,dll_seguro,eod_seguro);
  const limite=e.limite_contratos??perfil.limites?.[e.simbolo];if(!Number.isInteger(limite)||limite<0)throw new Error('Límite de contratos inválido.');
  let contratos=Math.min(limite,Math.max(0,Math.floor(Math.floor(maximo*100+1e-7)/Math.ceil(riesgo_por_contrato*100-1e-7))));
  const rr_neto_tp1=(dir*(tp1-e.entrada)*s.valor_punto-comision-desliz)/riesgo_por_contrato,rr_bloqueado=rr_neto_tp1<1.5-1e-12;
  if(rr_bloqueado)contratos=0;
  if(perfil.consistencia!=null&&(!numero(perfil.consistencia)||perfil.consistencia<0||perfil.consistencia>1))throw new Error('Consistencia debe estar entre 0 y 1.');
  const tope=e.tope_diario_consistencia??(perfil.consistencia!=null?noNeg(perfil.objetivo,'Objetivo')*noNeg(perfil.consistencia,'Consistencia'):null);
  const margen=tope==null?null:Math.max(0,noNeg(tope,'Tope de consistencia')-Math.max(0,pnl));
  const pts_max=contratos>0&&margen!=null?Math.floor(((margen/contratos)+comision)/s.valor_punto/s.tick+1e-9)*s.tick:null;
  const tp_max_diario=pts_max==null?null:e.entrada+dir*pts_max;
  const costos=(comision+desliz)*contratos;
  const objetivo=precio=>{const puntos=dir*(precio-e.entrada),bruto=puntos*s.valor_punto*contratos,neto=bruto-costos;return {precio,puntos,ticks:puntos/s.tick,usd_brutos:bruto,costos_totales:costos,usd_netos:neto,rr_neto:contratos?neto/(riesgo_por_contrato*contratos):null,rebasa_consistencia:tp_max_diario!=null&&dir*(precio-tp_max_diario)>1e-9};};
  const be=calcularBE({...e,slippage_usd:desliz,riesgo_por_contrato,feed_sano:e.clc?true:e.feed_sano===true});
  return {estado:rr_bloqueado?'NO_OPERABLE_RR_MENOR_1_5':contratos?'ESCENARIO_CALCULADO':'NO_OPERABLE_CON_ESTE_SL',bloqueado:rr_bloqueado,solo_simulacion:Boolean(c.solo_simulacion),simbolo:e.simbolo,direccion:e.direccion,entrada:e.entrada,sl_base:e.sl_base,sl_efectivo:sl,buffer_pts:buffer,sl_pts,sl_ticks:sl_pts/s.tick,valor_punto:s.valor_punto,valor_tick:s.valor_tick,comision_rt:comision,slippage_usd:desliz,riesgo_por_contrato,dll_activo:Boolean(perfil.dll_activo),dll_restante:numero(dll_restante)?dll_restante:null,eod_buffer_seguro:eod_seguro,riesgo_max_efectivo:maximo,factor_regimen,contratos,riesgo_total:contratos*riesgo_por_contrato,tp1:objetivo(tp1),tp2:objetivo(tp2),rr_neto_tp1,be,salida_anticipada_flujo:e.muro_roto===true||e.iceberg_sosten_roto===true,advertencia:AVISO_ANTI_LAG,tope_diario_consistencia:tope,margen_consistencia:margen,tp_max_diario,nota_tp_max:'Tope conservador tras comisión RT; el slippage reduce el neto estimado. No se añade dos veces.',perfil:perfil.nombre,promediar_en_perdida_habilitado:false};
}
