import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
test('Fase 7: entorno COT+macro sin controles gamma ni recuperación de niveles operativos antiguos',()=>{
 const src=fs.readFileSync(new URL('../src/flujo.js',import.meta.url),'utf8'),f=vm.runInNewContext(src+';({flowHtml,flowExtraLevels})',{store:{get(){throw Error('No leer gamma operativo');}},REPLAY:{},simSessions:()=>[],MARKET:{ratio:40}});
 assert.match(f.flowHtml(),/COT y macro/);assert.doesNotMatch(f.flowHtml(),/g-form|g-unit|g-zero|g-call|g-put|g-out/);assert.equal(f.flowExtraLevels().length,0);assert.doesNotMatch(src,/function gammaRender/);
});
