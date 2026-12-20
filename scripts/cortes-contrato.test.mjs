import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { crearSupervision } from '../bridge/supervision.mjs';

const contratos = ['NQ', 'MNQ', 'ES', 'MES'];
const hora = (dia, h, m, s = 0) => Date.UTC(2026, 11, dia, h + 6, m, s);
const vaciar = () => new Promise(resolve => setImmediate(resolve));
function temporal(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nqa-cortes-contrato-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));
  return dir;
}
function preparar(t, { inicio = hora(21, 8, 15), activo = true, sonido } = {}) {
  const dir = temporal(t), grabar = path.join(dir, 'eventos'); fs.mkdirSync(grabar);
  let reloj = inicio; const sonidos = [], registro = [];
  const supervisor = crearSupervision({ grabar, activo, ahora: () => reloj,
    revisar: async () => ({ codigo: 2, texto: 'INCOMPLETA: prueba sintética\n' }),
    laboratorio: async () => ({ estado: 'EN_ESPERA', motivo: 'Prueba sintética' }),
    registrar: texto => registro.push(texto),
    sonido: async corte => { sonidos.push(corte.symbol); return sonido ? sonido(corte) : { ok: true, detalle: 'simulado; no se reproduce audio' }; }
  });
  return { ...supervisor, sonidos, registro, reloj: t => { reloj = t; },
    dato: (symbol, type = 'trade') => supervisor.recibido({ symbol, type }),
    pulso: async () => { await supervisor.pulso(); await vaciar(); }
  };
}

test('Cortes: cada contrato silencioso avisa aunque los otros tres sigan recibiendo', async t => {
  for (const ausente of contratos) {
    const s = preparar(t);
    s.reloj(hora(21, 8, 32, 1));
    for (const symbol of contratos.filter(c => c !== ausente)) s.dato(symbol);
    await s.pulso();
    assert.deepEqual(s.sonidos, [ausente]);
    assert.deepEqual(s.estado.cortes_activos, [ausente]);
    assert.equal(s.estado.corte_activo, false, 'un contrato caído no degrada globalmente los otros');
    assert.equal(s.estado.por_contrato[ausente].ultimoDato, null, 'también vigila un contrato que nunca llegó');
    assert.equal(s.estado.por_contrato[ausente].ultimoCorte.desde, hora(21, 8, 30));
    assert.ok(s.registro.some(linea => linea.startsWith(ausente + ': sin datos')));
    assert.match(s.texto(), new RegExp(ausente + ': último dato no recibido; último corte .*sin recuperar; sonido comando completado'));
    await Promise.all([s.pulso(), s.pulso()]);
    assert.deepEqual(s.sonidos, [ausente], 'no repite en pulsos concurrentes');
  }
});

test('Cortes: solo el propio trade/libro recupera y rearma; las velas no ocultan cortes', async t => {
  const s = preparar(t, { inicio: hora(21, 8, 30) });
  for (const symbol of contratos) s.dato(symbol);
  s.reloj(hora(21, 8, 32)); await s.pulso(); assert.deepEqual(s.sonidos, [], 'el límite es mayor de 120 s');
  s.reloj(hora(21, 8, 32, 1)); await s.pulso();
  assert.deepEqual(s.sonidos, contratos); assert.equal(s.estado.corte_activo, true);
  const corteES = s.estado.por_contrato.ES.ultimoCorte;
  assert.equal(s.dato('ES', 'bar'), false); assert.equal(s.dato('YM'), false); assert.equal(s.recibido(), false);
  s.dato('NQ'); s.dato('MNQ', 'book'); s.dato('MES');
  assert.deepEqual(s.estado.cortes_activos, ['ES']); assert.equal(corteES.hasta, null);
  s.reloj(hora(21, 8, 33)); s.dato('ES', 'book');
  assert.equal(corteES.hasta, hora(21, 8, 33)); assert.deepEqual(s.estado.cortes_activos, []);
  s.reloj(hora(21, 8, 35, 1));
  for (const symbol of ['NQ', 'MNQ', 'MES']) s.dato(symbol);
  await s.pulso();
  assert.deepEqual(s.sonidos, [...contratos, 'ES']);
  assert.notEqual(s.estado.por_contrato.ES.ultimoCorte, corteES);
  assert.equal(s.estado.por_contrato.ES.ultimoCorte.desde, hora(21, 8, 33));
});

