// Preferencias locales de dibujo; no forman parte del perfil ni contienen precios.
(function(global){
 function montarPreferencias(documento,almacen){
  const estado=documento.getElementById('niveles-preferencias-estado'),campos={nqaNivelesActivos:documento.getElementById('niveles-activos'),nqaNivelesLondres:documento.getElementById('niveles-londres')};
  almacen.get({nqaNivelesActivos:true,nqaNivelesLondres:false},v=>{campos.nqaNivelesActivos.checked=v.nqaNivelesActivos!==false;campos.nqaNivelesLondres.checked=v.nqaNivelesLondres===true;});
  for(const [clave,nodo]of Object.entries(campos))nodo.addEventListener('change',()=>almacen.set({[clave]:nodo.checked},()=>{estado.textContent='Preferencia guardada; se aplica en la próxima lectura de la pestaña.';}));
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={montarPreferencias};return;}
 const leer=()=>{try{return JSON.parse(localStorage.getItem('nqa-niveles-preferencias')||'{}');}catch{return {};}};
 const almacen=global.chrome?.storage?.local||{get:(d,f)=>f({...d,...leer()}),set:(v,f)=>{const a={...leer(),...v};localStorage.setItem('nqa-niveles-preferencias',JSON.stringify({nqaNivelesActivos:a.nqaNivelesActivos!==false,nqaNivelesLondres:a.nqaNivelesLondres===true}));f();}};
 montarPreferencias(document,almacen);
})(globalThis);
