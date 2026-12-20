import {velasCerradas,tendencia,rsi,rsiSerie,bollinger,adxDmi,stochRsi,divergencia,signo} from './indicadores.mjs';
// Entrada pública del contrato de listas. El evaluador ponderado inferior queda para compatibilidad del laboratorio.
export {evaluarEscaner,resolverLado,semaforoLatencia,AVISO_ALERTAS,ESTADOS_ALERTAS} from './motor-alertas.mjs';
export {crearMotorAlertas,claveAlerta} from './despacho-alertas.mjs';
export const PESOS=Object.freeze([
  {id:'alineacion_mtf',familia:'sesgo_estructura',peso:15},{id:'ubicacion_niveles',familia:'sesgo_estructura',peso:10},
  {id:'adx_dmi',familia:'tendencia_volatilidad',peso:12},{id:'bollinger',familia:'tendencia_volatilidad',peso:8},
  {id:'rsi',familia:'momento_agotamiento',peso:9},{id:'stoch_rsi',familia:'momento_agotamiento',peso:6},
  {id:'divergencia_oscilador',familia:'divergencias',peso:9},{id:'divergencia_delta',familia:'divergencias',peso:6},
  {id:'presion_l2',familia:'microestructura_flujo',peso:8},{id:'delta_absorcion',familia:'microestructura_flujo',peso:7},
  {id:'icebergs',familia:'microestructura_flujo',peso:5},{id:'gamma',familia:'microestructura_flujo',peso:5}
].map(p=>Object.freeze(p)));
const ausente=()=>({disponible:false,estado_dir:0,calidad:0});
const factor=(d,q)=>({disponible:true,estado_dir:d,calidad:Math.max(0,Math.min(1,q))});
const numero=x=>typeof x==='number'&&Number.isFinite(x);
export function compuertaFeed(feed={},config={}) {
  const lag=config.latencia_max_ms??5000,silencio=config.silencio_max_ms??5000;
  if(!numero(lag)||!numero(silencio)||lag<0||silencio<0)return {bloqueado:true,motivo:'Límites de feed inválidos.'};
  if(!feed.disponible)return {bloqueado:true,motivo:'Feed no disponible: no se suponen ticks ni latencia.'};
  if(feed.corte_activo || feed.degradado || !numero(feed.latencia_ms) || !numero(feed.tiempo_sin_tick_ms) || feed.latencia_ms<0 || feed.tiempo_sin_tick_ms<0 || feed.latencia_ms>lag || feed.tiempo_sin_tick_ms>silencio)return {bloqueado:true,motivo:'Corte, latencia o silencio fuera del límite.'};
  return {bloqueado:false,motivo:feed.simulacion?'Feed manual de simulación; no acredita datos reales.':'Telemetría de solo lectura.'};
}
export function componentesDesdeVelas(entrada) {
  const v=Object.fromEntries(['1m','5m','15m','1h'].map(k=>[k,velasCerradas(entrada.velas?.[k],entrada.ahora_ms)]));
  const ts=Object.fromEntries(Object.entries(v).map(([k,b])=>[k,tendencia(b)])), gatillo=v[entrada.gatillo||'1m'],precios=gatillo.map(b=>b.c),adx=adxDmi(gatillo),bb=bollinger(precios),rs=[7,14,21].map(n=>rsi(precios,n)),st=stochRsi(precios);
  const c=Object.fromEntries(PESOS.map(x=>[x.id,ausente()]));
  const bias=ts['15m']&&ts['1h'] ? {m15:ts['15m'].direccion,h1:ts['1h'].direccion,disponible:true} : {disponible:false};
  if(Object.values(ts).every(Boolean)){const votos=Object.values(ts).map(t=>t.direccion),s=votos.reduce((a,b)=>a+b,0);c.alineacion_mtf=factor(signo(s),Math.abs(s)/4);}
  const {vwap,pdh,pdl}=entrada.niveles||{},px=precios.at(-1);
  if([vwap,pdh,pdl,px].every(numero)&&pdh>=pdl){const n=signo(px-vwap)+(px>pdh?1:px<pdl?-1:0);c.ubicacion_niveles=factor(signo(n),Math.abs(n)/2);}
  if(adx?.adx!=null)c.adx_dmi=factor(signo(adx.di_mas-adx.di_menos),Math.min(1,adx.adx/40));
  if(bb)c.bollinger=factor(signo(px-bb.media),Math.min(1,Math.abs(bb.porcentaje_b-.5)*2));
  if(rs.every(numero)){const votos=rs.map(x=>x>55?1:x<45?-1:0),s=votos.reduce((a,b)=>a+b,0);c.rsi=factor(signo(s),Math.abs(s)/3);}
  if(st)c.stoch_rsi=factor(st.direccion,Math.min(1,Math.abs(st.k-st.d)/20));
  const div=divergencia(gatillo,rsiSerie(precios));if(div)c.divergencia_oscilador=factor(div.direccion,div.calidad);
  return {componentes:c,sesgo:bias,indicadores:{rsi:rs,adx,bb,stoch_rsi:st},regimen:adx?.atr&&gatillo.at(-1)&&gatillo.at(-1).h-gatillo.at(-1).l>3*adx.atr?'movimiento_acelerado':numero(rs[1])&&(rs[1]>=85||rs[1]<=15)?'agotamiento':bb?.expansion?'expansion':adx?.adx>=25?'tendencia':'rango'};
}
export function evaluarConfluencia(entrada={}) {
  if(!numero(entrada.ahora_ms))throw new Error('Hora de evaluación requerida.');
  const derivado=entrada.velas?componentesDesdeVelas(entrada):{componentes:{},sesgo:{disponible:false},indicadores:{},regimen:'rango'};
  const componentes={...derivado.componentes,...entrada.componentes,...entrada.microestructura},ap=entrada.aprobaciones||{};
  if(!ap.fase6)componentes.icebergs=ausente();
  if(!(ap.fase3&&ap.fase7))componentes.gamma=ausente();
  const factores=PESOS.map(p=>{const c=componentes[p.id]||ausente();if(c.disponible!==true)return {...p,...ausente(),peso_efectivo:0};if(![-1,0,1].includes(c.estado_dir)||!numero(c.calidad)||c.calidad<0||c.calidad>1)throw new Error('Componente inválido: '+p.id);return {...p,...c};});
  const cobertura= factores.reduce((s,x)=>s+(x.disponible?x.peso:0),0);
  for(const f of factores){f.peso_efectivo=f.disponible&&cobertura?f.peso/cobertura*100:0;f.aporte=f.estado_dir*f.calidad*f.peso_efectivo;}
  const score=Math.max(-100,Math.min(100,Math.round(factores.reduce((s,x)=>s+x.aporte,0)*1e10)/1e10)),dir=signo(score);
  const familias=[...new Set(PESOS.map(x=>x.familia))].map(id=>{const fs=factores.filter(x=>x.familia===id&&x.disponible),peso=fs.reduce((s,x)=>s+x.peso,0),s=fs.reduce((a,x)=>a+x.peso*x.estado_dir*x.calidad,0);return {id,disponible:fs.length>0,estado_dir:signo(s),calidad:peso?Math.abs(s)/peso:0};});
  const alineadas=familias.filter(f=>f.disponible&&f.estado_dir===dir&&dir!==0&&f.calidad>=.5),sesgo=entrada.sesgo||derivado.sesgo;
  const mtfValido=sesgo.disponible===true&&[-1,0,1].includes(sesgo.m15)&&[-1,0,1].includes(sesgo.h1);
  const contradiccion=mtfValido&&((sesgo.m15*sesgo.h1<0)||(sesgo.m15*dir<0)||(sesgo.h1*dir<0));
  const faltante=[];if(cobertura<60)faltante.push('Cobertura menor al 60%.');if(alineadas.length<3)faltante.push('Faltan tres familias alineadas con calidad >=0.5.');if(!mtfValido)faltante.push('Sesgo 15m/1h no confirmado.');if(contradiccion)faltante.push('Contradicción MTF severa.');
  let estado=Math.abs(score)>=70&&!faltante.length?'ESCENARIO_CONFLUENTE':Math.abs(score)>=45?'ESCENARIO_EN_VIGILANCIA':'ESPERAR';if(contradiccion)estado='ESPERAR';
  const feed=compuertaFeed(entrada.feed,entrada.config),p=entrada.protecciones||{},regimen=entrada.regimen||derivado.regimen;
  const ventana=(p.noticias||[]).some(n=>numero(n.hora_ms)&&entrada.ahora_ms>=n.hora_ms-(n.antes_min??15)*60000&&entrada.ahora_ms<=n.hora_ms+(n.despues_min??15)*60000);
  const rsi14=derivado.indicadores.rsi?.[1],extremo=p.agotamiento_extremo===true||(numero(rsi14)&&((dir>0&&rsi14>=85)||(dir<0&&rsi14<=15)));
  const proteccion=p.noticia===true||ventana||regimen==='movimiento_acelerado'||extremo||p.sin_sesion===true||p.cierre_anticipado===true||p.calendario_desconocido===true;
  const veto=feed.bloqueado?'BLOQUEADO_POR_FEED':proteccion?'BLOQUEADO_POR_PROTECCION':null;
  return {estado:veto||estado,accion:veto?'ESPERAR':estado,score_direccional:score,cobertura_datos:cobertura,direccion_escenario:dir,regimen,familias,familias_alineadas:alineadas.length,confirmacion_faltante:faltante,factores,a_favor:factores.filter(x=>x.aporte*dir>0),en_contra:factores.filter(x=>x.aporte*dir<0),veto,motivo_veto:feed.bloqueado?feed.motivo:proteccion?'Protección de noticias, régimen, agotamiento o calendario.':null,solo_simulacion:entrada.feed?.simulacion===true,indicadores:derivado.indicadores};
}