test('Cortes: arranque durante sesión concede dos minutos, sin inventar datos recibidos', async t => {
  const s = preparar(t, { inicio: hora(21, 10, 0) });
  s.reloj(hora(21, 10, 2)); await s.pulso(); assert.deepEqual(s.sonidos, []);
  s.reloj(hora(21, 10, 2, 1)); await s.pulso(); assert.deepEqual(s.sonidos, contratos);
  for (const p of Object.values(s.estado.por_contrato)) { assert.equal(p.ultimoDato, null); assert.equal(p.ultimoCorte.desde, hora(21, 10, 0)); }
});

test('Cortes: no suena fuera de sesión, fin de semana, festivo ni tras cierre reducido', async t => {
  for (const [dia, h, m] of [[20, 12, 0], [21, 8, 29], [21, 15, 0], [24, 12, 15], [25, 10, 0]]) {
    const s = preparar(t, { inicio: hora(dia, 7, 0) }); s.reloj(hora(dia, h, m));
    await s.pulso(); assert.deepEqual(s.sonidos, [], `${dia}: ${h}:${m}`);
  }
});

test('Cortes: un corte sin recuperar vuelve a avisar en la siguiente sesión, sin recuperación ficticia', async t => {
  const s = preparar(t); s.reloj(hora(21, 8, 32, 1)); await s.pulso();
  const anterior = s.estado.por_contrato.MES.ultimoCorte;
  s.reloj(hora(22, 8, 32)); await s.pulso(); assert.equal(s.sonidos.length, 4);
  s.reloj(hora(22, 8, 32, 1)); await s.pulso();
  assert.deepEqual(s.sonidos, [...contratos, ...contratos]);
  assert.equal(anterior.hasta, null); assert.equal(s.estado.por_contrato.MES.ultimoCorte.desde, hora(22, 8, 30));
});

test('Cortes: sonidos serializados y resultados por contrato, incluso con error y recuperación durante el sonido', async t => {
  let terminar;
  const s = preparar(t, { sonido: async corte => {
    if (corte.symbol === 'NQ') { await new Promise(r => { terminar = r; }); throw new Error('fallo simulado'); }
    return { ok: corte.symbol !== 'ES', detalle: corte.symbol + ' simulado' };
  } });
  s.reloj(hora(21, 8, 32, 1)); await s.pulso(); assert.deepEqual(s.sonidos, ['NQ']);
  const corte = s.estado.por_contrato.NQ.ultimoCorte; s.dato('NQ');
  assert.equal(corte.sonido, 'pendiente'); terminar(); await vaciar();
  assert.deepEqual(s.sonidos, contratos);
  assert.equal(corte.hasta, hora(21, 8, 32, 1)); assert.equal(corte.sonido, 'ERROR: fallo simulado');
  assert.equal(s.estado.por_contrato.ES.ultimoCorte.sonido, 'ERROR: ES simulado');
  assert.match(s.estado.por_contrato.MES.ultimoCorte.sonido, /^comando completado/);
  await s.pulso(); assert.equal(s.sonidos.length, 4, 'un error no repite el aviso ni impide los demás contratos');
});

test('Cortes: supervisión inactiva nunca registra actividad, cortes ni sonidos', async t => {
  const s = preparar(t, { activo: false }); s.reloj(hora(21, 10, 0));
  for (const symbol of contratos) assert.equal(s.dato(symbol), false);
  await s.pulso(); assert.deepEqual(s.sonidos, []); assert.deepEqual(s.estado.cortes_activos, []);
  assert.equal(s.estado.ultimoCorte, null); assert.match(s.texto(), /inactiva/);
  assert.ok(Object.values(s.estado.por_contrato).every(p => p.ultimoDato === null));
});

