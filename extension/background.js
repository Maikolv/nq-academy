// Al pulsar el icono se abre el panel lateral. Nada más.
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
const ORIGEN_NIVELES='https://app.tradesea.ai';
function paginaNiveles(url){try{const u=new URL(url);return u.origin===ORIGEN_NIVELES&&/^\/trade\/?$/.test(u.pathname);}catch{return false;}}
async function actualizarNiveles(tabId){
 const destino={tabId,frameIds:[0]};
 await chrome.scripting.executeScript({target:destino,world:'MAIN',files:['niveles-main.js']});
 const opciones=await chrome.storage.local.get({nqaNivelesActivos:true,nqaNivelesLondres:false});let dato={estado:'PAUSADO',contratos:{}};
 if(opciones.nqaNivelesActivos){try{const r=await fetch('http://127.0.0.1:8765/niveles-sesion',{headers:{Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(5000)});dato=r.ok?await r.json():{estado:r.status===404?'PUENTE_ANTERIOR':'ERROR',contratos:{}};}catch{dato={estado:'SIN_PUENTE',contratos:{}};}}
 const r=await chrome.scripting.executeScript({target:destino,world:'MAIN',func:(d,o)=>globalThis.__nqaNiveles?.aplicar(d,o),args:[dato,{londres:opciones.nqaNivelesLondres===true}]});
 return r[0]?.result||{estado:'GRAFICO_NO_ACCESIBLE'};
}
chrome.runtime.onMessage.addListener((mensaje,sender,responder)=>{
 if(mensaje?.tipo!=='NQA_NIVELES_SESION'||!Number.isInteger(sender.tab?.id)||sender.frameId!==0||!paginaNiveles(sender.url))return false;
 void actualizarNiveles(sender.tab.id).then(responder,()=>responder({estado:'NO_DISPONIBLE'}));return true;
});
// Recargar la extensión también activa el contenido en una pestaña ya abierta,
// sin refrescarla, enfocarla, cambiar su URL ni guardar el diseño.
chrome.runtime.onInstalled.addListener(()=>{void chrome.tabs.query({url:ORIGEN_NIVELES+'/*'}).then(tabs=>Promise.all(tabs.filter(t=>paginaNiveles(t.url)).map(t=>chrome.scripting.executeScript({target:{tabId:t.id,frameIds:[0]},world:'ISOLATED',files:['niveles-content.js']}).catch(()=>{})))).catch(()=>{});});
