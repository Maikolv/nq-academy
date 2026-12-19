// DEPENDENCIAS_CLC
import {evaluarCLC} from './clc.mjs';
import {calcularRiesgo,progresoDiario} from './riesgo.mjs';
import {crearDespachador} from './alertas.mjs';
import {INSTRUMENTOS,claveContrato} from './contratos.mjs';
const numero=v=>String(v??'').trim()===''?NaN:Number(v),finito=Number.isFinite;
export function registrarRevision(lista,sesion,enPlan,t) {
 if(!sesion||sesion.modo!=='repeticion'||sesion.id==null||!String(sesion.id).trim()||typeof enPlan!=='boolean'||!finito(t))return Array.isArray(lista)?lista:[];
 const nueva={id:String(sesion.id),day:sesion.day,simbolo:sesion.simbolo,modo:'repeticion',completa:true,en_plan:enPlan,t,origen:'revision_declarada_por_usuario'};
 return [...(Array.isArray(lista)?lista:[]).filter(s=>String(s.id)!==nueva.id),nueva];
}
export function diarioPanel(lista, ahora) {
 if(!Array.isArray(lista))return {disponible:false,entradas_hoy:0,perdidas_hoy:0,pnl_diario:null,operaciones:[]};
 const operaciones=[...new Map(lista.filter(o=>o&&o.id!=null).map(o=>{
  const simbolo=o.simbolo||o.c,s=INSTRUMENTOS[simbolo],dir=o.dir==='short'||o.direccion==='corto'?-1:1;
  const geometria=s&&[o.entry,o.stop,o.exit].every(v=>finito(v)&&v>0)&&Number.isInteger(o.qty)&&o.qty>0&&dir*(o.entry-o.stop)>0;
  const cerrada=o.cerrada===true||Boolean(geometria),bruto=geometria?dir*(o.exit-o.entry)*o.qty*s.valor_punto:null;
  const neto=finito(o.pnl_neto_usd)?o.pnl_neto_usd:finito(bruto)&&finito(o.costos_totales_usd)&&o.costos_totales_usd>=0?bruto-o.costos_totales_usd:null;
  return [String(o.id),{id:o.id,day:o.day||o.dia,simbolo,setup:o.setup,cerrada,pnl_neto_usd:neto,en_plan:typeof o.en_plan==='boolean'?o.en_plan:typeof o.plan==='boolean'?o.plan:undefined}];
 })).values()].filter(o=>o.cerrada);
 const dia=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City'}).format(new Date(ahora)),hoy=operaciones.filter(o=>o.day===dia),disponible=hoy.every(o=>finito(o.pnl_neto_usd));
 return {disponible,entradas_hoy:hoy.length,perdidas_hoy:hoy.filter(o=>finito(o.pnl_neto_usd)&&o.pnl_neto_usd<0).length,pnl_diario:disponible?hoy.reduce((s,o)=>s+o.pnl_neto_usd,0):null,operaciones};
}
export function crearSnapshotDiario(lista,porContrato,ahora=Date.now()) {
 if(!Array.isArray(lista))throw Error('Primero carga tu diario desde el perfil.');
 const operaciones=diarioPanel(lista,ahora).operaciones.map(o=>({id:String(o.id),day:o.day,simbolo:o.simbolo,cerrada:o.cerrada,pnl_neto_usd:o.pnl_neto_usd,...(typeof o.setup==='string'?{setup:o.setup.slice(0,80)}:{}),...(typeof o.en_plan==='boolean'?{en_plan:o.en_plan}:{})})),por_contrato={};
 for(const s of Object.keys(INSTRUMENTOS)){const v=porContrato?.[s]||{},reglas=(Array.isArray(v.reglas)?v.reglas:[]).map(r=>({id:String(r.id??''),lista:r.lista,m:r.m,op:r.op,v:r.v})),cfg={};
  for(const l of new Set(reglas.map(r=>r.lista))){if(['__proto__','constructor','prototype'].includes(l))throw Error('Nombre de lista inválido');const c=v.cfg?.[l];if(c)cfg[l]=Object.fromEntries(['sl','tp','dir','be_modo','t'].filter(k=>c[k]!=null).map(k=>[k,c[k]]));}
  por_contrato[s]={reglas,cfg};
 }
 return {version:1,operaciones,por_contrato};
}
export function crearExportadorDiario({getDiario,getReglasPorContrato,ahora=Date.now,enviar=(...a)=>fetch(...a),url='http://127.0.0.1:8765/diario-snapshot'}) {
 let conectado=false,cola=Promise.resolve(),generacion=0;
 const guardar=({manual=false}={})=>{
  if(!manual&&!conectado)return Promise.resolve({guardado:false,motivo:'COPIA_LOCAL_PAUSADA'});
  const turno=generacion;let payload;try{payload=crearSnapshotDiario(getDiario(),getReglasPorContrato(),ahora());}catch(e){return Promise.reject(e);}
  const tarea=cola.catch(()=>{}).then(async()=>{
   if(turno!==generacion)return {guardado:false,motivo:'COPIA_LOCAL_PAUSADA'};
   const r=await enviar(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(3000)});
   if(!r.ok)throw Error('El puente no confirmó el snapshot; falta cargar la versión nueva o revisar los datos.');const dato=await r.json();
   const conocidos=payload.operaciones.filter(o=>o.cerrada&&finito(o.pnl_neto_usd)).length;
   if(dato.guardado!==true||dato.operaciones!==payload.operaciones.length||dato.neto_conocido!==conocidos)throw Error('Respuesta local sin confirmación del diario.');
   if(turno===generacion)conectado=true;return dato;
  });cola=tarea;return tarea;
 };
 return {guardar,conectado:()=>conectado,desconectar:()=>{conectado=false;generacion++;}};
}
export function montarPanelCLC(root, opciones={}) {
 const get=opciones.getStore||((k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d;}catch{return d;}}),set=opciones.setStore||((k,v)=>localStorage.setItem(k,JSON.stringify(v))),ahora=opciones.ahora||Date.now;
 let simbolo=opciones.getSymbol?.()||'MNQ',observaciones=null,telemetria=null,activo=false,ultimo=null,desechado=false,resultadoAlerta='',ocupado=false;
 root.classList.add('clc-panel');root.innerHTML=`<style>
 .clc-panel{background:#000;color:#e9e6da;font:12px/1.5 "IBM Plex Mono",monospace;border:1px solid #514126;padding:12px;margin:10px 0;min-width:0;overflow-wrap:anywhere;box-sizing:border-box}.clc-panel *{box-sizing:border-box;min-width:0}.clc-panel h2{color:#ff9e1b;font-size:16px}.clc-panel .clc-fila{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.clc-panel .clc-campos{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}.clc-panel label{display:flex;flex-direction:column;gap:3px}.clc-panel input,.clc-panel select,.clc-panel button{background:#14130f;color:inherit;border:1px solid #514126;padding:6px;font:inherit;max-width:100%;width:100%}.clc-panel button{width:auto;cursor:pointer}.clc-panel .clc-estado{color:#ff9e1b;letter-spacing:.02em}.clc-panel svg{display:block;width:100%;height:auto}.clc-panel summary{cursor:pointer}.clc-panel ul{padding-left:18px}.clc-panel .clc-aviso{border-left:3px solid #ff9e1b;padding:5px 8px}.clc-panel small{display:block;color:#aaa}.clc-panel [hidden]{display:none!important}
 </style><h2>CLC · Contexto, Lugar y Confirmación</h2><div class="clc-fila"><label>Contrato<select data-c="simbolo">${Object.keys(INSTRUMENTOS).map(s=>`<option>${s}</option>`).join('')}</select></label><button data-c="conectar" type="button">Leer puente · solo lectura</button><button data-c="desconectar" type="button" hidden>Desconectar</button></div>
 <p class="clc-estado" data-c="estado" role="status">SIN_DATOS_CONTRATO</p><p data-c="motivo"></p><p data-c="anti-lag">Anti-lag: BE calculado no acredita ejecución. Feed atrasado congela los niveles.</p>
 <details><summary>Mi hipótesis · niveles y riesgo por contrato</summary><div class="clc-campos">${[['entrada','Entrada condicional'],['sl_base','SL estructural'],['tp1','Primer nivel objetivo'],['tp2','Segundo nivel objetivo'],['buffer_ticks','Colchón (ticks)'],['front_run_ticks','Front-run (ticks)'],['riesgo_configurado','Presupuesto ($)'],['eod_buffer_usd','Buffer EOD seguro ($)'],['comision_rt','Comisión RT ($)'],['slippage_ticks','Slippage (ticks)']].map(([id,label])=>`<label>${label}<input data-p="${id}" type="number" step="0.25" min="0"></label>`).join('')}<label>Perfil editable<select data-p="perfil"><option>Tradeify25k</option><option>LucidFlex25K</option></select></label><label>Lado estructural<select data-p="direccion"><option value="largo">Largo</option><option value="corto">Corto</option></select></label><label>Regla BE<select data-p="be_modo"><option>SIN_BE</option><option>1R_NETO</option><option>TP1_TOCA</option><option>QUIEBRE_ESTRUCTURAL_VELA_CERRADA</option></select></label></div><small>SIN_BE se conserva inicialmente. Seleccionar una hipótesis no aplica un stop ni modifica órdenes.</small></details>
 <details><summary>Observaciones CLC locales</summary><label>Snapshot observado (solo memoria)<input data-c="observaciones" type="file" accept=".json,application/json"></label><small>El escáner requiere contexto, mapa, RVOL por franja y reacción real fechada. No los deduce de /estado. Sin evidencia reciente: ESPERAR.</small></details>
 <div data-c="pasos"></div><div data-c="playbooks"></div><p data-c="cantidad"></p><svg data-c="escalera" viewBox="0 0 360 1" aria-label="Niveles de la hipótesis"></svg><p data-c="diario"></p><p data-c="metas" role="status"></p><div class="clc-fila"><button data-c="snapshot" type="button">Guardar diario local</button><button data-c="snapshot-pausar" type="button" hidden>Pausar copia local</button><small>Tras confirmar, actualiza la copia al guardar tu perfil en esta ventana. No incluye notas. No estima costos ausentes.</small></div><p data-c="snapshot-estado" role="status">Copia local pausada.</p><div class="clc-fila" data-c="revision" hidden><label>Revisión dentro del plan<input data-c="revision-plan" type="checkbox"></label><button data-c="registrar-revision" type="button">Registrar sesión revisada</button><small>Declaración de estudio; no es un día de mercado certificado.</small></div>
 <div class="clc-fila"><button type="button" data-c="copiar">Copiar JSON</button><label>Sonido<input data-c="sonido" type="checkbox" checked></label><label>Aviso visual<input data-c="visual" type="checkbox" checked></label></div><div data-c="aviso" class="clc-aviso" role="status" aria-live="polite"></div>`;
 const el=k=>root.querySelector(`[data-c="${k}"]`),texto=(k,v)=>{el(k).textContent=v??'';},inputs=[...root.querySelectorAll('[data-p]')];
 el('simbolo').value=simbolo;if(opciones.getSymbol)el('simbolo').disabled=true;
 const clave=()=>claveContrato('clc',simbolo);
 function cargar(){const cfg=get(clave(),{});for(const i of inputs)i.value=cfg.parametros?.[i.dataset.p]??(i.tagName==='SELECT'?i.options[0].value:'');el('sonido').checked=cfg.sonido!==false;el('visual').checked=cfg.visual!==false;}
 function parametros(){return Object.fromEntries(inputs.map(i=>[i.dataset.p,i.tagName==='SELECT'?i.value:numero(i.value)]));}
 function guardar(){set(clave(),{parametros:parametros(),sonido:el('sonido').checked,visual:el('visual').checked,t:ahora()});}
 function diario(){return diarioPanel(opciones.getDiario?.()??get('nq2.journal',null),ahora());}
 const getDiario=()=>opciones.getDiario?opciones.getDiario():get('nq2.journal',null);
 const getReglasPorContrato=()=>opciones.getReglasPorContrato?opciones.getReglasPorContrato():Object.fromEntries(Object.keys(INSTRUMENTOS).map(s=>[s,{reglas:get(claveContrato('reglas',s),s==='MNQ'?get('nq2.reglas',[]):[]),cfg:get(claveContrato('reglasCfg',s),s==='MNQ'?get('nq2.reglasCfg',{}):{})}]));
 const exportador=crearExportadorDiario({getDiario,getReglasPorContrato,ahora,enviar:opciones.enviarSnapshot,url:opciones.urlSnapshot});
 const estadoSnapshot=t=>{if(root.isConnected)texto('snapshot-estado',t);};
 async function guardarSnapshotLocal(manual=false){try{
  const r=await exportador.guardar({manual});if(!r.guardado)return r;
  estadoSnapshot(`Diario local confirmado: ${r.operaciones} cerradas · ${r.neto_conocido} con neto conocido. ${r.operaciones-r.neto_conocido} sin costos netos completos.`);
  if(exportador.conectado()){el('snapshot-pausar').hidden=false;globalThis.nqaGuardarDiarioLocal=guardarSnapshotSiConectado;}return r;
 }catch(e){estadoSnapshot(e.message||'No se pudo guardar el diario local.');return {guardado:false};}}
 function guardarSnapshotSiConectado(){return guardarSnapshotLocal(false);}
 function pausarSnapshot(){exportador.desconectar();if(globalThis.nqaGuardarDiarioLocal===guardarSnapshotSiConectado)delete globalThis.nqaGuardarDiarioLocal;el('snapshot-pausar').hidden=true;estadoSnapshot('Copia local pausada.');}
 el('snapshot').onclick=()=>guardarSnapshotLocal(true);el('snapshot-pausar').onclick=pausarSnapshot;
 function escalera(r){const svg=el('escalera');svg.replaceChildren();if(!r||r.estado!=='ESCENARIO_CALCULADO')return;const niveles=[['SL base',r.sl_base],['SL efectivo',r.sl_efectivo],['Entrada condicional',r.entrada],['BE neto',r.be?.be_neto],['TP max diario',r.tp_max_diario],['TP1',r.tp1?.precio],['TP2',r.tp2?.precio]].filter(([,v])=>finito(v)).sort((a,b)=>b[1]-a[1]);svg.setAttribute('viewBox',`0 0 360 ${niveles.length*32+12}`);niveles.forEach(([n,v],i)=>{const y=25+i*32;for(const [x,t]of [[4,n],[210,v.toFixed(2)]]){const e=document.createElementNS('http://www.w3.org/2000/svg','text');e.setAttribute('x',x);e.setAttribute('y',y);e.setAttribute('fill','#ff9e1b');e.setAttribute('font-size','12');e.textContent=t;svg.append(e);}});}
 async function registrar(payload){if(payload.datos_sinteticos)return;const r=await fetch('http://127.0.0.1:8765/alertas',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(2000)});if(!r.ok)throw Error('El puente no confirmó el registro local');}
 function sonido(){if(!el('sonido').checked)return;const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return;const a=new C(),o=a.createOscillator(),g=a.createGain();g.gain.value=.05;o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.12);o.onended=()=>a.close();}
 const despachador=crearDespachador({ahora,registrar,sonido,visual:p=>{if(el('visual').checked)resultadoAlerta=`${p.simbolo} · ${p.playbook} · ${p.estado} · ${p.zona.toFixed(2)}`;}});
 function pintar(){if(desechado)return;const elegido=opciones.getSymbol?.()||el('simbolo').value;if(elegido!==simbolo){simbolo=elegido;el('simbolo').value=simbolo;observaciones=null;ultimo=null;resultadoAlerta='';cargar();}
  const t=ahora(),telem=opciones.getTelemetria?.()||telemetria,f=telem?.feed?.[simbolo],datos=opciones.getObservaciones?.()||observaciones,d=diario(),p=parametros();
  const vigente=datos&&datos.simbolo===simbolo&&finito(datos.ahora_ms)&&datos.ahora_ms<=t&&t-datos.ahora_ms<=5000;
  const q=evaluarCLC({...((vigente&&datos)||{}),simbolo,ahora_ms:t,feed:{...f,disponible:Boolean(f&&finito(f.ultimo_tick_ms)),corte_activo:Boolean(telem?.corte_activo)},aprobaciones:{fase3:false,fase6:false,fase7:false},diario:d,secundarios:{habilitados:false}});
  let r;try{r=calcularRiesgo({...p,simbolo,clc:q,telemetria:telem,ahora_ms:t,diario:d,pnl_diario:d.pnl_diario,buffer_modo:'ticks'});}catch(error){r={estado:'ESPERAR',contratos:0,motivo:error.message};}
  texto('estado',r.estado==='ESCENARIO_CALCULADO'?q.estado:q.estado==='SIN_DATOS_CONTRATO'?q.estado:r.estado);texto('motivo',q.estado==='SIN_DATOS_CONTRATO'?`sin datos de ${simbolo}`:(q.motivo||r.motivo||'CLC completo; hipótesis calculada, solo lectura.'));
  el('pasos').replaceChildren();for(const paso of q.pasos){const li=document.createElement('p');li.textContent=(paso.cumple?'✓ ':'✗ ')+paso.id;el('pasos').append(li);}
  el('playbooks').replaceChildren();for(const[id,pb]of Object.entries(q.playbooks)){const det=document.createElement('details'),s=document.createElement('summary');s.textContent=`${pb.completo?'✓':'✗'} ${id} · ${pb.cumplidas}/${pb.total}`;det.append(s);for(const c of pb.checklist){const v=document.createElement('div');v.textContent=(c.cumple?'✓ ':'✗ ')+c.id;det.append(v);}el('playbooks').append(det);}
  texto('cantidad',`${r.contratos||0} contratos · R:R neto TP1: ${finito(r.rr_neto_tp1)?r.rr_neto_tp1.toFixed(2):'—'}`);escalera(r);
  const avance=progresoDiario(d.operaciones,get('nq2.repeticiones',[]));texto('diario',`${avance.operaciones} operaciones · meta 20: ${avance.meta20?'✓':'pendiente'} · meta 30: ${avance.meta30?'✓':'pendiente'} · ${avance.sesiones_repeticion} repeticiones · dentro del plan: ${avance.dentro_plan_pct==null?'sin etiquetas':avance.dentro_plan_pct.toFixed(1)+'%'}`);
  el('revision').hidden=!opciones.getReplaySession?.();
  const metas=[];if(avance.meta30)metas.push('Meta de 30 operaciones registrada; el laboratorio aún exige días completos y costos netos.');else if(avance.meta20)metas.push('Meta de 20 operaciones registrada; revisar la regla por setup.');
  if(avance.setup20.length)metas.push('Setup con 20 registros: '+avance.setup20.join(', '));texto('metas',metas.join(' '));
  texto('diario',el('diario').textContent+` · repeticiones dentro del plan: ${avance.repeticiones_dentro_plan_pct==null?'sin etiquetas':avance.repeticiones_dentro_plan_pct.toFixed(1)+'%'} (meta 90%)`);
  ultimo={simbolo,estado:q.estado,riesgo_estado:r.estado,pasos:q.pasos,contratos:r.contratos||0,rr_neto_tp1:r.rr_neto_tp1??null,niveles:r.estado==='ESCENARIO_CALCULADO'?{sl_base:r.sl_base,sl_efectivo:r.sl_efectivo,entrada_condicional:r.entrada,be_neto:r.be?.be_neto,tp_max_diario:r.tp_max_diario,tp1:r.tp1.precio,tp2:r.tp2.precio}:null,solo_lectura:true,datos_sinteticos:q.solo_simulacion};
  const candidato=q.candidatos?.[0];if(candidato&&r.estado==='ESCENARIO_CALCULADO')void despachador.despachar({clc:q,riesgo:r,playbook:candidato,precio:datos.precio,telemetria:telem,diario:d,noticia_bloqueante:datos.protecciones?.noticia_bloqueante}).then(x=>{if(!x.emitida&&x.motivo.startsWith('Error'))texto('aviso',x.motivo);else texto('aviso',resultadoAlerta);});
  if(!q.clc_completo){resultadoAlerta='';texto('aviso','Sin cobertura CLC: faltan observaciones válidas o confirmación.');}
 }
 async function leer(){if(!activo||ocupado||desechado)return;ocupado=true;try{const r=await fetch('http://127.0.0.1:8765/estado',{headers:{Accept:'application/json'},signal:AbortSignal.timeout(2000),cache:'no-store'});if(!r.ok)throw Error('Sin puente');telemetria=await r.json();}catch{telemetria=null;}finally{ocupado=false;pintar();}}
 el('conectar').onclick=()=>{activo=true;el('conectar').hidden=true;el('desconectar').hidden=false;void leer();};el('desconectar').onclick=()=>{activo=false;telemetria=null;pausarSnapshot();el('conectar').hidden=false;el('desconectar').hidden=true;pintar();};
 el('observaciones').onchange=async()=>{try{const f=el('observaciones').files[0];if(!f)return;if(f.size>1000000)throw Error('Archivo demasiado grande');observaciones=JSON.parse(await f.text());pintar();}catch{observaciones=null;texto('motivo','No se pudo leer el snapshot local');}};
 root.addEventListener('nqa-clc-observaciones',e=>{observaciones=e.detail;pintar();});root.addEventListener('change',e=>{if(e.target.matches('[data-p], [data-c="sonido"], [data-c="visual"]')){guardar();pintar();}else if(e.target===el('simbolo'))pintar();});
 el('copiar').onclick=async()=>{if(!ultimo)return;try{await navigator.clipboard.writeText(JSON.stringify(ultimo,null,2));texto('aviso','JSON copiado · sin perfil, claves ni snapshots');}catch{texto('aviso','El navegador no permitió copiar');}};
 el('registrar-revision').onclick=()=>{const sesion=opciones.getReplaySession?.();if(!sesion)return;set('nq2.repeticiones',registrarRevision(get('nq2.repeticiones',[]),sesion,el('revision-plan').checked,ahora()));pintar();texto('aviso','Sesión revisada registrada; no se duplica por ID.');};
 cargar();pintar();const timer=setInterval(()=>{if(!root.isConnected)return destruir();if(activo)void leer();else pintar();},2500);function destruir(){desechado=true;clearInterval(timer);}
 // La copia confirmada sobrevive al cambio de F10 a Diario en esta ventana; sin timer ni red al abrir.
 return {pintar,destruir,guardarSnapshotSiConectado,cargarObservaciones:v=>{observaciones=v;pintar();},resultado:()=>ultimo};
}
