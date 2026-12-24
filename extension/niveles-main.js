// MAIN: solo dibujos propios y las lecturas autorizadas del gráfico. Los niveles salen de las velas de 1 minuto que da la
// propia plataforma (sesión completa, sin depender de Quantower); la grabación del puente queda como respaldo.
(function(global){
 'use strict';
 const raiz=/^(MNQ|MES|NQ|ES)([FGHJKMNQUVXZ]\d{1,4})?$/;
 function resolverContrato(simbolo,activos){const s=String(simbolo||'').trim().toUpperCase().split(':').pop().replace(/^\//,'').replace(/\.CME$/,'');const m=raiz.exec(s);if(!m)return null;const codigo=m[2]?s:activos?.[m[1]],real=raiz.exec(codigo||'');return real?.[2]&&real[1]===m[1]?codigo:null;}
 function momento(t){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t)).map(v=>[v.type,v.value])),min=+p.hour*60+ +p.minute,dia=p.year+'-'+p.month+'-'+p.day;return {min,fase:min>=1020||min<120?'Asia':'NY',dia:min>=1020?new Date(Date.parse(dia+'T12:00Z')+86400000).toISOString().slice(0,10):dia};}
 const nombres={Asia:new Set(['PDH','PDL','PDC','VWAP','POC','Pivote','R1','S1','Sesión completa High','Sesión completa Low']),NY:new Set(['PDH','PDL','PDC','VWAP','POC','Pivote','R1','S1','Asia High','Asia Low']),Londres:new Set(['High','Low'])};
 const PREFIJO='NQA auto · ';
 const estilos={Pivote:['#d500f9',3,0],VWAP:['#0033cc',3,1],PDH:['#ff9e1b',2,0],PDL:['#ff9e1b',2,0],PDC:['#ff9e1b',2,0],POC:['#8e24aa',1,1],R1:['#616161',1,2],S1:['#616161',1,2],'Asia High':['#26a69a',2,0],'Asia Low':['#ef5350',2,0],'Sesión completa High':['#455a64',1,0],'Sesión completa Low':['#455a64',1,0],Londres:['#5e35b1',1,0]};
 // Copia de EXCEPCIONES_SESION (bridge/calendario.mjs): minuto de cierre en NY, 0 = sin sesión. Una prueba exige que coincidan.
 const CIERRES={'2026-12-24':795,'2026-12-25':0,'2027-01-01':0,'2027-01-18':780,'2027-02-15':780,'2027-03-26':0,'2027-05-31':780,'2027-06-18':780,'2027-07-05':780,'2027-09-06':780,'2027-11-25':780,'2027-11-26':795,'2027-12-24':0};
 const mover=(d,n)=>new Date(Date.parse(d+'T12:00Z')+n*86400000).toISOString().slice(0,10),mx=(d,h)=>Date.parse(d+'T'+h+':00-06:00');
 const sinSesion=d=>[0,6].includes(new Date(d+'T12:00Z').getUTCDay())||CIERRES[d]===0;
 function horaNY(d,min){const base=Date.parse(d+'T00:00Z')+min*60000,p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(base+18000000)).map(v=>[v.type,v.value]));return base+(base+18000000-Date.parse(p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute+'Z'));}
 // Mismas ventanas que bridge/niveles-sesion.mjs. Fuera del calendario comprobado o en día sin sesión no se calcula nada.
 function ventanas(t){
  const c=momento(t);if(c.dia<'2026-12-01'||c.dia>'2027-12-31'||sinSesion(c.dia))return null;
  let previo=mover(c.dia,-1);for(let n=0;sinSesion(previo)&&n<14;n++)previo=mover(previo,-1);
  const v={NY:[horaNY(previo,570),horaNY(previo,CIERRES[previo]??960)],completa:[mx(mover(previo,-1),'17:00'),mx(previo,'16:00')]};
  if(c.fase==='NY'){v.Asia=[mx(mover(c.dia,-1),'17:00'),mx(c.dia,'02:00')];if(c.min>=495)v.Londres=[mx(c.dia,'02:00'),mx(c.dia,'08:15')];}
  return {...c,previo,v};
 }
 // Velas {time ms, high, low, close, volume}. Parcial: falta más de 10 min seguidos dentro de la ventana.
 function nivelesDeVelas(velas,t){
  const ctx=ventanas(t);if(!ctx)return [];const salida=[],a={};
  for(const [n,[ini,fin]]of Object.entries(ctx.v)){
   const r=a[n]={max:-Infinity,min:Infinity,cierre:null,pv:0,vol:0,perfil:new Map(),parcial:false};let ultimo=ini;
   for(const b of velas){if(b.time<ini||b.time>=fin||![b.high,b.low,b.close].every(x=>Number.isFinite(x)&&x>0))continue;
    if(b.time-ultimo>600000)r.parcial=true;ultimo=b.time+60000;r.max=Math.max(r.max,b.high);r.min=Math.min(r.min,b.low);r.cierre=b.close;
    const vol=Number(b.volume)||0;if(vol>0){r.pv+=(b.high+b.low+b.close)/3*vol;r.vol+=vol;const lo=Math.round(b.low*4),hi=Math.round(b.high*4);for(let k=lo;k<=hi;k++)r.perfil.set(k,(r.perfil.get(k)||0)+vol/(hi-lo+1));}}
   if(fin-ultimo>600000)r.parcial=true;
  }
  const tick=v=>Math.round(v*4)/4,poner=(sesion,nombre,precio,n)=>{if(Number.isFinite(precio)&&precio>0)salida.push({sesion,nombre,precio,parcial:a[n].parcial,fuente:n,desde_ms:ctx.v[n][0],hasta_ms:ctx.v[n][1]});},ny=a.NY,F=ctx.fase;
  poner(F,'PDH',ny.max,'NY');poner(F,'PDL',ny.min,'NY');poner(F,'PDC',ny.cierre,'NY');
  if(ny.vol>0){poner(F,'VWAP',ny.pv/ny.vol,'NY');poner(F,'POC',[...ny.perfil].sort((x,y)=>y[1]-x[1]||x[0]-y[0])[0][0]/4,'NY');}
  if(ny.cierre!=null){const p=(ny.max+ny.min+ny.cierre)/3;poner(F,'Pivote',tick(p),'NY');poner(F,'R1',tick(2*p-ny.min),'NY');poner(F,'S1',tick(2*p-ny.max),'NY');}
  if(F==='Asia'){poner(F,'Sesión completa High',a.completa.max,'completa');poner(F,'Sesión completa Low',a.completa.min,'completa');}
  else{poner(F,'Asia High',a.Asia.max,'Asia');poner(F,'Asia Low',a.Asia.min,'Asia');if(a.Londres){poner('Londres','High',a.Londres.max,'Londres');poner('Londres','Low',a.Londres.min,'Londres');}}
  return salida;
 }
 // Líneas que puse a mano y ya no valen: las del autor con otra fecha y los extremos de Asia que ahora se calculan solos.
 const MESES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
 function caducada(texto,dia){const m=/^NQA Autor · (\d{1,2})-([a-z]{3}) · /.exec(texto);if(m)return +m[1]!==+dia.slice(8)||MESES.indexOf(m[2])+1!==+dia.slice(5,7);return /^NQA NY · (Máx|Mín) Asia \(gráfico\)$/.test(texto);}
 function crearDibujante(obtenerApi,ahora=Date.now,leerVelas=null){
  let datos=null,opciones={},firma='',grupo='',ultimoGrafico=null,ocupado=false,lecturaPendiente=false,ultimaLectura=ahora(),estado={estado:'SIN_DATOS'},propio=null,cargando=false,ultimoRepaso=0;const dibujos=new Map();
  // Una lectura por símbolo, día y tramo; se repite cada minuto solo si falló o quedó parcial.
  function pedirVelas(visible,clave,t){if(!leerVelas||cargando||propio?.clave===clave&&(propio.completo||t-propio.t<60000))return;cargando=true;
   Promise.resolve().then(()=>leerVelas(visible,t)).then(r=>{const m=raiz.exec(String(visible).toUpperCase().split(':').pop()),codigo=resolverContrato(visible,m?{[m[1]]:r?.codigo}:null),niveles=codigo&&codigo===r?.codigo?nivelesDeVelas(r.velas||[],t):[];propio={clave,t,codigo,niveles,completo:niveles.length>=10&&niveles.every(n=>!n.parcial)};},()=>{propio={clave,t,codigo:null,niveles:[],completo:false};}).finally(()=>{cargando=false;});}
  async function repasarManuales(chart,dia,t){if(t-ultimoRepaso<10000)return;ultimoRepaso=t;for(const s of await chart.getAllShapes()){try{const p=await chart.getShapeById(s.id).getProperties();if(typeof p?.text==='string'&&caducada(p.text,dia))await chart.removeEntity(s.id);}catch{/* ajena o ilegible: se conserva */}}}
  async function quitar(chart,id){try{const p=await chart.getShapeById(id).getProperties();if(typeof p?.text==='string'&&p.text.startsWith(PREFIJO))await chart.removeEntity(id);}catch{/* una forma ajena o ilegible se conserva */}}
  async function limpiar(chart){let omitidas=0;for(const s of await chart.getAllShapes()){try{const p=await chart.getShapeById(s.id).getProperties();if(typeof p?.text==='string'&&p.text.startsWith(PREFIJO))await chart.removeEntity(s.id);}catch{omitidas++;}}return omitidas;}
  async function revisar(){if(ocupado)return estado;ocupado=true;try{
   const chart=obtenerApi()?.activeChart();if(!chart)return estado={estado:'GRAFICO_NO_ACCESIBLE'};
   if(chart!==ultimoGrafico){firma='';grupo='';dibujos.clear();ultimoGrafico=chart;}
   const visible=chart.symbol(),t=ahora(),ctx=momento(t),clave=JSON.stringify([visible,ctx.dia,ctx.fase,ctx.fase==='NY'&&ctx.min>=495]);
   if(datos&&datos.estado!=='PAUSADO'){pedirVelas(visible,clave,t);if(leerVelas)await repasarManuales(chart,ctx.dia,t);}
   const grafico=datos&&datos.estado!=='PAUSADO'&&propio?.clave===clave&&propio.niveles.length>0;
   const fuente=grafico?{estado:'CALCULADO',dia:ctx.dia,fase:ctx.fase,contratos:{[propio.codigo]:{simbolo:raiz.exec(propio.codigo)[1],vencimiento:propio.codigo,niveles:propio.niveles}}}:datos;
   const codigo=grafico?propio.codigo:resolverContrato(visible,fuente?.activos),c=fuente?.contratos?.[codigo];
   const contenidoValido=fuente?.estado==='CALCULADO'&&fuente.dia===ctx.dia&&fuente.fase===ctx.fase&&c?.vencimiento===codigo&&c.simbolo===raiz.exec(codigo||'')?.[1]&&Array.isArray(c.niveles);
   if((lecturaPendiente||grafico)&&contenidoValido)ultimaLectura=t;lecturaPendiente=false;
   const vencido=t-ultimaLectura>45000,valido=contenidoValido&&!vencido;
   const niveles=valido&&Array.isArray(c.niveles)?c.niveles.slice(0,32).filter(n=>n&&nombres[n.sesion]?.has(n.nombre)&&typeof n.parcial==='boolean'&&(n.sesion===ctx.fase||n.sesion==='Londres'&&ctx.fase==='NY'&&ctx.min>=495&&opciones.londres===true)&&Number.isFinite(n.precio)&&n.precio>0&&Number.isFinite(n.hasta_ms)&&n.hasta_ms<=t):[];
   const nueva=JSON.stringify([visible,codigo,ctx.dia,ctx.fase,fuente?.estado,valido,vencido,niveles]);if(nueva===firma)return estado;
   const siguienteGrupo=JSON.stringify([visible,codigo,ctx.dia,ctx.fase]);firma='';
   // Un fallo de red/cálculo no renueva el plazo ni elimina líneas vigentes.
   if(!valido){if(vencido||fuente?.estado==='PAUSADO'){await limpiar(chart);dibujos.clear();grupo='';}firma=nueva;return estado={estado:fuente?.estado&&fuente.estado!=='CALCULADO'?fuente.estado:codigo?'SIN_DATOS_SESION':'SIN_DATOS_CONTRATO',vencimiento:codigo};}
   if(grupo!==siguienteGrupo){await limpiar(chart);dibujos.clear();grupo=siguienteGrupo;}
   if(chart.symbol()!==visible)return estado={estado:'SIMBOLO_CAMBIADO'};
   const deseados=new Map(niveles.map(n=>[n.sesion+'|'+n.nombre,JSON.stringify(n)]));for(const [k,d]of dibujos)if(d.firma!==deseados.get(k)){await quitar(chart,d.id);dibujos.delete(k);}
   for(const n of niveles){const clave=n.sesion+'|'+n.nombre;if(dibujos.has(clave))continue;const texto=PREFIJO+n.sesion+' · '+n.nombre+' ['+codigo+']'+(n.parcial?' · parcial':''),[color,grosor,tipo]=estilos[n.sesion==='Londres'?'Londres':n.nombre];
    const id=await chart.createShape({time:Math.floor(t/1000),price:n.precio},{shape:'horizontal_line',text:texto,lock:true,disableSave:true,disableSelection:true,disableUndo:true,overrides:{linecolor:color,textcolor:color,linewidth:grosor,linestyle:tipo,showLabel:true,horzLabelsAlign:'right',vertLabelsAlign:'top',fontsize:11}});if(id==null)throw Error('No se creó la forma');dibujos.set(clave,{id,firma:JSON.stringify(n)});
    if(chart!==obtenerApi()?.activeChart()||chart.symbol()!==visible){await limpiar(chart);dibujos.clear();grupo='';return estado={estado:'SIMBOLO_CAMBIADO'};}
   }
   firma=nueva;return estado={estado:'ACTUALIZADO',origen:grafico?'velas_plataforma':'grabacion_local',vencimiento:codigo,dibujos:niveles.length,parciales:niveles.filter(n=>n.parcial).length};
  }catch{return estado={estado:'API_NO_DISPONIBLE'};}finally{ocupado=false;}}
  return {async actualizar(d,o={}){datos=d;opciones=o;lecturaPendiente=true;return revisar();},revisar,estado:()=>estado};
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={crearDibujante,resolverContrato,nivelesDeVelas,ventanas,caducada,CIERRES};return;}
 if(global.location?.origin!=='https://app.tradesea.ai'||global!==global.top||!/^\/trade\/?$/.test(global.location.pathname))return;
 if(global.__nqaNiveles?.version==='1.2.1')return;
 global.__nqaNiveles?.detener?.();
 function buscar(w,profundidad=0){try{if(w.tradingViewApi?.activeChart)return w.tradingViewApi;if(profundidad<4)for(const f of w.document.querySelectorAll('iframe')){const a=buscar(f.contentWindow,profundidad+1);if(a)return a;}}catch{/* iframe de otro origen: no se amplían permisos */}return null;}
 // Historial de 1 minuto por la misma fuente que usa el gráfico: no cambia su símbolo, su temporalidad ni sus indicadores.
 function leerVelas(simbolo,t){
  const w=Object.keys(global).filter(k=>/^tradingview_/.test(k)).map(k=>global[k]).find(x=>typeof x?.datafeed?.getBars==='function');if(!w)return Promise.reject(Error('Sin historial'));
  return new Promise((ok,mal)=>{const fin=setTimeout(()=>mal(Error('Tiempo agotado')),15000),no=()=>{clearTimeout(fin);mal(Error('Sin historial'));};
   w.datafeed.resolveSymbol(simbolo,info=>{const codigo=/\(((?:MNQ|MES|NQ|ES)[FGHJKMNQUVXZ]\d{1,4})\)/.exec(info?.description||'')?.[1],to=Math.floor(t/1000);
    if(!codigo)return no();w.datafeed.getBars(info,'1',{from:to-6*86400,to,countBack:2,firstDataRequest:false},velas=>{clearTimeout(fin);ok({codigo,velas});},no);},no,{});});
 }
 const d=crearDibujante(()=>buscar(global),Date.now,leerVelas),timer=setInterval(()=>{void d.revisar();},1000);
 global.__nqaNiveles={version:'1.2.1',aplicar:(p,o)=>d.actualizar(p,o),estado:d.estado,detener:()=>clearInterval(timer)};void d.revisar();
})(globalThis);
