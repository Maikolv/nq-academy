// DEPENDENCIAS_CLC
// Contrato vigente: alertas algorítmicas de las listas del usuario, sin ejecutar órdenes.
import {evaluarCLC} from './clc.mjs';
import {calcularRiesgo,progresoDiario} from './riesgo.mjs';
import {INSTRUMENTOS,claveContrato,avisoRollover} from './contratos.mjs';
import {evaluarEscaner,AVISO_ALERTAS,presentarAlerta,vencimientoRecibido} from './motor-alertas.mjs';
import {crearMotorAlertas} from './despacho-alertas.mjs';
import {crearFuenteDatos,TIPOS_FUENTE} from './fuente-datos.mjs';
import {crearRegistroAlertas} from './registro-alertas.mjs';
const historiaAlertas=[];
const numero=v=>String(v??'').trim()===''?NaN:Number(v),finito=Number.isFinite;
function trazaOperacion(o){
 const p={};for(const k of ['id_alerta','contrato_vencimiento','be_modo'])if(typeof o[k]==='string'&&o[k].length<=512&&o[k])p[k]=o[k];for(const k of ['entry_time_ms','exit_time_ms'])if(Number.isFinite(o[k])&&o[k]>0)p[k]=o[k];
 const entrada=o.entrada??o.entry,salida=o.salida??o.exit,contratos=o.contratos??o.qty;if(Number.isFinite(entrada)&&entrada>0)p.entrada=entrada;if(Number.isFinite(salida)&&salida>0)p.salida=salida;if(Number.isInteger(contratos)&&contratos>0)p.contratos=contratos;p.lado=['LONG','LARGO'].includes(o.lado)?'LONG':['SHORT','CORTO'].includes(o.lado)?'SHORT':null;
 for(const [k,v]of Object.entries({sl_efectivo:o.sl_efectivo??o.stop,tp1:o.tp1,tp2:o.tp2,be_neto:o.be_neto}))if(Number.isFinite(v)&&v>0)p[k]=v;return p;
}
export function observarSosten(c,datos,contrato,ahora){
 const b=datos?.libro,lado=c?.lado,filas=lado==='BID'?b?.bids:lado==='ASK'?b?.asks:null,precio=c?.precio,minimo=c?.minimo_visible;
 if(c?.tipo!=='MURO'||datos.contrato_vencimiento!==contrato||!Array.isArray(filas)||!filas.length||!Number.isFinite(precio)||!Number.isFinite(minimo)||minimo<=0||!Number.isFinite(b.t)||b.t>ahora||ahora-b.t>5000)return {disponible:false};
 const cubierto=precio>=Math.min(...filas.map(l=>l[0]))&&precio<=Math.max(...filas.map(l=>l[0]));if(!cubierto)return {disponible:false};const cantidad=filas.find(l=>l[0]===precio)?.[1]||0;
 return {id:contrato+'|'+lado+'|'+precio,disponible:true,presente:cantidad>=minimo};
}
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
  return [String(o.id),{...trazaOperacion(o),id:o.id,day:o.day||o.dia,simbolo,setup:o.setup,cerrada,pnl_neto_usd:neto,en_plan:typeof o.en_plan==='boolean'?o.en_plan:typeof o.plan==='boolean'?o.plan:undefined}];
 })).values()].filter(o=>o.cerrada);
 const dia=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City'}).format(new Date(ahora)),hoy=operaciones.filter(o=>o.day===dia),disponible=hoy.every(o=>finito(o.pnl_neto_usd));
 return {disponible,entradas_hoy:hoy.length,perdidas_hoy:hoy.filter(o=>finito(o.pnl_neto_usd)&&o.pnl_neto_usd<0).length,pnl_diario:disponible?hoy.reduce((s,o)=>s+o.pnl_neto_usd,0):null,operaciones};
}
export function crearSnapshotDiario(lista,porContrato,ahora=Date.now()) {
 if(!Array.isArray(lista))throw Error('Primero carga tu diario desde el perfil.');
 const operaciones=diarioPanel(lista,ahora).operaciones.map(o=>({...trazaOperacion(o),id:String(o.id),day:o.day,simbolo:o.simbolo,cerrada:o.cerrada,pnl_neto_usd:o.pnl_neto_usd,...(typeof o.setup==='string'?{setup:o.setup.slice(0,80)}:{}),...(typeof o.en_plan==='boolean'?{en_plan:o.en_plan}:{})})),por_contrato={};
 for(const s of Object.keys(INSTRUMENTOS)){const v=porContrato?.[s]||{},reglas=(Array.isArray(v.reglas)?v.reglas:[]).map(r=>({id:String(r.id??''),lista:r.lista,m:r.m,op:r.op,v:r.v,...(r.gatillo===true?{gatillo:true}:{}),...(r.obligatoria===false?{obligatoria:false}:{})})),cfg={};
  for(const l of new Set(reglas.map(r=>r.lista))){if(['__proto__','constructor','prototype'].includes(l))throw Error('Nombre de lista inválido');const c=v.cfg?.[l];if(c)cfg[l]=Object.fromEntries(['sl','tp','dir','be_modo','t','objetivo'].filter(k=>c[k]!=null).map(k=>[k,c[k]]));}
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
   // Transporte compatible con el puente anterior en memoria; el escritor nuevo normaliza a LONG/SHORT.
   const wire={...payload,operaciones:payload.operaciones.map(o=>({...o,lado:o.lado==='LONG'?'LARGO':o.lado==='SHORT'?'CORTO':null}))};
   const r=await enviar(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(wire),signal:AbortSignal.timeout(3000)});
   if(!r.ok)throw Error('El puente no confirmó el snapshot; falta cargar la versión nueva o revisar los datos.');const dato=await r.json();
   const conocidos=payload.operaciones.filter(o=>o.cerrada&&finito(o.pnl_neto_usd)).length;
   if(dato.guardado!==true||dato.operaciones!==payload.operaciones.length||dato.neto_conocido!==conocidos)throw Error('Respuesta local sin confirmación del diario.');
   if(turno===generacion)conectado=true;return dato;
  });cola=tarea;return tarea;
 };
 return {guardar,conectado:()=>conectado,desconectar:()=>{conectado=false;generacion++;}};
}
export function estadoDiagnostico(q,r) {
 if(q.estado==='SIN_DATOS_CONTRATO'||q.estado==='BLOQUEADO_POR_FEED')return q.estado;
 return !q.clc_completo?'REGLAS_INCOMPLETAS':r.estado==='ESCENARIO_CALCULADO'?'REGLAS_CUMPLIDAS':'REVISAR_LIMITES_CONFIGURADOS';
}
export function montarPanelCLC(root, opciones={}) {
 const get=opciones.getStore||((k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d;}catch{return d;}}),set=opciones.setStore||((k,v)=>localStorage.setItem(k,JSON.stringify(v))),ahora=opciones.ahora||Date.now;
 let simbolo=opciones.getSymbol?.()||'MNQ',observaciones=null,telemetria=null,activo=false,ultimo=null,desechado=false,resultadoAlerta='',ocupado=false,fuente=null,revisionPintura=0,contextoAudio=null,propuesto=null,pendienteConfirmacion=false,ultimaTelemetria=null;
 root.classList.add('clc-panel');root.innerHTML=`<style>
 .clc-panel{background:#000;color:#e9e6da;font:12px/1.5 "IBM Plex Mono",monospace;border:1px solid #514126;padding:12px;margin:10px 0;min-width:0;overflow-wrap:anywhere;box-sizing:border-box}.clc-panel *{box-sizing:border-box;min-width:0}.clc-panel h2{color:#ff9e1b;font-size:16px}.clc-panel .clc-fila{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.clc-panel .clc-campos{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}.clc-panel label{display:flex;flex-direction:column;gap:3px}.clc-panel input,.clc-panel select,.clc-panel button{background:#14130f;color:inherit;border:1px solid #514126;padding:6px;font:inherit;max-width:100%;width:100%}.clc-panel button{width:auto;cursor:pointer}.clc-panel .clc-estado{color:#ff9e1b;letter-spacing:.02em}.clc-panel svg{display:block;width:100%;height:auto}.clc-panel summary{cursor:pointer}.clc-panel ul{padding-left:18px}.clc-panel .clc-aviso{border-left:3px solid #ff9e1b;padding:5px 8px}.clc-panel small{display:block;color:#aaa}.clc-panel [hidden]{display:none!important}
 </style><h2>Alertas de mis reglas · solo lectura</h2><small>Alerta algorítmica de tus reglas · solo lectura · no ejecuta órdenes · sin garantía de acierto</small><div class="clc-fila"><label>Contrato<select data-c="simbolo">${Object.keys(INSTRUMENTOS).map(s=>`<option>${s}</option>`).join('')}</select></label><button data-c="conectar" type="button">Leer puente · solo lectura</button><button data-c="desconectar" type="button" hidden>Desconectar</button></div>
 <div class="clc-campos"><label>Fuente<select data-p="fuente">${TIPOS_FUENTE.map(s=>`<option>${s}</option>`).join('')}</select></label><label>Vencimiento concreto<input data-p="contrato_vencimiento" maxlength="16" placeholder="Código exacto que envía el feed"></label><label>Lista<select data-c="lista"><option value="">Elige una lista con objetivo</option></select></label></div><p class="clc-estado" data-c="estado" role="status">SIN_DATOS_CONTRATO</p><p data-c="motivo"></p><p data-c="semaforo"></p><div data-c="tarjeta" aria-label="Tarjeta de alerta"></div><p data-c="correlacion"></p><p data-c="rollover"></p><p data-c="anti-lag">Anti-lag: BE calculado no acredita ejecución. Feed atrasado congela los niveles.</p>
 <details><summary>Mi hipótesis · niveles y riesgo por contrato</summary><div class="clc-campos">${[['entrada','Referencia propia'],['sl_base','SL estructural'],['tp1','Primer nivel objetivo'],['tp2','Segundo nivel objetivo'],['buffer_ticks','Colchón (ticks)'],['front_run_ticks','Front-run (ticks)'],['riesgo_configurado','Presupuesto ($)'],['eod_buffer_usd','Buffer EOD seguro ($)'],['comision_rt','Comisión RT ($)'],['slippage_ticks','Slippage (ticks)'],['limite_contratos','Límite de contratos'],['riesgo_max_simultaneo_indices_usd','Riesgo agregado de índices ($)']].map(([id,label])=>`<label>${label}<input data-p="${id}" type="number" step="0.25" min="0"></label>`).join('')}<label>Perfil editable<select data-p="perfil"><option>Tradeify25k</option><option>LucidFlex25K</option></select></label><label>Situación de mi objetivo<select data-p="direccion"><option value="largo">Por encima de mi referencia</option><option value="corto">Por debajo de mi referencia</option></select></label><label>Regla BE<select data-p="be_modo"><option>SIN_BE</option><option>1R_NETO</option><option>TP1_TOCA</option><option>QUIEBRE_ESTRUCTURAL_VELA_CERRADA</option></select></label></div><small>SIN_BE se conserva inicialmente. Seleccionar una hipótesis no aplica un stop ni modifica órdenes.</small></details>
 <details><summary>Observaciones CLC locales</summary><label>Snapshot observado (solo memoria)<input data-c="observaciones" type="file" accept=".json,application/json"></label><small>El escáner requiere contexto, mapa, RVOL por franja y reacción real fechada. No los deduce de /estado. Sin evidencia reciente: diagnóstico incompleto.</small></details>
 <div data-c="pasos"></div><div data-c="playbooks"></div><p data-c="cantidad"></p><svg data-c="escalera" viewBox="0 0 360 1" aria-label="Niveles de la hipótesis"></svg><p data-c="diario"></p><p data-c="metas" role="status"></p><div class="clc-fila"><button data-c="snapshot" type="button">Guardar diario local</button><button data-c="snapshot-pausar" type="button" hidden>Pausar copia local</button><small>Tras confirmar, actualiza la copia al guardar tu perfil en esta ventana. No incluye notas. No estima costos ausentes.</small></div><p data-c="snapshot-estado" role="status">Copia local pausada.</p><div class="clc-fila" data-c="revision" hidden><label>Revisión dentro del plan<input data-c="revision-plan" type="checkbox"></label><button data-c="registrar-revision" type="button">Registrar sesión revisada</button><small>Declaración de estudio; no es un día de mercado certificado.</small></div>
 <details><summary>Historial del día · esta ventana</summary><ol data-c="historial"></ol><small>Auditoría real en C:/datos-locales/alertas-escaner.jsonl; no se guarda flujo en el perfil.</small></details><div class="clc-fila"><button type="button" data-c="copiar">Copiar alerta JSON</button></div><div data-c="aviso" class="clc-aviso" role="status" aria-live="polite"></div>`;
 const el=k=>root.querySelector(`[data-c="${k}"]`),texto=(k,v)=>{el(k).textContent=v??'';};
 for(const [id,label]of [['dll_diaria','DLL diaria editable (USD)'],['micro_comision','Comisión RT del micro MNQ/MES (USD)'],['micro_slippage','Slippage del micro (ticks)']]){const l=document.createElement('label');l.textContent=label;const i=document.createElement('input');i.dataset.p=id;i.type='number';i.min='0';i.step='.25';l.append(i);root.querySelector('.clc-campos').append(l);}
 const inputs=[...root.querySelectorAll('[data-p]')];
 const estilo=document.createElement('style');estilo.textContent='.clc-panel [data-lado=LONG]{color:#22c55e}.clc-panel [data-lado=SHORT]{color:#f87171}.clc-panel table{width:100%;border-collapse:collapse;font:inherit}.clc-panel td,.clc-panel th{padding:4px;text-align:left;border-bottom:1px solid #514126}.clc-panel [data-c=titulo]{font-weight:bold;background:#000}.clc-panel [data-c=tarjeta]>p{margin:5px 0}';root.append(estilo);
 const titulo=document.createElement('p');titulo.dataset.c='titulo';el('estado').after(titulo);
 const recibido=document.createElement('p');recibido.dataset.c='vencimiento-recibido';el('titulo').after(recibido);
 const confirmar=document.createElement('button');confirmar.type='button';confirmar.dataset.c='confirmar-vencimiento';confirmar.hidden=true;recibido.after(confirmar);
 const presupuesto=document.createElement('div');presupuesto.className='clc-fila';for(const v of [65,100,200]){const b=document.createElement('button');b.type='button';b.textContent='Riesgo '+v+' USD';b.onclick=()=>{root.querySelector('[data-p=riesgo_configurado]').value=v;guardar();pintar();};presupuesto.append(b);}root.querySelector('[data-p=riesgo_configurado]').parentElement.after(presupuesto);
 const perfil=root.querySelector('[data-p=perfil]');const usuario=document.createElement('option');usuario.textContent='Usuario';usuario.value='Usuario';perfil.prepend(usuario);
 el('simbolo').value=simbolo;if(opciones.getSymbol)el('simbolo').disabled=true;
 const clave=()=>claveContrato('clc',simbolo);
 function cargar(){const cfg=get(clave(),{});propuesto=null;pendienteConfirmacion=cfg.requiere_confirmacion===true;ultimaTelemetria=null;for(const i of inputs)i.value=cfg.parametros?.[i.dataset.p]??(i.dataset.p==='dll_diaria'?200:i.tagName==='SELECT'?i.options[0].value:'');}
 function parametros(){const p=Object.fromEntries(inputs.map(i=>[i.dataset.p,i.tagName==='SELECT'||i.dataset.p==='contrato_vencimiento'?i.value:i.dataset.p==='eod_buffer_usd'&&!i.value.trim()?null:numero(i.value)])),micro=simbolo==='NQ'?'MNQ':simbolo==='ES'?'MES':null;if(micro&&finito(p.micro_comision)&&finito(p.micro_slippage))p.costos_micro={[micro]:{comision_rt:p.micro_comision,slippage_ticks:p.micro_slippage}};return p;}
 function guardar(){const p=parametros(),v={parametros:p,t:ahora(),requiere_confirmacion:pendienteConfirmacion};set(clave(),v);if(p.contrato_vencimiento&&!pendienteConfirmacion)set(clave()+'.'+p.contrato_vencimiento,v);}
 function actualizarVencimiento(telem){
  ultimaTelemetria=telem;const recibido=vencimientoRecibido(telem,simbolo,ahora()),campo=root.querySelector('[data-p=contrato_vencimiento]');
  if(!recibido){propuesto=null;texto('vencimiento-recibido','Vencimiento recibido: SIN_DATO · consulta el puente; no se deduce del calendario');el('confirmar-vencimiento').hidden=true;return;}
  if(!campo.value.trim()){campo.value=recibido.contrato_vencimiento;pendienteConfirmacion=true;}
  const cambio=campo.value!==recibido.contrato_vencimiento;if(cambio)pendienteConfirmacion=true;
  propuesto=pendienteConfirmacion?recibido:null;texto('vencimiento-recibido','Recibido: '+recibido.contrato_vencimiento+(cambio?' · ROLLOVER_PENDIENTE · seleccionado '+campo.value:pendienteConfirmacion?' · pendiente de confirmar':' · confirmado'));
  el('confirmar-vencimiento').hidden=!propuesto;el('confirmar-vencimiento').textContent='Confirmar '+recibido.contrato_vencimiento;
 }
 async function leerIdentidad(){
  const turno=simbolo;let meta;if(opciones.obtenerEstado)meta=await opciones.obtenerEstado();else if(opciones.getTelemetria)meta=opciones.getTelemetria();else{const r=await fetch('http://127.0.0.1:8765/estado',{headers:{Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(3000)});if(!r.ok)throw Error('No se pudo leer /estado');meta=await r.json();}
  if(turno!==simbolo||desechado)return;telemetria=meta;actualizarVencimiento(meta);pintar();
 }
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
 const cliente=crearRegistroAlertas({enviar:opciones.enviarAlerta,url:opciones.urlAlertas});
 async function registrarAlerta(p){
  if(!p.datos_sinteticos&&p.fuente!=='REPLAY_LOCAL')await cliente(p);
  historiaAlertas.push({...p,modo:p.datos_sinteticos||p.fuente==='REPLAY_LOCAL'?'REPLAY':'REAL'});while(historiaAlertas.length>1000)historiaAlertas.shift();
 }
 const motor=crearMotorAlertas({ahora,registrar:registrarAlerta,config:opciones.config||{},sonido:async()=>{if(!contextoAudio)return;await contextoAudio.resume();const o=contextoAudio.createOscillator(),g=contextoAudio.createGain();o.frequency.value=660;g.gain.value=.08;o.connect(g);g.connect(contextoAudio.destination);o.start();o.stop(contextoAudio.currentTime+.15);}});
 function escalera(q){const svg=el('escalera');svg.replaceChildren();if(!q||!q.estado.startsWith('ALERTA:')&&!q.estado.startsWith('PREPARAR:'))return;const niveles=[['SL efectivo',q.sl],['Entrada de la lista',q.nivel],['BE neto',q.be_neto],['TP1',q.tp1],['TP2',q.tp2]].filter(([,v])=>finito(v)).sort((a,b)=>b[1]-a[1]);svg.setAttribute('viewBox',`0 0 360 ${niveles.length*32+12}`);niveles.forEach(([n,v],i)=>{for(const [x,t]of [[4,n],[210,v.toFixed(2)]]){const e=document.createElementNS('http://www.w3.org/2000/svg','text');e.setAttribute('x',x);e.setAttribute('y',25+i*32);e.setAttribute('fill','#ff9e1b');e.setAttribute('font-size','12');e.textContent=t;svg.append(e);}});}
 function mostrar(q){
  if(desechado)return;const publica=presentarAlerta(q,ahora());texto('estado',publica.estado);texto('titulo',publica.titulo);el('titulo').dataset.lado=publica.lado||'';texto('motivo',q.motivo);texto('semaforo',q.semaforo?'Latencia '+q.semaforo.color+(q.semaforo.advertencia?' · '+q.semaforo.advertencia:''):'Latencia: sin dato');
  texto('anti-lag','BE neto es un cálculo; no acredita ejecución. '+(q.semaforo?.color==='AMARILLO'?'PRECAUCION_LATENCIA: el precio puede cambiar antes de tu reacción.':'Feed rojo congela alertas.'));
  el('tarjeta').replaceChildren();pintarDatos(el('tarjeta'),publica);
  el('pasos').replaceChildren();for(const paso of q.detalle||[]){const p=document.createElement('p');p.textContent=(paso.estado==='CUMPLE'?'✓ ':paso.estado==='NO_CUMPLE'?'✗ ':'— SIN_DATO ')+paso.id;el('pasos').append(p);}
  texto('cantidad',`${publica.contratos||0} contratos · R:R neto TP1: ${finito(q.rr_neto_tp1)?q.rr_neto_tp1.toFixed(2):'—'}`);texto('correlacion',q.correlacion?.mismo_lado_nasdaq_sp?'Aviso: alertas del mismo lado en Nasdaq y S&P; riesgo agregado $'+q.correlacion.riesgo_total_usd:'');escalera(q);
  ultimo=publica;
  el('historial').replaceChildren();const dia=t=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City'}).format(new Date(t));for(const p of historiaAlertas.filter(p=>p.simbolo===simbolo&&p.contrato_vencimiento===q.contrato_vencimiento&&dia(p.timestamp_ms)===dia(ahora())).slice(-100).reverse()){const li=document.createElement('li'),v=presentarAlerta(p,ahora()),h=document.createElement('strong');h.textContent=p.modo+' · '+v.titulo;h.dataset.lado=v.lado||'';li.append(h);pintarDatos(li,v);el('historial').append(li);}
  texto('aviso',q.salida_anticipada_flujo?'Desapareció el sostén observado · salida_anticipada_flujo':AVISO_ALERTAS);
 }
 function pintarDatos(destino,p){
  const n=v=>finito(v)?v.toFixed(2):'SIN_DATO',fila=t=>{const e=document.createElement('p');e.textContent=t;destino.append(e);};
  fila(`Entrada: ${n(p.entrada)} · zona ${n(p.zona_min)}–${n(p.zona_max)} · distancia ${n(p.distancia_pts)} pts / ${n(p.distancia_ticks)} ticks · TTL ${p.ttl_seg??'—'} s`);
  fila(`SL efectivo: ${n(p.sl_efectivo)} · base ${n(p.sl_base)} · colchón ${n(p.buffer_pts)} pts${p.factor_regimen===.5?' · riesgo x0.5 por protección':''}`);
  fila(`TP1: ${n(p.tp1)} (R:R neto ${n(p.rr_neto_tp1)}) · TP2: ${n(p.tp2)} (R:R neto ${n(p.rr_neto_tp2)}) · TP máx diario: ${n(p.tp_max_diario)}`);
  fila(`BE neto: ${n(p.be_neto)} · ${p.be_modo||'SIN_DATO'}${p.advertencia_be?' · '+p.advertencia_be:''}`);
  fila(`${p.contratos||0} contratos · riesgo neto ${n(p.riesgo_usd_neto)} USD · ${n(p.pct_dll)}% de DLL ${n(p.dll_diaria??200)} USD · grado ${p.grado||'SIN_DATO'}`);
  fila(`Reglas CUMPLE: ${(p.reglas_ok||[]).join(', ')||'—'} · NO_CUMPLE: ${(p.reglas_faltantes||[]).join(', ')||'—'} · SIN_DATO: ${(p.reglas_sin_dato||[]).join(', ')||'—'}`);
  if(p.tabla_contratos?.length){const tabla=document.createElement('table');tabla.setAttribute('aria-label','Contratos y SL máximo en puntos');const encabezado=tabla.createTHead().insertRow();for(const t of ['ct','SL máx pts','Cabe']){const th=document.createElement('th');th.textContent=t;encabezado.append(th);}const cuerpo=tabla.createTBody();for(const f of p.tabla_contratos){const tr=cuerpo.insertRow();for(const v of [f.contratos,n(f.sl_max_pts),f.cabe?'Sí':'No'])tr.insertCell().textContent=v;}destino.append(tabla);}
  const m=p.micro_equivalente;if(m)fila(m.disponible?`Equivalencia matemática ${m.simbolo}: ${m.contratos} ct · mismo SL ${n(m.sl_pts)} pts · riesgo ${n(m.riesgo_usd_neto)} USD; no es una orden`:`Equivalencia ${m.simbolo}: SIN_DATO · ${m.motivo}`);
 }
 function pintar(){if(desechado)return;const turno=++revisionPintura,elegido=opciones.getSymbol?.()||el('simbolo').value;if(elegido!==simbolo){fuente?.desconectar();fuente=null;activo=false;simbolo=elegido;el('simbolo').value=simbolo;observaciones=null;ultimo=null;cargar();el('conectar').hidden=false;el('desconectar').hidden=true;}
  const t=ahora(),p=parametros(),d=diario(),todas=getReglasPorContrato()[simbolo]||{},nombres=[...new Set((todas.reglas||[]).map(r=>r.lista))],selector=el('lista');
  if(JSON.stringify([...selector.options].map(o=>o.value).filter(Boolean))!==JSON.stringify(nombres)){const elegida=selector.value;selector.replaceChildren();for(const n of ['',...nombres]){const o=document.createElement('option');o.value=n;o.textContent=n||'Elige una lista con objetivo';selector.append(o);}if(nombres.includes(elegida))selector.value=elegida;else if(nombres.length===1)selector.value=nombres[0];}
  const nombre=selector.value,c=todas.cfg?.[nombre]||{},paquete=opciones.getDatos?.()||fuente?.leer(simbolo,p.contrato_vencimiento),obs=opciones.getObservaciones?.()||observaciones;
  const vigente=obs&&obs.simbolo===simbolo&&finito(obs.ahora_ms)&&obs.ahora_ms<=t&&t-obs.ahora_ms<=5000&&obs.contrato_vencimiento===p.contrato_vencimiento;
  const telem=opciones.getTelemetria?.()||(paquete?.telemetria?.feed?.[simbolo]?paquete.telemetria:telemetria||paquete?.telemetria);actualizarVencimiento(telem);p.contrato_vencimiento=root.querySelector('[data-p=contrato_vencimiento]').value;
  const datosBase=paquete?.datos||(vigente?obs.datos:null)||{},datos=c.sosten?{...datosBase,sosten:observarSosten(c.sosten,datosBase,p.contrato_vencimiento,t)}:datosBase,config={...opciones.config,riesgo_max_simultaneo_indices_usd:p.riesgo_max_simultaneo_indices_usd};
  const entrada={ahora_ms:t,simbolo,contrato_vencimiento:p.contrato_vencimiento,contrato_confirmado:!pendienteConfirmacion,fuente:paquete?.fuente||{tipo:fuente?.tipo||'QUANTOWER_LOCAL'},datos_sinteticos:paquete?.datos_sinteticos===true||vigente&&obs.datos_sinteticos===true,datos,telemetria:telem,diario:d,riesgo:p,config,lista:{id:nombre,objetivo:c.objetivo,sosten:c.sosten,nivel:c.nivel??p.entrada,reglas:(todas.reglas||[]).filter(r=>r.lista===nombre),...(c.playbook?{playbook:c.playbook}:{})},aprobaciones:{fase3:false,fase6:false,fase7:false},observaciones_clc:vigente?obs:undefined};
  mostrar(evaluarEscaner(entrada));
  const clc=evaluarCLC({...((vigente&&obs)||{}),simbolo,ahora_ms:t,feed:{...telem?.feed?.[simbolo],disponible:Boolean(telem?.feed?.[simbolo]),corte_activo:Boolean(telem?.corte_activo)},diario:d,aprobaciones:entrada.aprobaciones});el('playbooks').replaceChildren();for(const [id,pb]of Object.entries(clc.playbooks||{})){const v=document.createElement('p');v.textContent=(pb.completo?'✓ ':'— ')+id+' · '+pb.cumplidas+'/'+pb.total;el('playbooks').append(v);}
  const roll=avisoRollover({contrato_vencimiento:p.contrato_vencimiento,vencimiento_ms:c.vencimiento_ms,ahora_ms:t});texto('rollover',roll.advertencia?roll.advertencia+' · '+roll.motivo:'');
  const avance=progresoDiario(d.operaciones,get('nq2.repeticiones',[]));texto('diario',`${avance.operaciones} operaciones · meta 20: ${avance.meta20?'✓':'pendiente'} · meta 30: ${avance.meta30?'✓':'pendiente'} · ${avance.sesiones_repeticion} repeticiones · dentro del plan: ${avance.dentro_plan_pct==null?'sin etiquetas':avance.dentro_plan_pct.toFixed(1)+'%'}`);
  el('revision').hidden=!opciones.getReplaySession?.();
  const metas=[];if(avance.meta30)metas.push('Meta de 30 operaciones registrada; el laboratorio aún exige días completos y costos netos.');else if(avance.meta20)metas.push('Meta de 20 operaciones registrada; revisar la regla por setup.');
  if(avance.setup20.length)metas.push('Setup con 20 registros: '+avance.setup20.join(', '));texto('metas',metas.join(' '));
  texto('diario',el('diario').textContent+` · repeticiones dentro del plan: ${avance.repeticiones_dentro_plan_pct==null?'sin etiquetas':avance.repeticiones_dentro_plan_pct.toFixed(1)+'%'} (meta 90%)`);

  if(activo||opciones.getDatos||vigente&&obs.datos)void motor.paso(entrada).then(q=>{if(!desechado&&turno===revisionPintura)mostrar(q);});
 }
 async function leer(){if(!activo||ocupado||desechado)return;ocupado=true;try{await fuente?.refrescarEstado();}finally{ocupado=false;pintar();}}
 async function conectarFuente(){try{const inicial=parametros();if(inicial.fuente==='QUANTOWER_LOCAL'&&(!inicial.contrato_vencimiento||pendienteConfirmacion)){await leerIdentidad();if(pendienteConfirmacion||!parametros().contrato_vencimiento)return;}fuente?.desconectar();const p=parametros();fuente=(opciones.crearFuente||crearFuenteDatos)({tipo:p.fuente||'QUANTOWER_LOCAL',ahora,transporte:opciones.transporteRithmic,eventos:opciones.eventosReplay||[]});const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(Audio&&!contextoAudio)contextoAudio=new Audio();const r=await fuente.conectar({simbolo,contrato_vencimiento:p.contrato_vencimiento});if(r.estado==='bloqueado por entorno')throw Error(r.motivo);activo=true;el('conectar').hidden=true;el('desconectar').hidden=false;pintar();}catch(error){activo=false;texto('motivo',error.message);}}
 el('conectar').onclick=conectarFuente;
 el('confirmar-vencimiento').onclick=async()=>{const recibido=vencimientoRecibido(opciones.getTelemetria?.()||ultimaTelemetria,simbolo,ahora());if(!propuesto||recibido?.contrato_vencimiento!==propuesto.contrato_vencimiento){pintar();return;}const campo=root.querySelector('[data-p=contrato_vencimiento]');campo.value=recibido.contrato_vencimiento;campo.dispatchEvent(new Event('change',{bubbles:true}));if(!opciones.getDatos)await conectarFuente();};
 el('desconectar').onclick=()=>{activo=false;fuente?.desconectar();fuente=null;telemetria=null;pausarSnapshot();el('conectar').hidden=false;el('desconectar').hidden=true;pintar();};
 el('observaciones').onchange=async()=>{try{const f=el('observaciones').files[0];if(!f)return;if(f.size>1000000)throw Error('Archivo demasiado grande');observaciones=JSON.parse(await f.text());pintar();}catch{observaciones=null;texto('motivo','No se pudo leer el snapshot local');}};
 root.addEventListener('nqa-clc-observaciones',e=>{observaciones=e.detail;pintar();});root.addEventListener('change',e=>{if(e.target.matches('[data-p]')){if(e.target.dataset.p==='contrato_vencimiento'){pendienteConfirmacion=false;propuesto=null;const contrato=e.target.value,fuenteElegida=parametros().fuente,cfg=get(clave()+'.'+contrato,{});for(const i of inputs)if(!['contrato_vencimiento','fuente'].includes(i.dataset.p))i.value=cfg.parametros?.[i.dataset.p]??(i.dataset.p==='dll_diaria'?200:i.tagName==='SELECT'?i.options[0].value:'');root.querySelector('[data-p=fuente]').value=fuenteElegida;}guardar();if(['contrato_vencimiento','fuente'].includes(e.target.dataset.p)){activo=false;fuente?.desconectar();fuente=null;el('conectar').hidden=false;el('desconectar').hidden=true;}pintar();}else if(e.target===el('simbolo')||e.target===el('lista'))pintar();});
 el('copiar').onclick=async()=>{if(!ultimo)return;try{await navigator.clipboard.writeText(JSON.stringify(ultimo,null,2));texto('aviso','JSON copiado · sin perfil, claves ni snapshots');}catch{texto('aviso','El navegador no permitió copiar');}};
 el('registrar-revision').onclick=()=>{const sesion=opciones.getReplaySession?.();if(!sesion)return;set('nq2.repeticiones',registrarRevision(get('nq2.repeticiones',[]),sesion,el('revision-plan').checked,ahora()));pintar();texto('aviso','Sesión revisada registrada; no se duplica por ID.');};
 cargar();pintar();const timer=setInterval(()=>{if(!root.isConnected)return destruir();if(activo)void leer();else pintar();},2500);function destruir(){desechado=true;clearInterval(timer);fuente?.desconectar();void contextoAudio?.close();}
 // La copia confirmada sobrevive al cambio de F10 a Diario en esta ventana; sin timer ni red al abrir.
 return {pintar,destruir,guardarSnapshotSiConectado,cargarObservaciones:v=>{observaciones=v;pintar();},resultado:()=>ultimo,historial:()=>historiaAlertas.map(p=>presentarAlerta(p,ahora()))};
}
