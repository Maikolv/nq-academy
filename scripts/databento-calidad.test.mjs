import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {calidadDatabento} from '../bridge/databento-calidad.mjs';
test('Calidad: flags combinados por bits, timestamp nano, libro MBP cruzado; nunca inventa snapshot MBO',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nqa-db-quality-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 fs.writeFileSync(path.join(dir,'2026-12-21_0930-1000.trades.csv.zst'),'ts_event,flags,price,size,side\n1797863400000000000,172,100,1,B\n');
 const columnas=['ts_event','flags',...Array.from({length:10},(_,i)=>['bid_px_','ask_px_','bid_sz_','ask_sz_'].map(p=>p+String(i).padStart(2,'0'))).flat()];
 fs.writeFileSync(path.join(dir,'2026-12-21_0930-1000.mbp-10.csv.zst'),columnas.join(',')+'\n'+['2026-12-21T14:30:01Z',160,...Array.from({length:10},()=>[101,100,1,1]).flat()].join(',')+'\n');
 const r=await calidadDatabento(dir),tr=r.resultados.find(x=>x.archivo.includes('.trades.')),mb=r.resultados.find(x=>x.archivo.includes('.mbp-10.'));assert.equal(tr.flags.LAST,1);assert.equal(tr.flags.BAD_TS_RECV,1);assert.equal(tr.flags.MAYBE_BAD_BOOK,1);assert.equal(mb.libros_cruzados,1);assert.equal(mb.snapshots_mbp_validos,0);assert.equal(r.estado,'REVISAR_CALIDAD');assert.equal(r.mbo,'NO_AUTORIZADO_NO_VALIDADO');assert.match(fs.readFileSync(path.join(dir,'fase3-calidad-2026-12-21.md'),'utf8'),/no reconstruye órdenes MBO/);
});
