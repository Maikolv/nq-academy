import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sesionDia } from '../bridge/calendario.mjs';
import { avisoCorte, tocaRevisar, ultimoDiaCerrado, fechaLocal } from '../bridge/supervision.mjs';
import { revisarArchivo, revisarDia, ventana, crearRevision } from '../bridge/revisar-dia.mjs';
const temporal = t => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'nqa-sintetico-')); t.after(() => fs.rmSync(d, { recursive: true, force: true })); return d; };
test('Festivos: Navidad y Año Nuevo no producen aviso ni revisión de una sesión inexistente', () => {
  for (const dia of ['2026-12-25', '2027-01-01']) {
    const ahora = new Date(dia + 'T08:27:00-06:00').getTime();
    assert.equal(sesionDia(dia).sin_sesion, true); assert.equal(avisoCorte(ahora, ahora - 600000, false), false);
    assert.equal(tocaRevisar(new Date(dia + 'T15:01:00-06:00').getTime(), ''), ''); assert.equal(ventana('eventos-' + dia + '.jsonl'), null);
  }
  assert.equal(fechaLocal(ultimoDiaCerrado(new Date('2026-12-25T16:00:00-06:00'))), '2026-12-24');
});
test('24-dic: grabación hasta 12:15 y revisión desde 12:16, sin alarma tras el cierre', () => {
  const t = (h, m) => Date.UTC(2026, 11, 24, h + 6, m), v = ventana('eventos-2026-12-24.jsonl');
  assert.equal((v[1] - v[0]) / 3600000, 3.75);
  assert.equal(avisoCorte(t(12, 14), t(12, 0), false), true); assert.equal(avisoCorte(t(12, 15), t(12, 0), false), false);
  assert.equal(tocaRevisar(t(12, 15), ''), ''); assert.equal(tocaRevisar(t(12, 16), ''), '2026-12-24');
  assert.equal(sesionDia('2026-02-30'), null);
});
test('A9: lector por líneas coincide con el acumulador y comunica duraciones exactas', async t => {
  const dir = temporal(t), f = path.join(dir, 'eventos-2026-12-21.jsonl'), [ini, fin] = ventana(f);
  const ev = [{ type: 'trade', symbol: 'MNQ', recv: ini + 30000 }, { type: 'book', symbol: 'MNQ', recv: ini + 120001 }];
  fs.writeFileSync(f, ev.map(e => JSON.stringify(e)).join('\n') + '\nlinea-invalida');
  const r = await revisarArchivo(f, 'MNQ'); assert.deepEqual(r, revisarDia(ev, ini, fin, 'MNQ'));
  assert.equal(r.cortes[0].duracion_ms, 90001); assert.equal(r.duracion_grabada_ms, 90001);
  const a = crearRevision(ini, fin, 'MNQ'); for (const e of ev) a.evento(e); assert.deepEqual(a.resultado(), r);
});
test('A9: un millón de registros sintéticos se revisa con heap limitado a 32 MB', t => {
  const d = temporal(t), f = path.join(d, 'eventos-2026-12-21.jsonl'), ini = ventana(f)[0], fd = fs.openSync(f, 'w');
  const bloque = (JSON.stringify({ type: 'trade', symbol: 'MNQ', recv: ini }) + '\n').repeat(10000);
  try { for (let i = 0; i < 100; i++) fs.writeSync(fd, bloque); } finally { fs.closeSync(fd); }
  const r = spawnSync(process.execPath, ['--max-old-space-size=32', fileURLToPath(new URL('../bridge/revisar-dia.mjs', import.meta.url)), f, '--simbolo', 'MNQ'], { encoding: 'utf8', timeout: 30000 });
  assert.equal(r.status, 2, r.stderr); assert.match(r.stdout, /Operaciones: 1000000/);
});
test('A6: arnés ejecutable del emisor original, sin Quantower ni red', { skip: process.platform !== 'win32' }, t => {
  const d = temporal(t), exe = path.join(d, 'EnvioHarness.dll'), framework = path.join(process.env.WINDIR, 'Microsoft.NET', 'Framework64', 'v4.0.30319');
  const source = fileURLToPath(new URL('../bridge/quantower/Envio.cs', import.meta.url)), antes = fs.readFileSync(source);
  const c = spawnSync(path.join(framework, 'csc.exe'), ['/nologo', '/target:library', '/out:' + exe, '/r:' + path.join(framework, 'System.Net.Http.dll'), source, fileURLToPath(new URL('./fixtures/EnvioHarness.cs', import.meta.url))], { encoding: 'utf8', timeout: 15000 });
  assert.equal(c.status, 0, c.stdout + c.stderr);
  const driver = "$a=[Reflection.Assembly]::LoadFrom('" + exe.replace(/'/g, "''") + "');$m=$a.GetType('EnvioHarness').GetMethod('Main',[Reflection.BindingFlags]'Static,NonPublic');exit ([int]$m.Invoke($null,$null))";
  const r = spawnSync('powershell.exe', ['-NoProfile', '-Command', driver], { encoding: 'utf8', timeout: 45000, windowsHide: true }); assert.equal(r.status, 0, String(r.error || '') + r.stdout + r.stderr); assert.match(r.stdout, /umbral original 60 s/); assert.match(r.stdout, /OK vencimientos reales: nombre\/id\/descripcion, cuatro raices y cambio de contrato/);assert.match(r.stdout,/OK cuatro contratos: rafaga, consulta bloqueada y reintento sin vaciar cola/); assert.deepEqual(fs.readFileSync(source), antes);
});

