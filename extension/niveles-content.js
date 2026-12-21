// Aislado: solo despierta al service worker. No consulta HTTP ni APIs del gráfico.
(()=>{
 if(location.origin!=='https://app.tradesea.ai'||window!==window.top||!/^\/trade\/?$/.test(location.pathname))return;
 globalThis.__nqaContenidoNiveles?.detener();let ocupado=false;
 const timer=setInterval(consultar,15000);globalThis.__nqaContenidoNiveles={detener:()=>clearInterval(timer)};
 async function consultar(){if(ocupado)return;ocupado=true;try{await chrome.runtime.sendMessage({tipo:'NQA_NIVELES_SESION'});}catch{clearInterval(timer);}finally{ocupado=false;}}
 void consultar();
})();
