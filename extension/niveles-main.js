// MAIN: solo dibujos propios y las lecturas autorizadas del gráfico; sin red.
(function(global){
 'use strict';
 const raiz=/^(MNQ|MES|NQ|ES)([FGHJKMNQUVXZ]\d{1,4})?$/;
 function resolverContrato(simbolo,activos){const s=String(simbolo||'').trim().toUpperCase().split(':').pop().replace(/^\//,'').replace(/\.CME$/,'');const m=raiz.exec(s);if(!m)return null;const codigo=m[2]?s:activos?.[m[1]],real=raiz.exec(codigo||'');return real?.[2]&&real[1]===m[1]?codigo:null;}
 function momento(t){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t)).map(v=>[v.type,v.value])),min=+p.hour*60+ +p.minute,dia=p.year+'-'+p.month+'-'+p.day;return {min,fase:min>=1020||min<120?'Asia':'NY',dia:min>=1020?new Date(Date.parse(dia+'T12:00Z')+86400000).toISOString().slice(0,10):dia};}
 const nombres={Asia:new Set(['PDH','PDL','PDC','VWAP','POC','Pivote','R1','S1','Sesión completa High','Sesión completa Low']),NY:new Set(['PDH','PDL','PDC','VWAP','POC','Pivote','R1','S1','Asia High','Asia Low']),Londres:new Set(['High','Low'])};
 function crearDibujante(obtenerApi,ahora=Date.now){
  let datos=null,opciones={},firma='',grupo='',ultimoGrafico=null,ocupado=false,ultimaLectura=ahora(),estado={estado:'SIN_DATOS'};const dibujos=new Map();
  async function quitar(chart,id){try{const p=await chart.getShapeById(id).getProperties();if(typeof p?.text==='string'&&p.text.startsWith('NQA '))await chart.removeEntity(id);}catch{/* una forma ajena o ilegible se conserva */}}
  async function limpiar(chart){let omitidas=0;for(const s of await chart.getAllShapes()){try{const p=await chart.getShapeById(s.id).getProperties();if(typeof p?.text==='string'&&p.text.startsWith('NQA '))await chart.removeEntity(s.id);}catch{omitidas++;}}return omitidas;}
  async function revisar(){if(ocupado)return estado;ocupado=true;try{
   const chart=obtenerApi()?.activeChart();if(!chart)return estado={estado:'GRAFICO_NO_ACCESIBLE'};
   if(chart!==ultimoGrafico){firma='';grupo='';dibujos.clear();ultimoGrafico=chart;}
   const visible=chart.symbol(),t=ahora(),ctx=momento(t),fuente=datos,codigo=resolverContrato(visible,fuente?.activos),c=fuente?.contratos?.[codigo];
   const valido=fuente?.estado==='CALCULADO'&&fuente.dia===ctx.dia&&fuente.fase===ctx.fase&&c?.vencimiento===codigo&&c.simbolo===raiz.exec(codigo||'')?.[1]&&t-ultimaLectura<=45000;
   const niveles=valido&&Array.isArray(c.niveles)?c.niveles.slice(0,32).filter(n=>n&&nombres[n.sesion]?.has(n.nombre)&&typeof n.parcial==='boolean'&&(n.sesion===ctx.fase||n.sesion==='Londres'&&ctx.fase==='NY'&&ctx.min>=495&&opciones.londres===true)&&Number.isFinite(n.precio)&&n.precio>0&&Number.isFinite(n.hasta_ms)&&n.hasta_ms<=t):[];
   const nueva=JSON.stringify([visible,codigo,ctx.dia,ctx.fase,fuente?.estado,valido,niveles]);if(nueva===firma)return estado;
   const siguienteGrupo=JSON.stringify([visible,codigo,ctx.dia,ctx.fase]);firma='';
   if(grupo!==siguienteGrupo||!valido){await limpiar(chart);dibujos.clear();grupo=siguienteGrupo;}
   if(!valido){firma=nueva;return estado={estado:fuente?.estado&&fuente.estado!=='CALCULADO'?fuente.estado:codigo?'SIN_DATOS_SESION':'SIN_DATOS_CONTRATO',vencimiento:codigo};}
   if(chart.symbol()!==visible)return estado={estado:'SIMBOLO_CAMBIADO'};
   const deseados=new Map(niveles.map(n=>[n.sesion+'|'+n.nombre,JSON.stringify(n)]));for(const [k,d]of dibujos)if(d.firma!==deseados.get(k)){await quitar(chart,d.id);dibujos.delete(k);}
   for(const n of niveles){const clave=n.sesion+'|'+n.nombre;if(dibujos.has(clave))continue;const texto='NQA '+n.sesion+' · '+n.nombre+' ['+codigo+']'+(n.parcial?' · parcial':''),color=n.sesion==='Asia'?'#ff9e1b':n.sesion==='Londres'?'#c7b8ff':'#87ceeb';
    const id=await chart.createShape({time:Math.floor(t/1000),price:n.precio},{shape:'horizontal_line',text:texto,lock:true,disableSave:true,disableSelection:true,disableUndo:true,overrides:{linecolor:color,textcolor:color,linewidth:1,showLabel:true,horzLabelsAlign:'right',vertLabelsAlign:'top',fontsize:11}});if(id==null)throw Error('No se creó la forma');dibujos.set(clave,{id,firma:JSON.stringify(n)});
    if(chart!==obtenerApi()?.activeChart()||chart.symbol()!==visible){await limpiar(chart);dibujos.clear();grupo='';return estado={estado:'SIMBOLO_CAMBIADO'};}
   }
   firma=nueva;return estado={estado:'ACTUALIZADO',vencimiento:codigo,dibujos:niveles.length,parciales:niveles.filter(n=>n.parcial).length};
  }catch{return estado={estado:'API_NO_DISPONIBLE'};}finally{ocupado=false;}}
  return {async actualizar(d,o={}){datos=d;opciones=o;ultimaLectura=ahora();return revisar();},revisar,estado:()=>estado};
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={crearDibujante,resolverContrato};return;}
 if(global.location?.origin!=='https://app.tradesea.ai'||global!==global.top||!/^\/trade\/?$/.test(global.location.pathname))return;
 if(global.__nqaNiveles?.version==='1.1.0')return;
 global.__nqaNiveles?.detener?.();
 function buscar(w,profundidad=0){try{if(w.tradingViewApi?.activeChart)return w.tradingViewApi;if(profundidad<4)for(const f of w.document.querySelectorAll('iframe')){const a=buscar(f.contentWindow,profundidad+1);if(a)return a;}}catch{/* iframe de otro origen: no se amplían permisos */}return null;}
 const d=crearDibujante(()=>buscar(global)),timer=setInterval(()=>{void d.revisar();},1000);
 global.__nqaNiveles={version:'1.1.0',aplicar:(p,o)=>d.actualizar(p,o),estado:d.estado,detener:()=>clearInterval(timer)};void d.revisar();
})(globalThis);
