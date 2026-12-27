import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { conNavegador, navegador } from './fixtures/navegador.mjs';

test('Documentos Chrome: F6 importa texto sin ejecutar HTML, persiste y omite duplicados', { skip: !navegador || typeof WebSocket === 'undefined', timeout: 90000 }, async t => {
  await conNavegador(async ({ evaluar, enviar, pausa, perfilTemporal }) => {
    t.diagnostic('Navegador listo para F6');
    const backups = path.join(perfilTemporal, 'copias-documentos'); fs.mkdirSync(backups);
    await enviar('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: backups });
    await evaluar('localStorage.clear(); window.confirm=()=>true; biblioteca(); document.querySelector("#documentos-locales details").open=true;');
    t.diagnostic('F6 preparado');
    const doc = { app: 'nq-academy-documento', v: 1, id: 'a'.repeat(64), title: 'Mi documento', text: '<img src=x onerror="window.noEjecutar=1">Contenido propio', source: { filename: 'apunte.wav', url: 'https://fuente.invalid/original', parser: 'faster-whisper', version: '1.2.1-base-int8-es' }, createdAt: '2026-12-26T12:00:00Z' };
    const load = async () => {
      await evaluar(`(()=>{const dt=new DataTransfer();dt.items.add(new File([${JSON.stringify(JSON.stringify(doc))}],'documento.json',{type:'application/json'}));const input=document.querySelector('[data-doc-file]');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      for (let i = 0; i < 100; i++) { if (await evaluar('document.querySelector("[data-doc-status]").textContent.includes("documentos nuevos")')) return; await pausa(30); }
      throw Error('No apareció la vista previa del documento');
    };
    await load(); assert.equal(await evaluar('localStorage.getItem("nqa.documentos.v1")'), null);
    t.diagnostic('Vista previa lista');
    assert.equal(await evaluar('document.querySelector("[data-doc-text]").textContent'), doc.text);
    assert.equal(await evaluar('typeof window.noEjecutar'), 'undefined'); assert.equal(await evaluar('document.querySelector("[data-doc-text] img")'), null);
    await evaluar('document.querySelector("[data-doc-save]").click()');
    t.diagnostic('Importación confirmada');
    assert.equal(await evaluar('JSON.parse(localStorage.getItem("nqa.documentos.v1")).documents.length'), 1);
    assert.equal(await evaluar('localStorage.getItem("nq2.sync")'), null);
    for (let i = 0; i < 100 && !fs.readdirSync(backups).some(f => f.endsWith('.json')); i++) await pausa(30);
    const backup = fs.readdirSync(backups).find(f => f.endsWith('.json')); assert.ok(backup, 'copia de biblioteca realmente descargada');
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(backups, backup), 'utf8')).documents, []);
    await evaluar('biblioteca();document.querySelector("#documentos-locales details").open=true;');
    await load(); assert.equal(await evaluar('document.querySelector("[data-doc-save]").disabled'), true);
    assert.match(await evaluar('document.querySelector("[data-doc-status]").textContent'), /0 documentos nuevos; 1 duplicados/);
    await evaluar('document.querySelector("[data-doc-open]").click()');
    assert.match(await evaluar('document.querySelector("[data-doc-source]").textContent'), /https:\/\/fuente.invalid\/original/);
  }, { superficies: true, ruta: '/#biblioteca', plazo_ms: 45000 });
});
