import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
test('Podcasts: inventario de audio y siete reproductores coinciden en ambos sentidos',()=>{
 const raiz=fileURLToPath(new URL('../',import.meta.url)),src=fs.readFileSync(path.join(raiz,'src/engine.js'),'utf8');
 const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),ctx={esc,store:{get:()=>''},regCuadernoHtml:()=>''};
 const {PODCASTS,nblmHtml}=vm.runInNewContext(src.slice(src.indexOf('const NBLM_SRC'),src.indexOf('function biblioteca()'))+';({PODCASTS,nblmHtml})',ctx);
 const recorrer=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(f=>f.isDirectory()?recorrer(path.join(dir,f.name)): [path.relative(path.join(raiz,'audio'),path.join(dir,f.name)).replaceAll(path.sep,'/')]);
 const disco=recorrer(path.join(raiz,'audio')).sort(),lista=Array.from(PODCASTS,p=>p[0]).sort();assert.equal(new Set(lista).size,7);assert.deepEqual(lista,disco,'archivo sin reproductor o reproductor sin archivo');
 const html=nblmHtml([]);assert.equal((html.match(/<audio controls preload="none"/g)||[]).length,7);assert.equal((html.match(/type="audio\/mp4"/g)||[]).length,7);assert.doesNotMatch(html,/Podcasts aún no cargados/);
 for(const p of PODCASTS){assert.match(p[0],/^[a-z0-9-]+\.m4a$/);assert.ok(html.includes('src="audio/'+p[0]+'"'));assert.ok(html.includes(esc(p[1])));const stat=fs.statSync(path.join(raiz,'audio',p[0]));assert.ok(stat.size>0);assert.ok(stat.size<=25*1000000,'avisar antes de publicar archivos mayores de 25 MB');}
});
