// Calidad de los DOS esquemas autorizados. MBP-10 no acredita reconstrucción MBO.
import fs from 'node:fs';import path from 'node:path';import {readRaw} from './flujo.mjs';import {salidaExterna} from './laboratorio.mjs';
// https://databento.com/docs/conventions/common-fields-enums-types#flags
export const FLAGS={LAST:128,TOB:64,SNAPSHOT:32,MBP:16,BAD_TS_RECV:8,MAYBE_BAD_BOOK:4};
const tiempo=s=>/^\d{15,}$/.test(s||'')?Number(BigInt(s)/1000000n):Date.parse(s);
export async function calidadDatabento(dir){
 if(!salidaExterna(path.resolve(dir)))throw Error('Calidad y datos fuera del repositorio');
 const piezas=fs.readdirSync(dir).filter(f=>/^2026-12-21_\d{4}-\d{4}\.(trades|mbp-10)\.csv\.zst$/.test(f)).sort(),resultados=[];
 for(const f of piezas){
  let cols;const r={archivo:f,filas:0,invalidas:0,fuera_ventana:0,retrocesos:0,flags:Object.fromEntries(Object.keys(FLAGS).map(k=>[k,0])),primero_ms:null,ultimo_ms:null,snapshots_mbp_validos:0,libros_cruzados:0,flags_ausentes:0};
  let previo=null;
  await readRaw(path.join(dir,f),{line(linea){if(!linea.trim())return;const a=linea.split(',');if(!cols){cols=a.map(c=>c.replace(/^\uFEFF/,''));return;}r.filas++;const v=k=>a[cols.indexOf(k)],t=tiempo(v('ts_event')),flags=v('flags');
   if(!Number.isFinite(t)){r.invalidas++;return;}if(t<Date.parse('2026-12-21T14:30Z')||t>=Date.parse('2026-12-21T21:00Z'))r.fuera_ventana++;
   if(previo!==null&&t<previo)r.retrocesos++;previo=t;r.primero_ms=Math.min(r.primero_ms??t,t);r.ultimo_ms=Math.max(r.ultimo_ms??t,t);
   if(flags==null||flags===''||!Number.isInteger(+flags)||+flags<0||+flags>255)r.flags_ausentes++;else for(const [k,bit]of Object.entries(FLAGS))if(+flags&bit)r.flags[k]++;
   if(f.includes('.mbp-10.')){
    const niveles=Array.from({length:10},(_,i)=>String(i).padStart(2,'0'));
    const presentes=niveles.every(i=>['bid_px_','ask_px_','bid_sz_','ask_sz_'].every(p=>cols.includes(p+i)));
    const bid=+v('bid_px_00'),ask=+v('ask_px_00');if(bid>ask)r.libros_cruzados++;
    const valido=presentes&&bid>0&&ask>=bid&&ask<1e8&&niveles.every(i=>['bid','ask'].every(l=>{const sz=+v(l+'_sz_'+i),px=+v(l+'_px_'+i);return Number.isFinite(sz)&&sz>=0&&(sz===0||(px>0&&px<1e8));}));
    if(valido)r.snapshots_mbp_validos++;else r.invalidas++;
   }else if(!(+v('price')>0&&+v('price')<1e8&&+v('size')>0&&['A','B','N'].includes(v('side'))))r.invalidas++;
  }});resultados.push(r);
 }
 const tipos=['trades','mbp-10'],completas=tipos.every(tipo=>{
  const p=resultados.filter(r=>r.archivo.includes('.'+tipo+'.'));return p.length===13&&p.every(r=>r.filas>0&&r.invalidas===0&&r.fuera_ventana===0&&r.flags_ausentes===0&&r.flags.BAD_TS_RECV===0&&r.flags.MAYBE_BAD_BOOK===0&&r.libros_cruzados===0);
 });
 const informe={estado:completas?'REVISADO_CON_LIMITACIONES':'REVISAR_CALIDAD',dia:'2026-12-21',simbolo:'MNQ.c.0',dataset:'GLBX.MDP3',mbo:'NO_AUTORIZADO_NO_VALIDADO',limitacion:'MBP-10 contiene fotos agregadas; no reconstruye órdenes MBO ni certifica feed sin pérdidas.',resultados};
 fs.writeFileSync(path.join(dir,'fase3-calidad-2026-12-21.json'),JSON.stringify(informe,null,2));fs.writeFileSync(path.join(dir,'fase3-calidad-2026-12-21.md'),`# Fase 3 · MNQ · 2026-12-21\n\n${informe.estado}\n${informe.limitacion}\nMBO: ${informe.mbo}.\n\n${resultados.map(r=>`${r.archivo}: ${r.filas} filas; inválidas ${r.invalidas}; fuera de franja ${r.fuera_ventana}; BAD_TS_RECV ${r.flags.BAD_TS_RECV}; MAYBE_BAD_BOOK ${r.flags.MAYBE_BAD_BOOK}; flags ausentes ${r.flags_ausentes}; retrocesos temporales ${r.retrocesos}; fotos MBP válidas ${r.snapshots_mbp_validos}.`).join('\n')}\n\nSe esperan 13 piezas por esquema; ausencia de flags de error no demuestra ausencia de pérdidas. Fuente: https://databento.com/docs/conventions/common-fields-enums-types#flags\n`);return informe;
}