test('Cortes HTTP: feed degrada solo ES, MES ausente avisa, recuperación y corte total coherentes', { timeout: 20000 }, async t => {
  // Solo copia temporal + puerto efímero + datos sintéticos. Ningún sonido, ventana ni acceso al puente real.
  const dir = temporal(t), programa = path.join(dir, 'programa'), bridge = path.join(programa, 'bridge'), grabar = path.join(dir, 'eventos');
  fs.mkdirSync(bridge, { recursive: true }); fs.mkdirSync(grabar);
  for (const f of ['puente.mjs', 'supervision.mjs', 'laboratorio-auto.mjs', 'calendario.mjs', 'flujo.mjs', 'revisar-dia.mjs']) fs.copyFileSync(new URL('../bridge/' + f, import.meta.url), path.join(bridge, f));
  const archivo = path.join(bridge, 'puente.mjs'), sonidos = path.join(dir, 'sonidos.jsonl');
  const original = fs.readFileSync(archivo, 'utf8'); assert.equal(original.split('sonido: avisar').length, 2);
  fs.writeFileSync(archivo, original.replace('sonido: avisar', `sonido: async corte => { fs.appendFileSync(${JSON.stringify(sonidos)}, JSON.stringify({symbol:corte.symbol})+'\\n'); return {ok:true,detalle:'simulado'}; }`));
  const preload = path.join(dir, 'reloj.mjs');
  fs.writeFileSync(preload, `let reloj=${hora(21, 8, 31)}, pulso; const Fecha=Date, intervalo=setInterval;
    globalThis.Date=class extends Fecha { constructor(...args){super(...(args.length?args:[reloj]));} static now(){return reloj;} };
    globalThis.setInterval=(fn,ms,...args)=>ms===30000?(pulso=()=>fn(...args),{unref(){}}):intervalo(fn,ms,...args);
    process.on('message',m=>{if(m.clock!==undefined)reloj=m.clock;if(m.pulse)pulso();process.send({ack:m.id});});`);
  let stderr = '', puerto = 0;
  const hijo = spawn(process.execPath, ['--import', pathToFileURL(preload).href, archivo, '--port', '0', '--grabar', grabar], { stdio: ['ignore', 'ignore', 'pipe', 'ipc'], windowsHide: true });
  hijo.stderr.on('data', b => { stderr += b; puerto = Number(/Abre la página en http:\/\/127\.0\.0\.1:(\d+)/.exec(stderr)?.[1] || 0); });
  const salida = new Promise((resolve, reject) => { hijo.once('error', reject); hijo.once('close', resolve); }); salida.catch(() => {});
  let id = 0;
  const mensaje = m => new Promise((resolve, reject) => {
    const n = ++id, limite = setTimeout(() => { hijo.off('message', respuesta); reject(new Error('Sin respuesta del reloj sintético: ' + stderr)); }, 3000);
    const respuesta = r => { if (r.ack !== n) return; clearTimeout(limite); hijo.off('message', respuesta); resolve(); };
    hijo.on('message', respuesta); hijo.send({ ...m, id: n });
  });
  try {
    for (let i = 0; !puerto && i < 150; i++) await new Promise(r => setTimeout(r, 20));
    assert.ok(puerto > 0, stderr); const base = `http://127.0.0.1:${puerto}`;
    const estado = async () => (await fetch(base + '/estado', { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(3000) })).json();
    const enviar = async symbol => { const r = await fetch(base + '/push', { method: 'POST', body: JSON.stringify({ type: 'trade', symbol, price: 100, size: 1, side: 'B' }), signal: AbortSignal.timeout(3000) }); assert.equal((await r.json()).accepted, 1); };
    for (const symbol of ['NQ', 'MNQ', 'ES']) await enviar(symbol);
    await mensaje({ clock: hora(21, 8, 34) });
    for (const symbol of ['NQ', 'MNQ']) await enviar(symbol);
    await mensaje({ pulse: true });
    let j = await estado();
    assert.deepEqual(j.supervision.cortes_activos, ['ES', 'MES']);
    assert.equal(j.feed.ES.degradado, true); assert.equal(j.feed.NQ.degradado, false); assert.equal(j.feed.MNQ.corte_activo, false);
    assert.equal(j.feed.MES, undefined, 'un contrato ausente no fabrica ticks'); assert.equal(j.corte_activo, false);
    await enviar('MES'); j = await estado(); assert.deepEqual(j.supervision.cortes_activos, ['ES']);
    await enviar('ES'); j = await estado(); assert.equal(j.feed.ES.degradado, false); assert.deepEqual(j.supervision.cortes_activos, []);
    await mensaje({ clock: hora(21, 8, 37), pulse: true }); j = await estado();
    assert.equal(j.corte_activo, true); assert.ok(contratos.every(s => j.feed[s].degradado));
    const audio = fs.readFileSync(sonidos, 'utf8').trim().split('\n').map(linea => JSON.parse(linea).symbol);
    assert.deepEqual(audio, ['ES', 'MES', ...contratos]);
    assert.match(await (await fetch(base + '/estado')).text(), /ES: último dato .*sin recuperar; sonido comando completado: simulado/);
  } finally { hijo.kill(); await salida; }
});
