// Puerta explícita al laboratorio comparativo. No se llama desde la página ni desde el puente.
import fs from 'node:fs';import path from 'node:path';import readline from 'node:readline';
import {compararCiclos} from './laboratorio-ciclos.mjs';import {revisarArchivo} from './revisar-dia.mjs';
import {compararModosBE} from './laboratorio-be.mjs';import {sesionDia} from './calendario.mjs';
export async function mainComparacion(args) {
 const comparar=args.includes('--comparar-be')?compararModosBE:compararCiclos;
 const opts={},archivos=[],conValor=new Set(['--diario','--config-ciclos','--escenarios','--salida','--simbolo']);
 for(let i=0;i<args.length;i++){const a=args[i];if(a==='--comparar-ciclos'||a==='--comparar-be')continue;if(conValor.has(a)){if(!args[i+1]||args[i+1].startsWith('--'))throw new Error('Falta valor para '+a);opts[a.slice(2)]=args[++i];}else if(a.startsWith('--'))throw new Error('Opción no admitida: '+a);else archivos.push(path.resolve(a));}
 const cfg=opts['config-ciclos']?JSON.parse(fs.readFileSync(opts['config-ciclos'],'utf8')):{},diario=opts.diario?JSON.parse(fs.readFileSync(opts.diario,'utf8')):[];
 const base={diario,perfil:cfg.perfil||'Tradeify25k',configuracion:{...cfg.configuracion,simbolo:opts.simbolo||cfg.configuracion?.simbolo||'MNQ'},es_fuera_de_muestra:Boolean(cfg.es_fuera_de_muestra)};
 const preliminar=comparar(base);
 const nOps=preliminar.meta.n_ops_diario;
 if(archivos.length<3||nOps<30||!opts.escenarios){preliminar.veredicto.compuertas_fallidas.push('Se requieren tres archivos, diario de 30 operaciones y snapshots de escenarios explícitos.');console.log(JSON.stringify(preliminar,null,2));return preliminar;}
 const raiz=path.resolve('C:/datos-locales'),dentro=f=>{const r=path.relative(raiz,path.resolve(f));return r!==''&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
 if(archivos.some(f=>!dentro(f)))throw new Error('Grabaciones reales solo en C:/datos-locales.');
 const salida=path.resolve(opts.salida||path.join(raiz,'comparacion-ciclos.json'));if(!dentro(salida))throw new Error('El informe real solo se guarda en C:/datos-locales.');
 const snapshots=JSON.parse(fs.readFileSync(opts.escenarios,'utf8'));if(!Array.isArray(snapshots)||snapshots.some(x=>!Number.isFinite(x.t)))throw new Error('Snapshots inválidos.');snapshots.sort((a,b)=>a.t-b.t);
 const sesiones=[];for(const f of archivos){const dia=/eventos-(\d{4}-\d{2}-\d{2})\.jsonl$/.exec(f)?.[1];if(!dia)throw new Error('Nombre de grabación inválido.');const calendario=sesionDia(dia);if(!calendario||calendario.sin_sesion||calendario.anticipada||!calendario.calendario_validado)throw new Error('Se requiere sesión regular con calendario validado: '+dia);const informe=path.join(path.dirname(path.dirname(f)),`fase5-${dia}.txt`);if(!fs.existsSync(informe)||!/^COMPLETA:/.test(fs.readFileSync(informe,'utf8')))throw new Error('Falta informe COMPLETA para '+dia);
  const revision=await revisarArchivo(f,base.configuracion.simbolo);if(!revision.completa)throw new Error('La grabación no supera la revisión real: '+dia);
  const eventos=[];let i=0,contexto=null,consumido=-Infinity;for await(const l of readline.createInterface({input:fs.createReadStream(f)})){let e;try{e=JSON.parse(l);}catch{continue;}if(e.type!=='trade'||e.symbol!==base.configuracion.simbolo)continue;const t=e.time||e.recv;while(i<snapshots.length&&snapshots[i].t<=t)contexto=snapshots[i++];const vigente=contexto&&t-contexto.t<=(cfg.vigencia_contexto_ms??60000),c=vigente?contexto:{},senal=vigente&&contexto.t>consumido?contexto.senal_inicio:undefined;if(senal)consumido=contexto.t;const lag=e.recv-t;eventos.push({...c,t,precio:e.price,senal_inicio:senal,feed_ok:c.feed_ok===true&&e.sinHora!==true&&Number.isFinite(e.time)&&Number.isFinite(e.recv)&&lag>=0&&lag<=(cfg.latencia_max_ms??5000)});}
  sesiones.push({dia,completa:true,datos_sinteticos:false,eventos});
 }
 const r=comparar({...base,sesiones});fs.writeFileSync(salida,JSON.stringify(r,null,2));console.log('Comparación OFFLINE guardada en '+salida+' · '+r.veredicto.estado);return r;
}
