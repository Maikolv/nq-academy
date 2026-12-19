// Comparación OFFLINE explícita. Sin red, cuentas, órdenes, Supabase ni activación en vivo.
import {INSTRUMENTOS,calcularBE,MODOS_BE} from '../scripts/riesgo.mjs';
const finito=x=>typeof x==='number'&&Number.isFinite(x),sum=a=>a.reduce((s,x)=>s+x,0),media=a=>a.length?sum(a)/a.length:0;
const p95=a=>a.length?[...a].sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1]:0;
const relojNY=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const ny=t=>{const p=relojNY.format(new Date(t)).split(':');return +p[0]*60+ +p[1];};
const vacio=()=>({ops_iniciales:0,ops_a1:0,ops_a2:0,tasa_activacion_a1:0,tasa_activacion_a2:0,tiempo_cierre_ciclo_min:{promedio:0,p95:0,maximo:0},distancia_adicionales_pts:{promedio_a1:null,promedio_a2:null},mae_pts:{promedio:0,peor:0},mfe_pts:{promedio:0,maximo:0},drawdown_max_intradia_usd:0,drawdown_max_eod_usd:0,exposicion_max_contratos:0,exposicion_acumulada_ct_min:0,violaciones_fondeo:{dll:0,eod:0,consistencia:0,tasa_total:0},win_rate:0,pnl_neto_usd:0,costos_totales_usd:0,expectancy_usd_neta:0,profit_factor_neto:null,sharpe_diario:0});
function estadisticas(filas,diarios=[]) {
 const r=vacio();if(!filas.length)return r;const n=filas.length,tiempos=filas.map(x=>(x.fin-x.inicio)/60000),netos=filas.map(x=>x.neto),gan=sum(netos.filter(x=>x>0)),per=-sum(netos.filter(x=>x<0));
 Object.assign(r,{ops_iniciales:n,ops_a1:sum(filas.map(x=>x.adicionales>=1?1:0)),ops_a2:sum(filas.map(x=>x.adicionales>=2?1:0)),tiempo_cierre_ciclo_min:{promedio:media(tiempos),p95:p95(tiempos),maximo:Math.max(...tiempos)},mae_pts:{promedio:media(filas.map(x=>x.mae)),peor:Math.max(...filas.map(x=>x.mae))},mfe_pts:{promedio:media(filas.map(x=>x.mfe)),maximo:Math.max(...filas.map(x=>x.mfe))},exposicion_max_contratos:Math.max(...filas.map(x=>x.max_contratos)),exposicion_acumulada_ct_min:sum(filas.map(x=>x.exposicion)),win_rate:netos.filter(x=>x>0).length/n,pnl_neto_usd:sum(netos),costos_totales_usd:sum(filas.map(x=>x.costos)),expectancy_usd_neta:media(netos),profit_factor_neto:per>0?gan/per:null});
 r.tasa_activacion_a1=r.ops_a1/n;r.tasa_activacion_a2=r.ops_a2/n;
 const a1=filas.filter(x=>x.distancias[0]!=null).map(x=>x.distancias[0]),a2=filas.filter(x=>x.distancias[1]!=null).map(x=>x.distancias[1]);r.distancia_adicionales_pts={promedio_a1:a1.length?media(a1):null,promedio_a2:a2.length?media(a2):null};
 let pico=0,equity=0;for(const d of diarios){equity+=d.neto;pico=Math.max(pico,equity);r.drawdown_max_eod_usd=Math.max(r.drawdown_max_eod_usd,pico-equity);r.drawdown_max_intradia_usd=Math.max(r.drawdown_max_intradia_usd,d.dd);for(const k of['dll','eod','consistencia'])r.violaciones_fondeo[k]+=Number(d.violaciones[k]);}
 r.violaciones_fondeo.tasa_total=diarios.length?diarios.filter(d=>Object.values(d.violaciones).some(Boolean)).length/diarios.length:0;
 const ds=diarios.map(x=>x.neto),m=media(ds),sd=ds.length>1?Math.sqrt(sum(ds.map(x=>(x-m)**2))/(ds.length-1)):0;r.sharpe_diario=sd?m/sd:0;return r;
}
export function evaluarVeredicto(r,config={}) {
 const fallidas=[],ventajas=[],insuf=[];const a=r.estrategias.entrada_unica,b=r.estrategias.ciclo_a1_a2,c=r.configuracion;
 const limiteTiempo=config.limite_p95_min??60,minRegimen=config.min_ops_regimen??5;
 if(!finito(limiteTiempo)||limiteTiempo<=0||!Number.isInteger(minRegimen)||minRegimen<1)insuf.push('Límites de duración o muestra inválidos.');
 if(!Number.isInteger(r.meta.dias_completos)||!Number.isInteger(r.meta.n_ops_diario))insuf.push('Conteos de evidencia inválidos.');
 if(r.meta.dias_completos<3)insuf.push('Faltan 3 días COMPLETA únicos.');if(r.meta.n_ops_diario<30)insuf.push('Faltan 30 operaciones cerradas únicas del diario.');
 for(const nombre of['entrada_unica','ciclo_a1_a2'])if(!r.estrategias[nombre].ops_iniciales)insuf.push('No hay ciclos cerrados en '+nombre+'.');
 if(a.violaciones_fondeo.dll||a.violaciones_fondeo.eod||b.violaciones_fondeo.dll||b.violaciones_fondeo.eod)fallidas.push('Violación DLL o EOD en alguna estrategia.');
 if(b.drawdown_max_eod_usd>a.drawdown_max_eod_usd*1.10)fallidas.push('Drawdown EOD del ciclo supera el 110% de entrada única.');
 if(c.dll_usd!=null&&b.drawdown_max_intradia_usd>.8*c.dll_usd)fallidas.push('Drawdown intradía supera el 80% del DLL activo.');
 if(a.exposicion_max_contratos>c.limite_contratos||b.exposicion_max_contratos>c.limite_contratos)fallidas.push('Exposición excede el perfil.');
 if(b.violaciones_fondeo.consistencia>a.violaciones_fondeo.consistencia)fallidas.push('Más días sobre el tope de consistencia.');
 if(!(a.expectancy_usd_neta>0?b.expectancy_usd_neta>=a.expectancy_usd_neta*1.10:b.expectancy_usd_neta>0))ventajas.push('Expectativa neta insuficiente.');
 if(!finito(a.profit_factor_neto)||!finito(b.profit_factor_neto))insuf.push('Profit factor no estimable sin pérdidas observadas.');else if(b.profit_factor_neto<Math.max(1.25,a.profit_factor_neto))ventajas.push('Profit factor neto insuficiente.');
 if(b.sharpe_diario<a.sharpe_diario)ventajas.push('Sharpe diario inferior.');
 if(b.tiempo_cierre_ciclo_min.p95>limiteTiempo)ventajas.push('p95 de cierre fuera del límite operativo.');
 if((r.cierres_fuera_de_sesion??0)>0)fallidas.push('No cerró plano antes del fin de sesión NY.');
 for(const k of['alcista','bajista','lateral']){const d=r.desglose_regimen[k];if(!d||d.entrada_unica.ops_iniciales<1||d.ciclo_a1_a2.ops_iniciales<1||d.entrada_unica.ops_iniciales<minRegimen||d.ciclo_a1_a2.ops_iniciales<minRegimen)insuf.push('Muestra insuficiente en régimen '+k+'.');else if(d.ciclo_a1_a2.expectancy_usd_neta<0||d.ciclo_a1_a2.expectancy_usd_neta<.5*Math.max(0,d.entrada_unica.expectancy_usd_neta))ventajas.push('Colapso de expectativa en régimen '+k+'.');}
 return {estado:insuf.length?'DATOS_INSUFICIENTES':fallidas.length||ventajas.length?'RECHAZADA_MANTENER_ENTRADA_UNICA':'CANDIDATA_PARA_REVISION_OOS',compuertas_fallidas:[...insuf,...fallidas],ventajas_netas_fallidas:ventajas,requiere_si_del_usuario:true};
}
function simular(sesiones,cfg,adicionales) {
 const filas=[],diarios=[];let equity=0,picoEod=0,fuera=0;const costo=cfg.comision_rt_usd+cfg.slippage_ticks*cfg.valor_tick;
 for(const s of sesiones){let abierta=null,realizado=0,pico=0,dd=0,anterior=null;const violaciones={dll:false,eod:false,consistencia:false};
  const marcar=precio=>{const flotante=abierta?sum(abierta.lotes.map(l=>l.q*((precio-l.precio)*abierta.dir*cfg.valor_punto-costo))):0,actual=realizado+flotante;pico=Math.max(pico,actual);dd=Math.max(dd,pico-actual);if(cfg.dll_usd!=null&&actual<=-cfg.dll_usd)violaciones.dll=true;if(equity+actual<=picoEod-cfg.eod_drawdown_usd)violaciones.eod=true;};
  const cerrar=(cantidad,precio,t)=>{let quedan=cantidad;for(const l of abierta.lotes){const q=Math.min(quedan,l.q);if(!q)continue;const bruto=q*(precio-l.precio)*abierta.dir*cfg.valor_punto,fee=q*costo;abierta.neto+=bruto-fee;abierta.costos+=fee;realizado+=bruto-fee;l.q-=q;quedan-=q;}abierta.lotes=abierta.lotes.filter(l=>l.q>0);if(!abierta.lotes.length){abierta.fin=t;if(ny(t)>=960)fuera++;filas.push(abierta);abierta=null;}};
  for(const e of s.eventos){if(!finito(e.t)||!finito(e.precio)||e.precio<=0)continue;if(anterior&&e.t<anterior.t)throw new Error('Eventos fuera de orden.');
   const minuto=ny(e.t);if(minuto<570)continue;if(minuto>=960){if(abierta&&anterior)cerrar(sum(abierta.lotes.map(l=>l.q)),anterior.precio,anterior.t);break;}
   if(abierta){const dt=anterior?Math.max(0,e.t-anterior.t)/60000:0,q=sum(abierta.lotes.map(l=>l.q));abierta.exposicion+=q*dt;const fav=abierta.dir*(e.precio-abierta.precio_inicial);abierta.mfe=Math.max(abierta.mfe,fav);abierta.mae=Math.max(abierta.mae,-fav);marcar(e.precio);
    if(minuto>=959||abierta.dir*(e.precio-abierta.sl)<=0)cerrar(q,e.precio,e.t);
    else {
      if(!abierta.tp1_hecho&&abierta.dir*(e.precio-abierta.tp1)>=0){abierta.tp1_hecho=true;cerrar(Math.max(1,Math.floor(q/2)),abierta.tp1,e.t);}
      if(abierta&&abierta.dir*(e.precio-abierta.tp2)>=0)cerrar(sum(abierta.lotes.map(l=>l.q)),abierta.tp2,e.t);
      if(abierta&&cfg.be_modo!=='SIN_BE'){
        const cantidad=sum(abierta.lotes.map(l=>l.q)),promedio=sum(abierta.lotes.map(l=>l.precio*l.q))/cantidad;
        const be=calcularBE({simbolo:cfg.simbolo,direccion:abierta.dir>0?'largo':'corto',entrada:promedio,be_modo:cfg.be_modo,comision_rt:cfg.comision_rt_usd,slippage_usd:cfg.slippage_ticks*cfg.valor_tick,precio_actual:e.precio,riesgo_por_contrato:Math.abs(promedio-abierta.sl_base)*cfg.valor_punto+costo,ahora_ms:e.t,evento_hora_ms:e.t,feed_sano:e.feed_ok===true,quiebre_estructural:e.quiebre_estructural===true,vela_cerrada:e.vela_cerrada===true,tp1_tocado:abierta.tp1_hecho});
        if(be.activado){abierta.sl=abierta.dir>0?Math.max(abierta.sl,be.be_neto):Math.min(abierta.sl,be.be_neto);abierta.be_activado=true;}
      }
    }
    if(abierta&&adicionales&&!abierta.be_activado&&abierta.adicionales<2&&!abierta.tp1_hecho&&e.contexto_mtf===abierta.dir&&e.agotamiento===true&&e.feed_ok===true&&e.proteccion!==true){const ultimo=abierta.lotes.at(-1).precio,distancia=abierta.dir*(ultimo-e.precio),minima=Math.max(cfg.distancia_min_pts,finito(e.atr)?e.atr*cfg.mult_atr:Infinity),nuevo=q+cfg.cantidad_adicional;const riesgo=sum(abierta.lotes.map(l=>l.q*(Math.abs(l.precio-abierta.sl)*cfg.valor_punto+costo)))+cfg.cantidad_adicional*(Math.abs(e.precio-abierta.sl)*cfg.valor_punto+costo),presupuesto=Math.min(cfg.riesgo_ciclo_usd,cfg.dll_usd==null?Infinity:Math.max(0,cfg.dll_usd+Math.min(0,realizado)),Math.max(0,cfg.eod_drawdown_usd+equity-picoEod));if(distancia>=minima&&nuevo<=cfg.limite_contratos&&riesgo<=presupuesto){abierta.lotes.push({q:cfg.cantidad_adicional,precio:e.precio});abierta.distancias.push(distancia);abierta.adicionales++;abierta.max_contratos=Math.max(abierta.max_contratos,nuevo);marcar(e.precio);}}
   }
   if(!abierta&&e.senal_inicio&&e.feed_ok===true&&e.proteccion!==true&&minuto<959){const z=e.senal_inicio;if(![1,-1].includes(z.dir)||![z.sl,z.tp1,z.tp2].every(finito)||z.dir*(e.precio-z.sl)<=0||z.dir*(z.tp1-e.precio)<=0||z.dir*(z.tp2-z.tp1)<0)throw new Error('Señal offline con geometría inválida.');const riesgo=cfg.cantidad_inicial*(Math.abs(e.precio-z.sl)*cfg.valor_punto+costo),budget=Math.min(cfg.riesgo_ciclo_usd,cfg.dll_usd==null?Infinity:Math.max(0,cfg.dll_usd+Math.min(0,realizado)),Math.max(0,cfg.eod_drawdown_usd+equity-picoEod));if(cfg.cantidad_inicial<=cfg.limite_contratos&&riesgo<=budget){abierta={dia:s.dia,inicio:e.t,fin:null,precio_inicial:e.precio,dir:z.dir,sl:z.sl,sl_base:z.sl,tp1:z.tp1,tp2:z.tp2,tp1_hecho:false,lotes:[{q:cfg.cantidad_inicial,precio:e.precio}],adicionales:0,distancias:[],neto:0,costos:0,mae:0,mfe:0,max_contratos:cfg.cantidad_inicial,exposicion:0,regimen:e.regimen||'desconocido',franja:minuto<660?'09:30–11:00':minuto<780?'11:00–13:00':'13:00–16:00'};marcar(e.precio);}}
   anterior=e;
  }
  if(abierta&&anterior){cerrar(sum(abierta.lotes.map(l=>l.q)),anterior.precio,anterior.t);fuera++;} // cierre sin tick de fin no acredita cumplir el corte programado
  if(cfg.tope_consistencia_usd!=null&&realizado>cfg.tope_consistencia_usd)violaciones.consistencia=true;
  diarios.push({dia:s.dia,neto:realizado,dd,violaciones});equity+=realizado;picoEod=Math.max(picoEod,equity);
 }return {filas,diarios,fuera};
}
export function compararCiclos({sesiones=[],diario=[],configuracion={},perfil='Tradeify25k',fecha_ejecucion=new Date().toISOString(),es_fuera_de_muestra=false}={}) {
 const simbolo=configuracion.simbolo||'MNQ',inst=INSTRUMENTOS[simbolo];if(!inst||!['Tradeify25k','LucidFlex25K'].includes(perfil))throw new Error('Símbolo o perfil inválido.');
 const cfg={comision_rt_usd:0,slippage_ticks:0,dll_usd:null,eod_drawdown_usd:1000,tope_consistencia_usd:null,limite_contratos:1,cantidad_inicial:1,cantidad_adicional:1,distancia_min_pts:5,mult_atr:1,riesgo_ciclo_usd:100,be_modo:'SIN_BE',...configuracion,simbolo,valor_punto:inst.valor_punto,valor_tick:inst.valor_tick};
 if(!MODOS_BE.includes(cfg.be_modo))throw new Error('Modo BE offline inválido');
 for(const k of['comision_rt_usd','slippage_ticks','eod_drawdown_usd','limite_contratos','cantidad_inicial','cantidad_adicional','distancia_min_pts','mult_atr','riesgo_ciclo_usd'])if(!finito(cfg[k])||cfg[k]<0)throw new Error('Configuración inválida: '+k);
 for(const k of['limite_contratos','cantidad_inicial','cantidad_adicional'])if(!Number.isInteger(cfg[k])||cfg[k]<1)throw new Error('Cantidad entera positiva requerida: '+k);
 if(cfg.distancia_min_pts<=0)throw new Error('La distancia mínima debe ser positiva; no se permiten adicionales ciegos.');
 if(!Number.isFinite(Date.parse(fecha_ejecucion)))throw new Error('Fecha de ejecución inválida.');
 if(cfg.dll_usd!=null&&(!finito(cfg.dll_usd)||cfg.dll_usd<=0))throw new Error('DLL inválido.');
 const completas=sesiones.filter(s=>s.completa===true).sort((a,b)=>String(a.dia).localeCompare(String(b.dia))),dias=new Set(completas.map(s=>s.dia));if(dias.size!==completas.length)throw new Error('Días repetidos.');
 if(completas.some(s=>!/^\d{4}-\d{2}-\d{2}$/.test(s.dia)||!Array.isArray(s.eventos)))throw new Error('Sesión inválida.');
 const nOps=new Set(diario.filter(o=>o&&o.id!=null&&String(o.id)!==''&&o.cerrada===true&&finito(o.pnl_neto_usd)).map(o=>String(o.id))).size;
 const r={meta:{simbolo,perfil,fecha_ejecucion,dias_completos:dias.size,n_ops_diario:nOps,es_fuera_de_muestra:Boolean(es_fuera_de_muestra),datos_sinteticos:sesiones.some(s=>s.datos_sinteticos===true)},configuracion:cfg,estrategias:{entrada_unica:vacio(),ciclo_a1_a2:vacio()},desglose_regimen:{},desglose_franja_ny:{},desglose_periodo:{},veredicto:null,cierres_fuera_de_sesion:0};
 if(dias.size>=3&&nOps>=30){const a=simular(completas,cfg,false),b=simular(completas,cfg,true);r.estrategias.entrada_unica=estadisticas(a.filas,a.diarios);r.estrategias.ciclo_a1_a2=estadisticas(b.filas,b.diarios);r.cierres_fuera_de_sesion=a.fuera+b.fuera;
  const parcial=filas=>{const m=estadisticas(filas);return Object.fromEntries(['ops_iniciales','ops_a1','ops_a2','expectancy_usd_neta','pnl_neto_usd','costos_totales_usd','profit_factor_neto','win_rate','mae_pts','mfe_pts','tiempo_cierre_ciclo_min','exposicion_max_contratos','exposicion_acumulada_ct_min'].map(k=>[k,m[k]]));};
  for(const [campo,destino,claves]of[['regimen',r.desglose_regimen,['alcista','bajista','lateral']],['franja',r.desglose_franja_ny,[...new Set([...a.filas,...b.filas].map(x=>x.franja))]],['dia',r.desglose_periodo,[...dias]]])for(const k of claves)destino[k]={entrada_unica:parcial(a.filas.filter(x=>x[campo]===k)),ciclo_a1_a2:parcial(b.filas.filter(x=>x[campo]===k))};
 }r.veredicto=evaluarVeredicto(r,cfg);return r;
}
export function validarEsquema(r) {
 const errores=[];for(const k of['meta','configuracion','estrategias','desglose_regimen','desglose_franja_ny','desglose_periodo','veredicto'])if(!r?.[k]||typeof r[k]!=='object')errores.push('Falta '+k);
 if(errores.length)return errores;
 for(const k of['simbolo','perfil','fecha_ejecucion','dias_completos','n_ops_diario','es_fuera_de_muestra','datos_sinteticos'])if(r.meta[k]===undefined)errores.push('meta.'+k);
 for(const k of['comision_rt_usd','slippage_ticks','dll_usd','eod_drawdown_usd','tope_consistencia_usd','limite_contratos'])if(r.configuracion[k]===undefined)errores.push('configuracion.'+k);
 for(const n of['entrada_unica','ciclo_a1_a2'])for(const k of Object.keys(vacio()))if(r.estrategias[n]?.[k]===undefined)errores.push('estrategias.'+n+'.'+k);
 if(!['DATOS_INSUFICIENTES','RECHAZADA_MANTENER_ENTRADA_UNICA','CANDIDATA_PARA_REVISION_OOS'].includes(r.veredicto.estado))errores.push('veredicto.estado');
 if(r.veredicto.requiere_si_del_usuario!==true)errores.push('veredicto.requiere_si_del_usuario');
 if(!Array.isArray(r.veredicto.compuertas_fallidas)||!Array.isArray(r.veredicto.ventajas_netas_fallidas))errores.push('Listas de compuertas');
 const comprobar=(valor,modelo,ruta)=>{
  if(modelo===null){if(valor!==null&&!finito(valor))errores.push(ruta);return;}
  if(typeof modelo==='number'){if(!finito(valor))errores.push(ruta);return;}
  if(!valor||typeof valor!=='object'||Array.isArray(valor)){errores.push(ruta);return;}
  for(const[k,v]of Object.entries(modelo))comprobar(valor[k],v,ruta+'.'+k);
 };
 for(const n of['entrada_unica','ciclo_a1_a2'])comprobar(r.estrategias[n],vacio(),'estrategias.'+n);
 for(const k of['dias_completos','n_ops_diario'])if(!Number.isInteger(r.meta[k])||r.meta[k]<0)errores.push('meta.'+k);
 for(const k of['es_fuera_de_muestra','datos_sinteticos'])if(typeof r.meta[k]!=='boolean')errores.push('meta.'+k);
 if(!INSTRUMENTOS[r.meta.simbolo]||!['Tradeify25k','LucidFlex25K'].includes(r.meta.perfil)||!Number.isFinite(Date.parse(r.meta.fecha_ejecucion)))errores.push('Identidad/fecha de meta');
 for(const k of['comision_rt_usd','slippage_ticks','eod_drawdown_usd','limite_contratos'])if(!finito(r.configuracion[k])||r.configuracion[k]<0)errores.push('configuracion.'+k);
 for(const k of['dll_usd','tope_consistencia_usd'])if(r.configuracion[k]!==null&&!finito(r.configuracion[k]))errores.push('configuracion.'+k);
 return [...new Set(errores)];
}