test('Recepción: ráfaga de cuatro contratos y respuesta perdida no duplican lotes',async()=>{
 const {crearRecepcionLotes}=await import('../bridge/puente.mjs'),r=crearRecepcionLotes(()=>1000),eventos=[],ingest=l=>{eventos.push(JSON.parse(l));return true;};
 for(const [i,s]of ['NQ','MNQ','ES','MES'].entries()){
  const id=(i+1).toString(16).padStart(32,'0'),body=Array.from({length:2000},(_,n)=>JSON.stringify({type:'trade',symbol:s,contract:s+'H7',price:100,size:1,side:'B',time:n+1})).join('\n');
  r.iniciar();assert.equal(r.procesar(id+':1',body,ingest).dato.accepted,2000);
  r.iniciar();assert.equal(r.procesar(id+':1',body,ingest).dato.repetido,true);
  assert.equal(r.procesar(id+':1',body+'\n{}',ingest).codigo,409);
  assert.equal(r.procesar(id+':2','{"type":"book","symbol":"'+s+'"}',ingest).dato.accepted,1);
  assert.equal(r.procesar(id+':1',body,ingest).dato.repetido,true);
 }
 for(const s of ['NQ','MNQ','ES','MES'])assert.equal(eventos.filter(e=>e.symbol===s&&e.type==='trade').length,2000);
 assert.equal(r.estado.eventos_aceptados,8004);assert.equal(r.estado.repeticiones,8);assert.equal(r.estado.conflictos,4);assert.equal(r.procesar('invalido','{}',ingest).codigo,400);
});
test('A8: redirección cmd UTF-8 conserva acentos nuevos, sin reescribir el registro histórico', { skip: process.platform !== 'win32' }, t => {
  const d = temporal(t), script = path.join(d, 'acentos.js'), salida = path.join(d, 'salida.log'); fs.writeFileSync(script, "process.stderr.write('Revisión: grabación y último corte\\n')");
  const lote = path.join(d, 'acentos.cmd'); fs.writeFileSync(lote, '@chcp 65001>nul\r\n@"' + process.execPath + '" "' + script + '" 2> "' + salida + '"\r\n');
  const r = spawnSync('cmd.exe', ['/d', '/c', lote], { windowsHide: true, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr); assert.equal(fs.readFileSync(salida, 'utf8'), 'Revisión: grabación y último corte\n');
});
test('A10: testigo usa NotifyIcon sin ventanas ni globos y el script es válido', t => {
  const f = fileURLToPath(new URL('../bridge/aviso-bandeja.ps1', import.meta.url)), s = fs.readFileSync(f, 'utf8');
  assert.match(s, /NotifyIcon/); assert.doesNotMatch(s, /MessageBox|ShowBalloonTip|\.Show\(/); assert.match(s, /corte_activo/);
  if (process.platform === 'win32') { const r = spawnSync('powershell.exe', ['-NoProfile', '-Command', "$t=$null;$e=$null;[System.Management.Automation.Language.Parser]::ParseFile('" + f.replace(/'/g, "''") + "',[ref]$t,[ref]$e)|Out-Null;if($e.Count){$e|Out-String|Write-Output;exit 1}"], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stdout + r.stderr); }
});
test('A7 y telemetría: /estado da hora local y JSON por símbolo; rechaza origen extraño', async t => {
  const d = temporal(t), prog = path.join(d, 'programa'); fs.mkdirSync(path.join(prog, 'bridge'), { recursive: true });
  for (const f of ['puente.mjs', 'supervision.mjs', 'laboratorio-auto.mjs', 'calendario.mjs', 'flujo.mjs', 'revisar-dia.mjs','niveles-sesion.mjs']) fs.copyFileSync(new URL('../bridge/' + f, import.meta.url), path.join(prog, 'bridge', f));
  let mensajes = '', puerto = 0;
  const hijo = spawn(process.execPath, [path.join(prog, 'bridge', 'puente.mjs'), '--port', '0'], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
  hijo.stderr.on('data', b => { mensajes += b; puerto = Number(/Abre la página en http:\/\/127\.0\.0\.1:(\d+)/.exec(mensajes)?.[1] || 0); });
  const salida = new Promise(r => hijo.once('exit', r));
  try {
    for (let i = 0; !puerto && i < 100; i++) await new Promise(r => setTimeout(r, 30));
    assert.ok(puerto > 0, mensajes); const base = `http://127.0.0.1:${puerto}`;
    const r = await fetch(base + '/estado');
    assert.match(await r.text(), /Inicio \(hora local\):/);
    const time = Date.now(); const p = await fetch(base + '/push', { method: 'POST', body: JSON.stringify({ type: 'trade', symbol: 'MNQ', contract:'MNQH7', price: 100, size: 1, side: 'B', time }) }); assert.equal((await p.json()).accepted, 1);
    const j = await (await fetch(base + '/estado', { headers: { Accept: 'application/json', Origin: 'https://maikolv.github.io' } })).json();
    assert.ok(j.feed.MNQ.ultimo_tick_ms >= time); assert.ok(j.feed.MNQ.latencia_ms >= 0); assert.equal(j.feed.NQ, undefined); assert.ok(j.inicio_local); assert.equal(JSON.stringify(j).includes('price'), false);
    const mnq = j.feed.MNQ.ultimo_tick_ms;
    for (const symbol of ['NQ', 'ES', 'MES']) {
      const r = await fetch(base + '/push', { method: 'POST', body: JSON.stringify({ type: 'trade', symbol, contract:symbol+'H7', price: 100 + symbol.length, size: 1, side: 'B', time: Date.now() }) }); assert.equal((await r.json()).accepted, 1);
      const estado = await (await fetch(base + '/estado', { headers: { Accept: 'application/json' } })).json(); assert.ok(estado.feed[symbol].ultimo_tick_ms); assert.equal(estado.feed.MNQ.ultimo_tick_ms, mnq);
    }
    const cuatro = await (await fetch(base + '/estado', { headers: { Accept: 'application/json' } })).json(); assert.deepEqual(Object.keys(cuatro.feed).sort(), ['ES', 'MES', 'MNQ', 'NQ']);
    for(const s of ['NQ','MNQ','ES','MES']){assert.equal(cuatro.feed[s].contrato_vencimiento,s+'H7');assert.ok(cuatro.feed[s].vencimiento_recibido_ms>=time);}
    const enviar=async e=>{const r=await fetch(base+'/push',{method:'POST',body:JSON.stringify(e)});assert.equal((await r.json()).accepted,1);return(await fetch(base+'/estado',{headers:{Accept:'application/json'}})).json();};
    const historia=await enviar({type:'bar',symbol:'NQ',contract:'NQM7',t:Date.now(),o:100,h:101,l:99,c:100,v:1});assert.equal(historia.feed.NQ.contrato_vencimiento,'NQH7','el historial no declara el activo');
    const libro=await enviar({type:'book',symbol:'NQ',contract:'NQM7',time:Date.now(),bids:[[100,1]],asks:[[100.25,1]]});assert.equal(libro.feed.NQ.contrato_vencimiento,'NQM7');assert.equal(libro.feed.MNQ.contrato_vencimiento,'MNQH7');
    const alias=await enviar({type:'trade',symbol:'NQ',contract:'NQ',time:Date.now(),price:100,size:1,side:'B'});assert.equal(alias.feed.NQ.contrato_vencimiento,null);assert.equal(alias.feed.NQ.vencimiento_recibido_ms,null);
    const niveles=await fetch(base+'/niveles-sesion');assert.equal(niveles.status,200);assert.equal((await niveles.json()).estado,'INACTIVO','sin grabación no se inicia ningún lector');assert.equal((await fetch(base+'/niveles-sesion',{headers:{Origin:'https://app.tradesea.ai'}})).status,403,'la página no consulta HTTP: lo hace el service worker');
    assert.equal((await fetch(base + '/estado', { headers: { Origin: 'https://desconocido.invalid' } })).status, 403);
  } finally { hijo.kill(); await salida; }
});
