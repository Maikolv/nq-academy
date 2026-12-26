import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { conNavegador, navegador } from './fixtures/navegador.mjs';

test('CSV Chrome: F9 carga, previsualiza, confirma con copia y reimporta sin duplicar', { skip: !navegador || typeof WebSocket === 'undefined', timeout: 90000 }, async t => {
  await conNavegador(async ({ evaluar, enviar, pausa, perfilTemporal }) => {
    t.diagnostic('Navegador de prueba listo; comprobando F9');
    await enviar('Network.enable'); await enviar('Network.setBlockedURLs', { urls: ['https://*'] });
    const backups = path.join(perfilTemporal, 'copias'); fs.mkdirSync(backups);
    await enviar('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: backups });
    await evaluar('localStorage.clear(); window.confirm=()=>true; diario(); document.querySelector("#j-csv-file").closest("details").open=true;');
    const text = 'fecha,contrato,direccion,entrada,stop,salida,contratos,plan,id,costos_totales_usd\n2026-12-21,MNQ,long,100,90,110,1,si,fixture-1,0.5';
    const load = async () => {
      await evaluar(`(()=>{const dt=new DataTransfer();dt.items.add(new File([${JSON.stringify(text)}],'fixture.csv',{type:'text/csv'}));const input=document.querySelector('#j-csv-file');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      for (let i = 0; i < 100; i++) { if (await evaluar('document.querySelector("#j-csv-preview").textContent.includes("registros")')) return; await pausa(30); }
      throw Error('No apareció la vista previa CSV');
    };
    t.diagnostic('CSV: lectura en navegador');
    await load(); assert.equal(await evaluar('localStorage.getItem("nq2.journal")'), null);
    assert.equal(await evaluar('document.querySelector("#j-csv-save").disabled'), false);
    await evaluar('document.querySelector("#j-csv-save").click()');
    assert.equal(await evaluar('JSON.parse(localStorage.getItem("nq2.journal")).length'), 1);
    assert.match(await evaluar('document.querySelector("#j-csv-preview").textContent'), /Importadas 1/);
    for (let i = 0; i < 100 && !fs.readdirSync(backups).some(f => f.endsWith('.json')); i++) await pausa(30);
    const backup = fs.readdirSync(backups).find(f => f.endsWith('.json')); assert.ok(backup, 'copia JSON realmente descargada');
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(backups, backup), 'utf8')), []);
    await evaluar(`(()=>{const saved=localStorage.getItem('nq2.journal');localStorage.removeItem('nq2.journal');const dt=new DataTransfer();dt.items.add(new File([saved],'respaldo.json',{type:'application/json'}));const input=document.querySelector('#j-imp');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));})()`);
    for(let i=0;i<100;i++){if(await evaluar('document.querySelector("#j-msg").textContent.includes("Copia restaurada")'))break;await pausa(30);}
    assert.equal(await evaluar('JSON.parse(localStorage.getItem("nq2.journal"))[0].costos_totales_usd'),0.5);
    assert.equal(await evaluar('JSON.parse(localStorage.getItem("nq2.journal"))[0].csv_source_id'),'fixture-1');
    await load(); assert.equal(await evaluar('document.querySelector("#j-csv-save").disabled'), true);
    assert.match(await evaluar('document.querySelector("#j-csv-preview").textContent'), /0 nuevos · 1 duplicados/);
    assert.equal(await evaluar('JSON.parse(localStorage.getItem("nq2.journal")).length'), 1);
  }, { superficies: true, ruta: '/#diario', plazo_ms: 45000 });
});
