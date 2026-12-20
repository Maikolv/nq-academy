// Generado por scripts/build.mjs; editar solo scripts/reglas-alertas.mjs.
// Condiciones de las listas del usuario. Datos ausentes nunca equivalen a false ni a cero.
const finito=x=>typeof x==='number'&&Number.isFinite(x);
const fuentes={cvd:'cinta',delta:'cinta',retC:'libro',retV:'libro',libro:'libro',ice:'icebergs',rvol:'rvol',gamma:'gamma',gex:'gamma'};
export function evaluarRegla(regla,datos={},aprobaciones={},ahora=Date.now()){
 const id=String(regla?.id??''),base={id,estado:'SIN_DATO',motivo:'Falta el dato de la regla',gatillo:regla?.gatillo===true,obligatoria:regla?.obligatoria!==false};
 if(!id||typeof regla.m!=='string')return {...base,motivo:'Identidad o métrica inválida'};
 const fuente=regla.requiere||fuentes[regla.m],bruto=datos.metricas?.[regla.m]??(regla.m==='precio'?datos.precio:undefined);
 const objeto=bruto&&typeof bruto==='object',valor=objeto?bruto.valor:bruto;
 if(objeto&&(bruto.disponible!==true||bruto.estimado===true||finito(bruto.hasta_ms)&&bruto.hasta_ms>ahora))return base;
 if(fuente){
  if(datos.tipo_flujo==='ESTIMADO_OHLC')return {...base,motivo:'El dato estimado no acredita esta condición'};
  if(datos.disponibilidad?.[fuente]!==true&&!(objeto&&bruto.disponible===true))return base;
  if(fuente==='gamma'&&!(aprobaciones.fase3===true&&aprobaciones.fase7===true)||fuente==='icebergs'&&aprobaciones.fase6!==true)return {...base,motivo:'Fase y datos pendientes de autorización/verificación'};
 }
 if(!finito(valor)&&typeof valor!=='boolean')return base;
 const v=regla.v,ops={'>':()=>valor>v,'>=':()=>valor>=v,'<':()=>valor<v,'<=':()=>valor<=v,'=':()=>valor===v,'==':()=>valor===v,'!=':()=>valor!==v,entre:()=>valor>=v&&valor<=regla.v2};
 if(!Object.hasOwn(ops,regla.op)||!finito(v)&&typeof v!=='boolean'||regla.op==='entre'&&(!finito(regla.v2)||v>regla.v2))return {...base,motivo:'Operador o umbral no válido'};
 const cumple=ops[regla.op]();return {...base,estado:cumple?'CUMPLE':'NO_CUMPLE',motivo:cumple?'Condición cumplida':'Condición pendiente',valor};
}
export function evaluarReglas(reglas,datos,aprobaciones,ahora){
 const detalle=(Array.isArray(reglas)?reglas:[]).map(r=>evaluarRegla(r,datos,aprobaciones,ahora));
 const ids=estado=>detalle.filter(r=>r.estado===estado).map(r=>r.id);
 return {detalle,reglas_ok:ids('CUMPLE'),reglas_faltantes:ids('NO_CUMPLE'),reglas_sin_dato:ids('SIN_DATO')};
}
