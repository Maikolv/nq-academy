// Cálculo determinista de hipótesis del usuario. Nunca opera ni recomienda entradas.
export const INSTRUMENTOS=Object.freeze({MNQ:{valor_punto:2,tick:.25,valor_tick:.5},NQ:{valor_punto:20,tick:.25,valor_tick:5}});
export const PERFILES=Object.freeze({
  Tradeify25k:{nombre:'Tradeify 25k · plantilla editable',objetivo:1500,consistencia:.4,dll_activo:false,dll_limite:600,eod_drawdown:1000,limites:{MNQ:10,NQ:1}},
  LucidFlex25K:{nombre:'LucidFlex 25K · plantilla editable',objetivo:1500,consistencia:null,dll_activo:false,dll_limite:600,eod_drawdown:1000,limites:{MNQ:10,NQ:1}}
});
for(const i of Object.values(INSTRUMENTOS))Object.freeze(i);
for(const p of Object.values(PERFILES)){Object.freeze(p.limites);Object.freeze(p);}
const numero=x=>typeof x==='number'&&Number.isFinite(x),noNeg=(x,n)=>{if(!numero(x)||x<0)throw new Error(n+' debe ser un número >=0.');return x;};
const tickValido=(p,t)=>Math.abs(p/t-Math.round(p/t))<1e-7;
export function calcularRiesgo(e={}) {
  const c=e.confluencia;
  if(!c||c.estado!=='ESCENARIO_CONFLUENTE'||c.veto)return {estado:'ESPERAR',contratos:0,bloqueado:true,motivo:c?.veto||'Confluencia insuficiente o no evaluada.',solo_simulacion:Boolean(c?.solo_simulacion)};
  const s=INSTRUMENTOS[e.simbolo];if(!s)throw new Error('Símbolo inválido.');
  if(!PERFILES[e.perfil||'Tradeify25k'])throw new Error('Perfil desconocido.');
  const perfil={...PERFILES[e.perfil||'Tradeify25k'],...e.perfil_config},dir=e.direccion==='largo'?1:e.direccion==='corto'?-1:0;
  if(!dir)throw new Error('Dirección de hipótesis inválida.');
  if(c.direccion_escenario!=null&&c.direccion_escenario!==dir)return {estado:'ESPERAR',contratos:0,bloqueado:true,motivo:'Hipótesis contraria al escenario evaluado.'};
  for(const k of ['entrada','sl_base','tp1','tp2'])if(!numero(e[k])||e[k]<=0)throw new Error('Precio inválido: '+k);
  for(const k of ['entrada','tp1','tp2'])if(!tickValido(e[k],s.tick))throw new Error(k+' debe coincidir con el tick 0.25.');
  const comision=noNeg(e.comision_rt??0,'Comisión RT'),desliz=noNeg(e.slippage_ticks??0,'Slippage')*s.valor_tick;
  const buffer=e.buffer_modo==='atr'?noNeg(e.atr,'ATR')*noNeg(e.mult_atr??1,'Multiplicador ATR'):e.buffer_modo==='ticks'||!e.buffer_modo?noNeg(e.buffer_ticks??0,'Buffer ticks')*s.tick:NaN;
  if(!numero(buffer))throw new Error('Modo de buffer inválido.');
  const bruto=e.sl_base-dir*buffer,sl=(dir>0?Math.floor(bruto/s.tick+1e-9):Math.ceil(bruto/s.tick-1e-9))*s.tick;
  if(dir*(e.entrada-e.sl_base)<=0||dir*(e.entrada-sl)<=0||dir*(e.tp1-e.entrada)<=0||dir*(e.tp2-e.tp1)<0||sl<=0)throw new Error('Geometría inválida: SL < Entrada < TP1 <= TP2 para largo, inversa para corto.');
  const sl_pts=Math.abs(e.entrada-sl),riesgo_por_contrato=sl_pts*s.valor_punto+comision+desliz;
  const pnl=e.pnl_diario??0;if(!numero(pnl))throw new Error('PnL diario inválido.');
  const dll_restante=perfil.dll_activo?Math.max(0,noNeg(perfil.dll_limite,'DLL')+Math.min(0,pnl)):Infinity;
  const dll_seguro=Math.max(0,dll_restante-noNeg(e.reserva_dll_usd??0,'Reserva DLL'));
  const eod_seguro=Math.max(0,noNeg(e.eod_buffer_usd,'Buffer EOD real')-noNeg(e.reserva_eod_usd??0,'Reserva EOD'));
  const maximo=Math.min(noNeg(e.riesgo_configurado,'Riesgo configurado'),dll_seguro,eod_seguro);
  const limite=e.limite_contratos??perfil.limites?.[e.simbolo];if(!Number.isInteger(limite)||limite<0)throw new Error('Límite de contratos inválido.');
  const contratos=Math.min(limite,Math.max(0,Math.floor(Math.floor(maximo*100+1e-7)/Math.ceil(riesgo_por_contrato*100-1e-7))));
  if(perfil.consistencia!=null&&(!numero(perfil.consistencia)||perfil.consistencia<0||perfil.consistencia>1))throw new Error('Consistencia debe estar entre 0 y 1.');
  const tope=e.tope_diario_consistencia??(perfil.consistencia!=null?noNeg(perfil.objetivo,'Objetivo')*noNeg(perfil.consistencia,'Consistencia'):null);
  const margen=tope==null?null:Math.max(0,noNeg(tope,'Tope de consistencia')-Math.max(0,pnl));
  const pts_max=contratos>0&&margen!=null?Math.floor(((margen/contratos)+comision)/s.valor_punto/s.tick+1e-9)*s.tick:null;
  const tp_max_diario=pts_max==null?null:e.entrada+dir*pts_max;
  const costos=(comision+desliz)*contratos;
  const objetivo=precio=>{const puntos=dir*(precio-e.entrada),bruto=puntos*s.valor_punto*contratos,neto=bruto-costos;return {precio,puntos,ticks:puntos/s.tick,usd_brutos:bruto,costos_totales:costos,usd_netos:neto,rr_neto:contratos?neto/(riesgo_por_contrato*contratos):null,rebasa_consistencia:tp_max_diario!=null&&dir*(precio-tp_max_diario)>1e-9};};
  return {estado:contratos?'ESCENARIO_CALCULADO':'NO_OPERABLE_CON_ESTE_SL',bloqueado:false,solo_simulacion:Boolean(c.solo_simulacion),simbolo:e.simbolo,direccion:e.direccion,entrada:e.entrada,sl_base:e.sl_base,sl_efectivo:sl,buffer_pts:buffer,sl_pts,sl_ticks:sl_pts/s.tick,valor_punto:s.valor_punto,valor_tick:s.valor_tick,comision_rt:comision,slippage_usd:desliz,riesgo_por_contrato,dll_activo:Boolean(perfil.dll_activo),dll_restante:numero(dll_restante)?dll_restante:null,eod_buffer_seguro:eod_seguro,riesgo_max_efectivo:maximo,contratos,riesgo_total:contratos*riesgo_por_contrato,tp1:objetivo(e.tp1),tp2:objetivo(e.tp2),tope_diario_consistencia:tope,margen_consistencia:margen,tp_max_diario,nota_tp_max:'Tope neto tras comisión RT; el slippage reduce el neto estimado. No se añade dos veces.',perfil:perfil.nombre,promediar_en_perdida_habilitado:false};
}
