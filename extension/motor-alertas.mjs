// Generado por scripts/build.mjs; editar solo scripts/motor-alertas.mjs.
// Motor determinista de las listas. Sin red, almacenamiento, cuentas ni órdenes.
import {INSTRUMENTOS} from './clc-motor.mjs';import {calcularRiesgo} from './clc-motor.mjs';import {evaluarReglas} from './reglas-alertas.mjs';import {sesionDia,fechaMexico} from './clc-motor.mjs';
import {evaluarCLC,PLAYBOOKS} from './clc-motor.mjs';
const finito=x=>typeof x==='number'&&Number.isFinite(x),positivo=x=>finito(x)&&x>0;
export const AVISO_ALERTAS='Alerta algorítmica de tus reglas · solo lectura · no ejecuta órdenes · sin garantía de acierto';
export const ESTADOS_ALERTAS=Object.freeze(['ALERTA: LARGO','ALERTA: CORTO','PREPARAR: LARGO','PREPARAR: CORTO','ESPERAR','NO_OPERABLE_RR_MENOR_1_5','NO_OPERABLE_CON_ESTE_SL','BLOQUEADO_POR_FEED','BLOQUEADO_POR_REGLA_DIARIA','BLOQUEADO_POR_PROTECCION','SIN_DATOS_CONTRATO','ALERTA_INVALIDADA']);
export function resolverLado(lista,sesgo,playbook){
 if(!lista?.id)return null;
 if(lista.objetivo==='arriba')return 'LARGO';if(lista.objetivo==='abajo')return 'CORTO';
 const normal=v=>v===1||v==='LARGO'?'LARGO':v===-1||v==='CORTO'?'CORTO':null;
 return normal(sesgo)||normal(playbook);
}
export function semaforoLatencia(telemetria,simbolo,ahora,config={}){
 const f=telemetria?.feed?.[simbolo],max=config.latencia_max_ms??5000,silencio=config.silencio_max_ms??5000,amarillo=config.latencia_aviso_ms??1500;
 if(!f||![ahora,f.ultimo_tick_ms,f.latencia_ms,max,silencio,amarillo].every(finito)||f.latencia_ms<0||max<=0||silencio<=0||amarillo<0||amarillo>max||f.ultimo_tick_ms>ahora||ahora-f.ultimo_tick_ms>silencio||f.latencia_ms>max||telemetria.corte_activo||f.degradado)return {color:'ROJO',advertencia:'BLOQUEADO_POR_FEED',latencia_ms:finito(f?.latencia_ms)?f.latencia_ms:null};
 return {color:f.latencia_ms>=amarillo?'AMARILLO':'VERDE',advertencia:f.latencia_ms>=amarillo?'PRECAUCION_LATENCIA':null,latencia_ms:f.latencia_ms};
}
export function evaluarEscaner(e={}){
 const t=e.ahora_ms,spec=INSTRUMENTOS[e.simbolo],lista=e.lista,datos=e.datos||{},cfg=e.config||{},r={...e.riesgo},f=e.telemetria?.feed?.[e.simbolo];
 r.riesgo_configurado??=r.riesgo_por_op_configurado;
 const base={estado:'ESPERAR',aviso:AVISO_ALERTAS,solo_lectura:true,datos_sinteticos:e.datos_sinteticos===true,simbolo:e.simbolo||null,contrato_vencimiento:e.contrato_vencimiento||null,lista:lista?.id??null,objetivo:lista?.objetivo??null,lado:null,nivel:null,sl:null,tp1:null,tp2:null,be_neto:null,contratos:0,grado:null,reglas_ok:[],reglas_faltantes:[],reglas_sin_dato:[],timestamp_ms:finito(t)?t:null};
 const salir=(estado,motivo,extra={})=>({...base,estado,motivo,...extra});
 if(!spec||!f||!finito(f.ultimo_tick_ms))return salir('SIN_DATOS_CONTRATO','sin datos de '+(e.simbolo||'contrato'));
 const semaforo=semaforoLatencia(e.telemetria,e.simbolo,t,cfg);base.semaforo=semaforo;base.latencia_ms=semaforo.latencia_ms;
 if(semaforo.color==='ROJO')return salir('BLOQUEADO_POR_FEED','Feed sin ticks recientes, latencia no válida o corte');
 const c=/^(MNQ|NQ|MES|ES)[FGHJKMNQUVXZ]\d{1,4}$/.exec(e.contrato_vencimiento||'');
 if(!c||c[1]!==e.simbolo||datos.contrato_vencimiento&&datos.contrato_vencimiento!==e.contrato_vencimiento)return salir('SIN_DATOS_CONTRATO','sin datos del vencimiento concreto de '+e.simbolo);
 if(e.contrato_confirmado===false)return salir('SIN_DATOS_CONTRATO','Confirma el vencimiento recibido antes de habilitar avisos');
 if(Object.hasOwn(f,'contrato_vencimiento')&&(f.contrato_vencimiento!==e.contrato_vencimiento||!vencimientoRecibido(e.telemetria,e.simbolo,t)))return salir('SIN_DATOS_CONTRATO','El vencimiento recibido cambió o no está acreditado; confirma el contrato actual');
 if(datos.tipo_flujo==='ESTIMADO_OHLC')return salir('ESPERAR','ESTIMADO_OHLC no acredita una alerta');
 if(!['REAL_CINTA_L2','REAL_CINTA','REAL_LIBRO'].includes(datos.tipo_flujo))return salir('ESPERAR','Falta fuente real identificada');
 const sesion=sesionDia(fechaMexico(t));
 if(sesion.sin_sesion||!sesion.calendario_validado||t<sesion.inicio_ms||t>=sesion.cierre_ms||e.protecciones?.noticia_bloqueante===true||e.protecciones?.movimiento_acelerado===true)return salir('BLOQUEADO_POR_PROTECCION','Fuera de sesión NY, calendario no validado o protección activa');
 const d=e.diario;
 if(d?.disponible!==true||!finito(d.pnl_diario)||!['entradas_hoy','perdidas_hoy'].every(k=>Number.isInteger(d[k])&&d[k]>=0))return salir('ESPERAR','Falta diario de hoy con resultados conocidos');
 if(d.dll_tocado||d.entradas_hoy>=(cfg.max_entradas??3)||d.perdidas_hoy>=(cfg.max_perdidas??3))return salir('BLOQUEADO_POR_REGLA_DIARIA','Límite diario alcanzado');
 if(!lista?.id||!Array.isArray(lista.reglas)||!lista.reglas.length)return salir('ESPERAR','Falta una lista de reglas del usuario');
 if(!['arriba','abajo'].includes(lista.objetivo))return salir('ESPERAR','Selecciona objetivo arriba/abajo al guardar la lista');
 const lado=resolverLado(lista,e.sesgo_mtf,e.playbook_lado),dir=lado==='LARGO'?1:-1,nivel=lista.nivel??r.entrada;
 Object.assign(base,evaluarReglas(lista.reglas,datos,e.aprobaciones,t),{lado,nivel:positivo(nivel)?nivel:null});
 const obligatorias=base.detalle.filter(x=>x.obligatoria),sinDato=obligatorias.filter(x=>x.estado==='SIN_DATO'),faltantes=obligatorias.filter(x=>x.estado==='NO_CUMPLE');
 if(sinDato.length)return salir('ESPERAR','Faltan datos requeridos: '+sinDato.map(x=>x.id).join(', '));
 if(lista.playbook){
  if(!Object.hasOwn(PLAYBOOKS,lista.playbook))return salir('ESPERAR','Playbook no reconocido');
  const q=evaluarCLC({...e.observaciones_clc,simbolo:e.simbolo,ahora_ms:t,precio:datos.precio,feed:{...f,disponible:true,corte_activo:e.telemetria.corte_activo},diario:d,aprobaciones:e.aprobaciones,config:cfg});
  const p=q.playbooks?.[lista.playbook];
  if(!p?.disponible){base.reglas_sin_dato.push('PLAYBOOK:'+lista.playbook);return salir('ESPERAR','Falta evidencia real/autorización del playbook');}
  if(!p.completo||q.direccion_escenario!==dir){base.reglas_faltantes.push(...p.checklist.filter(x=>!x.cumple).map(x=>'PLAYBOOK:'+x.id));return salir('ESPERAR','Playbook incompleto o reacción contraria al objetivo de la lista');}
  base.playbook=lista.playbook;
 }
 if(!positivo(datos.precio)||!positivo(nivel)||Math.abs(nivel/spec.tick-Math.round(nivel/spec.tick))>1e-7)return salir('ESPERAR','Falta precio real o nivel exacto de la lista');
 Object.assign(base,{entrada_exacta:nivel,zona_min:lista.zona_min??nivel,zona_max:lista.zona_max??nivel,distancia_pts:Math.abs(datos.precio-nivel),distancia_ticks:Math.abs(datos.precio-nivel)/spec.tick});
 if(!positivo(base.zona_min)||!positivo(base.zona_max)||base.zona_min>nivel||base.zona_max<nivel)return salir('ESPERAR','Zona de la lista inválida');
 if(faltantes.length&&(faltantes.length!==1||!faltantes[0].gatillo))return salir('ESPERAR','Condiciones pendientes: '+faltantes.map(x=>x.id).join(', '));
 if(!['sl_base','tp1','tp2'].every(k=>positivo(r[k]))||!['comision_rt','riesgo_configurado'].every(k=>finito(r[k])&&r[k]>=0)||!Number.isInteger(r.limite_contratos)||r.limite_contratos<0||!finito(r.slippage_usd)&&!finito(r.slippage_ticks))return salir('ESPERAR','Completa SL, TP1/TP2, costos, presupuesto y límite propios');
 let riesgo;try{
  riesgo=calcularRiesgo({...r,dll_diaria:r.dll_diaria??200,entrada:nivel,simbolo:e.simbolo,direccion:dir===1?'largo':'corto',slippage_ticks:finito(r.slippage_usd)?r.slippage_usd/spec.valor_tick:r.slippage_ticks,confluencia:{estado:'ESCENARIO_CONFLUENTE',direccion_escenario:dir,solo_simulacion:base.datos_sinteticos},diario:d,pnl_diario:d.pnl_diario,feed_sano:true,ahora_ms:t});
 }catch(error){return salir('ESPERAR',error.message);}
 for(const k of ['dll_diaria','dll_restante','tabla_contratos','micro_equivalente','pct_dll','riesgo_op_max','riesgo_max_efectivo','factor_regimen','sl_base','buffer_pts','sl_pts','valor_punto','valor_tick','tp_max_diario','riesgo_restante_indices'])base[k]=riesgo[k]??null;
 Object.assign(base,{sl:riesgo.sl_efectivo??null,sl_efectivo:riesgo.sl_efectivo??null,tp1:riesgo.tp1?.precio??null,tp2:riesgo.tp2?.precio??null,be_neto:riesgo.be?.be_neto??null,contratos:riesgo.contratos??0,rr_neto_tp1:riesgo.rr_neto_tp1??null,rr_neto_tp2:finito(riesgo.sl_efectivo)?(dir*(riesgo.tp2.precio-nivel)*spec.valor_punto-riesgo.comision_rt-riesgo.slippage_usd)/riesgo.riesgo_por_contrato:null,riesgo_por_contrato:riesgo.riesgo_por_contrato??null,riesgo_total:riesgo.riesgo_total??0,riesgo_usd_neto:riesgo.riesgo_total??0,comision_rt:riesgo.comision_rt??null,slippage_usd:riesgo.slippage_usd??null,be_modo:riesgo.be?.modo??null});
 if(riesgo.estado!=='ESCENARIO_CALCULADO')return salir(riesgo.estado,riesgo.estado==='NO_OPERABLE_RR_MENOR_1_5'?'R:R neto menor de 1.5':riesgo.motivo||'Presupuesto o SL no permite un contrato');
 if(dir*(datos.precio-base.sl)<=0||dir*(datos.precio-base.tp1)>=0)return salir('ESPERAR','SL efectivo o TP1 ya tocado antes de la reacción',{invalidada:true});
 if(Math.abs(datos.precio-nivel)>=10)return salir('ESPERAR','El nivel está a 10 puntos o más; no se persigue una entrada corrida');
 const opcionales=base.detalle.filter(x=>!x.obligatoria);base.grado=opcionales.length&&opcionales.every(x=>x.estado==='CUMPLE')?'A+':opcionales.some(x=>x.estado==='SIN_DATO')?'B':'A';
 const ttl=cfg.ttl_seg??60,confirmacion=cfg.confirmacion_seg??3;
 if(!positivo(ttl)||!finito(confirmacion)||confirmacion<0)return salir('ESPERAR','TTL o confirmación no válidos');
 base.expira_ms=t+ttl*1000;
 const distancia=cfg.distancia_alerta_ticks??8;
 if(!finito(distancia)||distancia<0)return salir('ESPERAR','Distancia al nivel no válida');
 if(Math.abs(datos.precio-nivel)>distancia*spec.tick)return salir('PREPARAR: '+lado,'Falta volver a la tolerancia del nivel',{condicion_pendiente:'RETORNO_AL_NIVEL'});
 const cierreValido=e.vela_confirmada===true&&finito(e.vela_cierre_ms)&&e.vela_cierre_ms<=t&&t-e.vela_cierre_ms<=(cfg.edad_max_cierre_ms??5000)&&e.vela_cierre_ms>=(e.confirmacion_desde_ms??t-5000);
 const confirmada=confirmacion===0||finito(e.confirmacion_desde_ms)&&e.confirmacion_desde_ms<=t&&t-e.confirmacion_desde_ms>=confirmacion*1000||cierreValido;
 if(faltantes.length||!confirmada)return salir('PREPARAR: '+lado,faltantes.length?'Falta el gatillo '+faltantes[0].id:'Falta confirmación temporal o cierre de vela',{condicion_pendiente:faltantes[0]?.id||'CONFIRMACION_TEMPORAL'});
 return salir('ALERTA: '+lado,'Las condiciones de la lista están confirmadas');
}
// Frontera pública: nunca deriva dirección de precio, delta, MTF o un registro sin objetivo.
export const direccionObjetivo=objetivo=>objetivo==='arriba'?'LONG':objetivo==='abajo'?'SHORT':null;
export const normalizarLado=lado=>['LONG','LARGO','long'].includes(lado)?'LONG':['SHORT','CORTO','short'].includes(lado)?'SHORT':null;
export function vencimientoRecibido(telemetria,simbolo,ahora){
 if(!['NQ','MNQ','ES','MES'].includes(simbolo))return null;
 const f=telemetria?.feed?.[simbolo],m=/^(NQ|MNQ|ES|MES)[FGHJKMNQUVXZ]\d{1,4}$/.exec(f?.contrato_vencimiento||''),t=f?.vencimiento_recibido_ms??f?.ultimo_evento_ms??f?.ultimo_tick_ms;
 return m?.[1]===simbolo&&f.provisional!==true&&finito(ahora)&&finito(t)&&t>0&&t<=ahora&&ahora-t<=5000?{contrato_vencimiento:m[0],recibido_ms:t}:null;
}
export function presentarAlerta(q={},ahora=q.timestamp_ms){
 const lado=direccionObjetivo(q.objetivo),flecha=lado==='LONG'?'↑':lado==='SHORT'?'↓':'',m=/^(MNQ|NQ|MES|ES)[FGHJKMNQUVXZ]\d{1,4}$/.exec(q.contrato_vencimiento||''),valido=m?.[1]===q.simbolo&&q.provisional!==true;
 let estado=String(q.estado||'ESPERAR').split(':')[0];if(!ESTADOS_ALERTAS.some(s=>s.split(':')[0]===estado))estado='ESPERAR';
 if(!valido)estado='SIN_DATOS_CONTRATO';else if(!lado&&['ALERTA','PREPARAR'].includes(estado))estado='ESPERAR';
 const identidad=valido?q.contrato_vencimiento:(q.simbolo||'Contrato')+' (sin vencimiento)',direccion=lado?lado+' '+flecha:'SIN DIRECCIÓN · elige arriba o abajo';
 const campos='simbolo lista objetivo contrato_vencimiento entrada_exacta zona_min zona_max distancia_pts distancia_ticks sl_base sl_efectivo buffer_pts factor_regimen sl_pts tp1 tp2 rr_neto_tp1 rr_neto_tp2 tp_max_diario be_neto be_modo contratos grado riesgo_por_contrato riesgo_usd_neto pct_dll dll_diaria dll_restante riesgo_op_max riesgo_max_efectivo riesgo_restante_indices tabla_contratos micro_equivalente comision_rt slippage_usd valor_punto valor_tick reglas_ok reglas_faltantes reglas_sin_dato motivo timestamp_ms expira_ms id_alerta dedup_key fuente datos_sinteticos solo_lectura latencia_ms invalidacion_motivo salida_anticipada_flujo'.split(' ');
 const p=Object.fromEntries(campos.filter(k=>q[k]!==undefined).map(k=>[k,q[k]]));
 return {...p,estado,lado,flecha,direccion,contrato_vencimiento:valido?q.contrato_vencimiento:null,titulo:`${estado} · ${direccion} · lista ${q.lista||'—'} · ${identidad}`,nivel:q.nivel??q.entrada_exacta??null,entrada:q.entrada_exacta??q.nivel??null,sl:q.sl_efectivo??q.sl??null,sl_efectivo:q.sl_efectivo??q.sl??null,contratos:['ALERTA','PREPARAR','ALERTA_INVALIDADA'].includes(estado)?q.contratos||0:0,ttl_seg:finito(q.expira_ms)&&finito(ahora)?Math.max(0,Math.ceil((q.expira_ms-ahora)/1000)):null,advertencia_be:q.semaforo?.color==='AMARILLO'?'PRECAUCION_LATENCIA · el BE calculado no garantiza cobertura de costos':null,aviso:AVISO_ALERTAS,solo_lectura:true};
}
