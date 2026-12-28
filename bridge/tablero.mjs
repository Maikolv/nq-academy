// Tablero de Telegram: lo mismo que el panel de ATAS, en palabras sencillas. Solo cuenta y redacta; no conoce cuentas ni puede enviar órdenes.
const MIN = 60000, n2 = v => v.toFixed(2), tick = v => Math.round(v * 4) / 4;
export const NIVELES = /^(PDH|PDL|PDC|POC|VWAP|Pivote|Asia (High|Low)|Londres (High|Low))$/;
// Nombres claros para el mensaje; el registro y los filtros siguen usando los originales.
const CLARO = { PDH: 'Máximo previo (PDH)', PDL: 'Mínimo previo (PDL)', PDC: 'Cierre previo (PDC)', POC: 'Precio con más volumen (POC)', VWAP: 'Precio medio (VWAP)', 'Asia High': 'Máximo de Asia', 'Asia Low': 'Mínimo de Asia', 'Londres High': 'Máximo de Londres', 'Londres Low': 'Mínimo de Londres', Pivote: 'Punto medio (Pivote)', R1: 'Resistencia 1 (R1)', S1: 'Soporte 1 (S1)', 'Sesión completa High': 'Máximo del día completo', 'Sesión completa Low': 'Mínimo del día completo', 'Stop run y reclaim': 'Barrida y recuperación', 'Ruptura y retesteo': 'Ruptura y regreso al nivel' };
export const claro = t => CLARO[t] || t;
const NOTICIAS = [[/FOMC.*Minutes/i, 'Minutas de la Fed'], [/FOMC Statement|Federal Funds Rate/i, 'Decisión de tasas de la Fed'], [/FOMC|Fed Chair/i, 'Habla la Fed'], [/Non-?Farm.*Employment|NFP/i, 'Empleo (nóminas)'], [/Unemployment Claims/i, 'Peticiones de desempleo'], [/Unemployment Rate/i, 'Tasa de desempleo'], [/PCE/i, 'Inflación (PCE)'], [/CPI/i, 'Inflación (IPC)'], [/PPI/i, 'Precios al productor'], [/GDP/i, 'Crecimiento (PIB)'], [/Retail Sales/i, 'Ventas minoristas'], [/PMI|ISM/i, 'Actividad de empresas (PMI)'], [/JOLTS/i, 'Vacantes de empleo'], [/Consumer (Confidence|Sentiment)/i, 'Confianza del consumidor']];
export const noticiaClara = t => { const n = NOTICIAS.find(([r]) => r.test(t)); return n ? `${n[1]} · ${t}` : t; };
const hora = (t, extra) => new Date(t).toLocaleString('es-MX', { timeZone: 'America/Mexico_City', hour: '2-digit', minute: '2-digit', hour12: false, ...extra });

// Compras y ventas agresivas por minuto. shortcut: «grande» = 10 NQ o más, y 60 % para llamar dominio; sin calibrar, revisar con la fase 8.
export function crearPulso({ Grande = 10, Domina = 60, MinVol = 300, Pausa = 20 * MIN } = {}) {
  const m = new Map(), orden = new Map(); let lado = 0, dicho = -Infinity;
  const ultimos = (s, mins, t) => (m.get(s) || []).filter(v => v.t > t - mins * MIN && v.t <= t), suma = (l, k) => l.reduce((x, v) => x + v[k], 0);
  const yo = {
    operacion(e) {
      const t = Math.floor((e.time ?? e.recv) / MIN) * MIN; if (!(e.size > 0) || !Number.isFinite(t) || !['A', 'B'].includes(e.side)) return; const l = m.get(e.symbol) || []; m.set(e.symbol, l);
      let v = l.at(-1); if (!v || t > v.t) l.push(v = { t, b: 0, a: 0, gb: 0, ga: 0 }); else if (t < v.t) return;
      v[e.side === 'B' ? 'b' : 'a'] += e.size; const o = orden.get(e.symbol), k = (e.time ?? e.recv) + e.side, antes = o?.k === k ? o.n : 0; orden.set(e.symbol, { k, n: antes + e.size }); // una orden grande llega partida: misma hora y lado
      if (antes < Grande && antes + e.size >= Grande) v[e.side === 'B' ? 'gb' : 'ga']++; if (l.length > 95) l.shift();
    },
    presion(s, mins, t) { const l = ultimos(s, mins, t), b = suma(l, 'b'), a = suma(l, 'a'); return a + b ? { compra: Math.round(b / (a + b) * 100), vol: a + b, minutos: l.length } : null; },
    grandes(t) { const l = ultimos('NQ', 15, t); return l.length ? { compras: suma(l, 'gb'), ventas: suma(l, 'ga') } : null; },
    ritmo(t) { const v = i => { const p = yo.presion('MNQ', 5, t - i * 5 * MIN); return p?.minutos >= 4 ? p.vol : null; }, antes = [1, 2, 3, 4, 5, 6, 7, 8].map(v).filter(x => x != null).sort((x, y) => x - y); return v(0) && antes.length >= 4 ? v(0) / antes[antes.length >> 1] : null; },
    // Solo avisa si el dominio pasa de un lado al otro; quedarse en medio no cuenta.
    cambio(t) {
      const p = yo.presion('MNQ', 5, t); if (!p || p.minutos < 4 || p.vol < MinVol) return null; const nuevo = p.compra >= Domina ? 1 : p.compra <= 100 - Domina ? -1 : 0;
      if (!nuevo || nuevo === lado) return null; if (!lado) { lado = nuevo; return null; } if (t - dicho < Pausa) return null; lado = nuevo; dicho = t; return { lado, ...p };
    },
  };
  return yo;
}

// Misma aritmética que bridge/atas/Orden.cs.
export function ordenPreparada(largo, precio, niveles, { StopPts = 20, R = 2, Riesgo = 100, Costo = 2, Max = 3, LimiteDia = 200 } = {}) {
  const d = largo ? 1 : -1, l = niveles.filter(n => largo ? n.precio <= precio : n.precio > precio).sort((a, b) => d * (b.precio - a.precio)), n = l[0]; if (!n) return { largo, motivo: 'no hay un nivel de ese lado' };
  const stop = Math.ceil(StopPts * 4) / 4, meta = tick(stop * R), uno = stop * 2 + Costo, entrada = tick(n.precio), contratos = Math.min(Max, Math.floor(Math.min(Riesgo, LimiteDia) / uno));
  return contratos < 1 ? { largo, motivo: `un contrato arriesga $${uno.toFixed(0)} y tu tope es $${Math.min(Riesgo, LimiteDia)}` } : { largo, nivel: n.nombre, parcial: !!n.parcial, contratos, entrada, sl: entrada - d * stop, tp: entrada + d * meta, pierde: contratos * uno, gana: contratos * (meta * 2 - Costo) };
}

const barra = c => '🟩'.repeat(Math.round(c / 10)) + '🟥'.repeat(10 - Math.round(c / 10));
export const quien = c => c >= 60 ? 'mandan los COMPRADORES' : c <= 40 ? 'mandan los VENDEDORES' : 'están parejos';
const REGIMEN = { 'TENDENCIA ALCISTA': 'subiendo con fuerza', 'TENDENCIA BAJISTA': 'bajando con fuerza', RANGO: 'de lado, sin salir del rango', 'NO OPERAR': 'se mueve demasiado: mejor esperar', 'SIN CLASIFICAR': 'sin dirección clara' };
const miles = v => Math.round(v).toLocaleString('en-US');

// Niveles que calculó el panel de ATAS. shortcut: por símbolo, sin vencimiento; revisar en el cambio de contrato de marzo.
export function nivelesPanel(p, simbolo, t) { const l = p?.niveles?.[simbolo]; if (!(p?.t > t - 2 * MIN && Array.isArray(l) && l.length >= 5 && l.every(n => typeof n?.nombre === 'string' && n.precio > 0))) return null; const viejo = Math.floor((t - p.renovado?.[simbolo]) / MIN); return viejo > 2 ? l.map(n => ({ ...n, viejo })) : l; }

export function textoOpciones(o, t) {
  if (!o || !(o.t > 0) || t - o.t > 30 * MIN || !(o.callVol + o.putVol > 0 || o.callOI + o.putOI > 0)) return 'Sin datos de opciones ahora.';
  const pc = (a, b) => Math.round(a / (a + b) * 100), v = o.callVol + o.putVol, a = o.callOI + o.putOI;
  return [`Vencen el ${new Date(o.vence + 'T12:00:00Z').toLocaleDateString('es-MX', { day: 'numeric', month: 'short', timeZone: 'UTC' })} · calls = apuestan a que sube, puts = a que baja o se protegen`,
    v > 0 ? `Negociadas hoy: ${pc(o.callVol, o.putVol)}% calls · ${100 - pc(o.callVol, o.putVol)}% puts` : 'Negociadas hoy: sin dato', a > 0 ? `Abiertas: ${pc(o.callOI, o.putOI)}% calls · ${100 - pc(o.callOI, o.putOI)}% puts` : 'Abiertas: sin dato',
    o.muroCall > 0 && o.muroCallOI > 0 ? `Más calls en ${miles(o.muroCall)}: puede frenar la subida` : null, o.muroPut > 0 && o.muroPutOI > 0 ? `Más puts en ${miles(o.muroPut)}: puede frenar la bajada` : null].filter(Boolean).join('\n');
}

// Máximo, mínimo y apertura de la sesión: empieza con las velas que guarda el puente y sigue con cada operación.
export function crearSesion(apertura) {
  let o = null, h = -Infinity, l = Infinity, pv = 0, vol = 0;
  return { velas(b) { const v = (b || []).filter(x => x.t >= apertura && x.l > 0); if (!v.length) return; o = v[0].o; h = Math.max(h, ...v.map(x => x.h)); l = Math.min(l, ...v.map(x => x.l)); pv = v.reduce((s, x) => s + (x.h + x.l + x.c) / 3 * x.v, 0); vol = v.reduce((s, x) => s + x.v, 0); }, precio(p, t, n = 0) { if (t < apertura || !(p > 0)) return; o ??= p; pv += p * n; vol += n; h = Math.max(h, p); l = Math.min(l, p); }, leer: () => o == null ? null : { abrio: o, max: h, min: l, vwap: vol > 0 ? pv / vol : null } };
}
// Avisa una vez por nivel cuando el precio cruza un extremo que importa. shortcut: 2 puntos de margen, sin calibrar.
export function crearCruces(Margen = 2) {
  const lado = new Map(), dados = new Set();
  return (precio, niveles) => { let sal = null; for (const n of niveles) { if (!/^(PDH|PDL|(Asia|Londres) (High|Low))$/.test(n.nombre) || n.parcial || Math.abs(precio - n.precio) < Margen) continue; const k = n.nombre + n.precio, s = Math.sign(precio - n.precio), a = lado.get(k); lado.set(k, s); if (a && a !== s && !dados.has(k)) { dados.add(k); sal ??= { nivel: n.nombre, precioNivel: n.precio, sube: s > 0 }; } } return sal; };
}
const lapso = ms => { const m = Math.max(0, Math.round(ms / MIN)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };
export const textoCruce = c => `${c.sube ? 'subió por encima del' : 'bajó por debajo del'} ${claro(c.nivel)} ${n2(c.precioNivel)}`;

// Lo más relevante primero; como mucho tres líneas.
export function importante({ t, apertura, precio, niveles, regimen, eventos, pausa, entrada, cruce, giro }) {
  const s = [], hace = x => lapso(t - x.t), nota = (eventos || []).map(e => ({ ...e, ms: Date.parse(e.d) })).filter(e => e.ms > t - 5 * MIN && e.ms - t <= 30 * MIN).sort((a, b) => a.ms - b.ms)[0], cerca = niveles.map(n => ({ ...n, d: Math.abs(n.precio - precio) })).filter(n => n.d <= 15).sort((a, b) => a.d - b.d)[0];
  if (pausa) s.push('🛑 Dos pérdidas seguidas: hoy toca parar'); if (nota) s.push(nota.ms > t ? `📰 ${noticiaClara(nota.t)} en ${lapso(nota.ms - t)}: mejor no entrar` : `📰 Acaba de salir ${noticiaClara(nota.t)}: deja que se calme`);
  if (entrada && t - entrada.t < 15 * MIN) s.push(`🔎 Posible ${entrada.dir === 1 ? 'compra' : 'venta'} hace ${hace(entrada)}: mira el mensaje fijado`); if (cruce && t - cruce.t < 30 * MIN) s.push(`📌 Hace ${hace(cruce)} ${textoCruce(cruce)}`);
  if (regimen === 'NO OPERAR') s.push('🌪️ Se mueve demasiado: mejor esperar'); if (cerca) s.push(`📍 Está a ${n2(cerca.d)} pts de ${claro(cerca.nombre)}: espera a ver si frena o pasa`); if (giro && t - giro.t < 15 * MIN) s.push(`🔄 Hace ${hace(giro)} cambió la presión: ${quien(giro.compra)}`);
  if (t >= apertura && t - apertura < 15 * MIN) s.push('⏳ Primeros minutos de la sesión: deja que se defina'); return s.length ? s.slice(0, 3) : ['Nada urgente: paciencia'];
}

// Cuenta qué señales apuntan arriba y cuáles abajo. shortcut: todas pesan igual y el corte es una diferencia de 4; sin validar, revisar con la fase 8.
export function lecturaConjunta({ t, precio, rango, pulso, regimen, opciones, eventos, pausa }) {
  const v = [], pon = (que, lado) => v.push({ que, lado }), pr = (s, m, min, que) => { const p = pulso.presion(s, m, t); if (p?.minutos >= min) pon(`${que}: ${p.compra}% compras`, p.compra >= 60 ? 1 : p.compra <= 40 ? -1 : 0); };
  pr('MNQ', 5, 4, 'Presión 5 min'); pr('MNQ', 60, 20, 'Presión 1 hora'); pr('ES', 5, 4, 'S&P 5 min');
  const g = pulso.grandes(t); if (g && g.compras + g.ventas >= 5) pon(`Operaciones grandes: ${g.compras} compra, ${g.ventas} venta`, g.compras >= 1.5 * g.ventas ? 1 : g.ventas >= 1.5 * g.compras ? -1 : 0);
  if (rango?.vwap) pon(`Precio ${precio >= rango.vwap ? 'sobre' : 'bajo'} el promedio de la sesión`, precio >= rango.vwap ? 1 : -1); if (rango) pon(`Sesión ${precio >= rango.abrio ? 'subiendo' : 'bajando'}`, Math.sign(precio - rango.abrio));
  if (REGIMEN[regimen] && regimen !== 'SIN CLASIFICAR') pon(`Mercado ${REGIMEN[regimen]}`, regimen === 'TENDENCIA ALCISTA' ? 1 : regimen === 'TENDENCIA BAJISTA' ? -1 : 0);
  const tv = opciones && t - opciones.t < 30 * MIN ? opciones.callVol + opciones.putVol : 0; if (tv > 0) { const c = Math.round(opciones.callVol / tv * 100); pon(`Opciones: ${c}% calls`, c >= 60 ? 1 : c <= 40 ? -1 : 0); }
  const suben = v.filter(x => x.lado > 0).length, bajan = v.filter(x => x.lado < 0).length, nota = (eventos || []).find(e => { const d = Date.parse(e.d) - t; return d <= 10 * MIN && d >= -5 * MIN; });
  const freno = pausa ? 'dos pérdidas seguidas' : !eventos ? 'no pude leer las noticias' : nota ? 'noticia fuerte cerca' : regimen === 'NO OPERAR' ? 'se mueve demasiado' : v.length < 5 ? 'faltan datos' : null, dif = suben - bajan;
  return { votos: v, suben, bajan, freno, lado: freno || Math.abs(dif) < 4 ? 0 : Math.sign(dif), texto: freno ? `ESPERAR: ${freno}` : dif >= 4 ? `Más señales de SUBIDA (${suben} de ${v.length})` : dif <= -4 ? `Más señales de BAJADA (${bajan} de ${v.length})` : `${suben && bajan ? 'SEÑALES MEZCLADAS' : 'FALTAN SEÑALES'}: mejor esperar (${suben} suben, ${bajan} bajan)` };
}

// Qué estrategia encaja con el mercado de ahora, por qué y de dónde salen los datos. Son las tres del detector; mismas condiciones que motivoDescarte.
// «lectura» es la de lecturaConjunta: la estrategia no puede decir lo contrario que ella.
export function textoEstrategia({ t, regimen, entrada, precio, niveles = [], lectura }) {
  const cerca = [...niveles].filter(n => NIVELES.test(n.nombre) && !n.parcial).sort((a, b) => Math.abs(a.precio - precio) - Math.abs(b.precio - precio))[0], N = cerca ? `${claro(cerca.nombre)} ${n2(cerca.precio)}` : 'un nivel';
  const sube = regimen === 'TENDENCIA ALCISTA', tendencia = sube || regimen === 'TENDENCIA BAJISTA', choca = lectura && tendencia && lectura.lado !== (sube ? 1 : -1) ? lectura.lado ? 'las demás señales apuntan al otro lado' : lectura.suben === 0 || lectura.bajan === 0 ? 'faltan señales que la acompañen' : 'las señales están mezcladas' : null;
  const [que, por] = lectura?.freno ? ['ESPERAR', lectura.freno] : choca ? ['ESPERAR', `la tendencia ${sube ? 'sube' : 'baja'}, pero ${choca}`]
    : tendencia ? [`Ruptura y retesteo, solo ${sube ? 'compra' : 'venta'}`, `hay tendencia: esperar que rompa ${N} y regrese a probarlo`]
    : regimen === 'RANGO' ? ['Barrida de stops o absorción', `va de lado: esperar que falle al salir de ${N}`] : regimen === 'NO OPERAR' ? ['ESPERAR', 'se mueve más del doble de lo normal'] : ['ESPERAR', lectura?.lado ? `hay más señales de ${lectura.lado > 0 ? 'subida' : 'bajada'}, pero falta una tendencia clara` : 'el mercado no tiene dirección clara'];
  // El aviso ya enviado va aparte y con su edad: es historia, no el veredicto.
  const edad = entrada ? t - entrada.t : 0, aviso = entrada ? [`ÚLTIMO AVISO (${edad >= 15 * MIN ? 'VENCIDO · ' : ''}hace ${lapso(edad)}): ${entrada.dir === 1 ? 'compra' : 'venta'} en ${claro(entrada.nivel)} · ${PORQUE[entrada.setup] || claro(entrada.setup)}`] : [], cuenta = lectura?.votos ? ` · ${lectura.suben} suben, ${lectura.bajan} bajan` : '';
  return [`VEREDICTO ACTUAL: ${que}${cuenta}`, `Por qué: ${por}`, ...aviso, 'Datos: ATAS con Lucid (Rithmic), en vivo. VIX, dólar y bono: Yahoo, con retraso'];
}
const PORQUE = { 'Stop run y reclaim': 'barrió los stops con volumen y recuperó el nivel', 'Absorción en un nivel': 'mucho volumen en contra y el precio no pasó', 'Ruptura y retesteo': 'rompió con volumen, regresó y aguantó' };

// ¿Hasta dónde da el día? Puntos que pide cada meta con los contratos que caben en el riesgo, frente a lo que falta para un día normal.
// Las metas vienen de la configuración privada; sin ellas no dice nada. shortcut: condiciones sin validar, revisar con la fase 8.
export function recorrido(d) {
  const { t, precio, dia, rango, pulso, regimen, niveles = [], ajustes = {} } = d, { StopPts = 20, Riesgo = 100, Costo = 2, Max = 3, LimiteDia = 200, Metas } = ajustes; if (!Array.isArray(Metas) || !Metas.length || !Metas.every(m => m > 0) || !(precio > 0)) return null;
  const n = Math.min(Max, Math.floor(Math.min(Riesgo, LimiteDia) / (StopPts * 2 + Costo))); if (n < 1) return null;
  const metas = [...Metas].sort((a, b) => a - b).map(usd => ({ usd, pts: Math.ceil((usd / n + Costo) / 2) })), g = metas.at(-1), max = Math.max(dia?.max ?? -Infinity, rango?.max ?? -Infinity, precio), min = Math.min(dia?.min ?? Infinity, rango?.min ?? Infinity, precio);
  const arriba = dia ? Math.max(0, Math.round(min + dia.normal - precio)) : null, abajo = dia ? Math.max(0, Math.round(precio - max + dia.normal)) : null, L = lecturaConjunta(d), lado = L.lado, falta = [], r = pulso.ritmo(t);
  if (!lado) falta.push('señales claras hacia un lado'); if (regimen !== 'TENDENCIA ALCISTA' && regimen !== 'TENDENCIA BAJISTA') falta.push('tendencia'); else if (lado && (regimen === 'TENDENCIA ALCISTA') !== (lado > 0)) falta.push('que la tendencia vaya con las señales');
  if (!dia) falta.push('el dato del rango diario'); else if ((lado > 0 ? arriba : lado < 0 ? abajo : Math.max(arriba, abajo)) < g.pts) falta.push('espacio en el día'); if (r == null) falta.push('más minutos de datos'); else if (r <= .6) falta.push('movimiento');
  const frenos = lado ? niveles.filter(x => lado * (x.precio - precio) > 1 && lado * (x.precio - precio) < g.pts).sort((a, b) => lado * (a.precio - b.precio)).slice(0, 3) : [];
  return { si: !falta.length, lado, n, metas, grande: g, arriba, abajo, normal: dia?.normal ?? null, lleva: Math.round(max - min), falta, frenos, veces: g.pts / StopPts };
}
const usd = v => '$' + miles(v);
export function filasRecorrido(x) {
  if (!x) return []; return [`Día grande (${usd(x.grande.usd)}): ${x.si ? `HAY CONDICIONES para ${x.lado > 0 ? 'SUBIR' : 'BAJAR'}` : `NO, falta ${x.falta.join(', ')}`}`, `Con ${x.n} MNQ: ${x.metas.map(m => `${usd(m.usd)} = ${m.pts} pts`).join(' · ')}`,
    x.normal == null ? 'Rango del día: sin dato' : `Hoy lleva ${x.lleva} de ${Math.round(x.normal)} pts (mediana de 20 días): quedan ${x.arriba} arriba y ${x.abajo} abajo`, ...(x.frenos.length ? [`En el camino: ${x.frenos.map(f => `${claro(f.nombre)} ${n2(f.precio)}`).join(', ')}`] : [])];
}
export const textoRecorrido = (x, precio) => [`💰 POSIBLE DÍA GRANDE · hay condiciones para ${x.lado > 0 ? 'SUBIR' : 'BAJAR'} · MNQ ${n2(precio)}`, ...filasRecorrido(x).slice(1), `${usd(x.grande.usd)} pide ${Math.round(x.veces)} veces tu stop: es raro que llegue. Tu riesgo no cambia.`, 'SIN VALIDAR · Repaso de los días grabados (21 al 27 dic): de 4 avisos así, ninguno recorrió 500 pts y los 4 tocaron un stop de 20.', 'No es una entrada: espera el aviso o tu lectura en un nivel. Sin validar; tú decides y tú la envías.'].join('\n');

// Las mismas cifras para las ventanas de ATAS (bridge/atas/Widgets.cs). Cada fila: sección|color|porcentaje de compras|texto.
export function filasWidgets(d) {
  const { t, pulso, opciones, eventos, macro = [] } = d, s = [], f = (k, c, txt, p = '') => s.push([k, c, p, String(txt).replace(/[|\r\n]/g, ' ')].join('|')), L = lecturaConjunta(d), color = x => x > 0 ? 'v' : x < 0 ? 'r' : 'g';
  textoEstrategia({ ...d, lectura: L }).forEach((x, i) => f('LECTURA', i ? x.startsWith('ÚLTIMO') ? 'g' : 'b' : /: ESPERAR/.test(x) || !L.lado ? 'a' : color(L.lado), x)); const R = recorrido(d), G = filasRecorrido(R); if (R) f('LECTURA', R.si ? color(R.lado) : 'b', G[0]); for (const x of L.votos) f('LECTURA', color(x.lado), `${x.lado > 0 ? '+' : x.lado < 0 ? '-' : '='} ${x.que}`);
  for (const [n, sim, m, min] of [['MNQ · 5 min', 'MNQ', 5, 4], ['MNQ · 15 min', 'MNQ', 15, 12], ['MNQ · 1 hora', 'MNQ', 60, 20], ['S&P · 5 min', 'ES', 5, 4]]) { const p = pulso.presion(sim, m, t); if (p?.minutos >= min) f('PRESION', color(p.compra >= 60 ? 1 : p.compra <= 40 ? -1 : 0), `${n}: ${quien(p.compra)}`, p.compra); else f('PRESION', 'g', `${n}: juntando datos`); }
  const r = pulso.ritmo(t); if (r) f('PRESION', r >= 1.5 || r <= .6 ? 'a' : 'g', `Movimiento: ${r >= 1.5 ? 'más de lo normal' : r <= .6 ? 'muy poco, cuidado' : 'normal'}`);
  const prox = (eventos || []).filter(e => Date.parse(e.d) > t - 5 * MIN && Date.parse(e.d) - t < 5 * 864e5).sort((a, b) => Date.parse(a.d) - Date.parse(b.d)).slice(0, 4);
  if (!eventos) f('NOTICIAS', 'r', 'Calendario no disponible: revísalo tú'); else if (!prox.length) f('NOTICIAS', 'g', 'Sin noticias fuertes en 5 días'); for (const e of prox) f('NOTICIAS', Date.parse(e.d) - t < 30 * MIN ? 'r' : 'b', `${hora(Date.parse(e.d), { weekday: 'short', day: 'numeric' })} · ${noticiaClara(e.t).split(' · ')[0]}`);
  for (const x of macro) f('MERCADO', 'b', x); for (const x of G) f('RECORRIDO', 'b', x); for (const x of textoOpciones(opciones, t).split('\n')) f('OPCIONES', 'b', x.replace(' · calls = apuestan a que sube, puts = a que baja o se protegen', '')); return [String(Math.round(t)), ...s].join('\n');
}

export function textoCierre({ sesion, rango, avisos, siguiente }) { return [`✅ ${sesion.toUpperCase()} TERMINÓ`, rango ? `Máximo ${n2(rango.max)} · mínimo ${n2(rango.min)} · se movió ${n2(rango.max - rango.min)} pts` : 'Sin datos de la sesión', `Avisos de entrada: ${avisos}`, siguiente ? `Sigue ${siguiente.nombre}: ${hora(siguiente.t, { weekday: 'short' })}` : ''].filter(Boolean).join('\n'); }

export function textoTablero({ t, sesion, apertura = t, siguiente, rango, entrada, cruce, giro, precio, niveles = [], pulso, regimen, ajustes, opciones, eventos, pausa, dia, macro = [], vivo = true }) {
  const s = [`📋 ${sesion.toUpperCase()} · MNQ · ${hora(t)}`, `${t < apertura ? `Abre en ${lapso(apertura - t)}` : `Lleva ${lapso(t - apertura)}`}${siguiente ? ` · sigue ${siguiente.nombre} a las ${hora(siguiente.t)}` : ''}`]; if (!vivo || !(precio > 0)) return s.concat('⛔ Sin precio en vivo. No uses este tablero hasta que vuelva.').join('\n');
  const L = lecturaConjunta({ t, precio, rango, pulso, regimen, opciones, eventos, pausa }), plan = textoEstrategia({ t, regimen, entrada, precio, niveles, lectura: L }), p5 = pulso.presion('MNQ', 5, t), p60 = pulso.presion('MNQ', 60, t), es = pulso.presion('ES', 5, t), g = pulso.grandes(t), r = pulso.ritmo(t), v = niveles;
  s.push('', '⭐ LO IMPORTANTE AHORA', ...importante({ t, apertura, precio, niveles, regimen, eventos, pausa, entrada, cruce, giro }), '', `🧭 ${plan[0]}`, ...plan.slice(1), ...L.votos.map(x => `${x.lado > 0 ? '🟢' : x.lado < 0 ? '🔴' : '⚪'} ${x.que}`), '', `Precio: ${n2(precio)}${rango ? ` · ${precio >= rango.abrio ? 'sube' : 'baja'} ${n2(Math.abs(precio - rango.abrio))} pts en la sesión` : ''}`, ...(rango ? [`Máximo ${n2(rango.max)} · mínimo ${n2(rango.min)}`] : []), `Mercado: ${REGIMEN[regimen] || REGIMEN['SIN CLASIFICAR']}`, '', '⚖️ QUIÉN EMPUJA');
  if (p5?.minutos >= 4) s.push(`${barra(p5.compra)}`, `Últimos 5 min: ${quien(p5.compra)} (${p5.compra}% compras, ${100 - p5.compra}% ventas)`); else s.push('Juntando datos: faltan unos minutos');
  if (p60?.minutos >= 20) s.push(`Última hora: ${quien(p60.compra)} (${p60.compra}% compras)`);
  if (p5?.minutos >= 4 && es) s.push(`S&P (ES): ${quien(es.compra)}${(p5.compra - 50) * (es.compra - 50) < 0 && Math.abs(p5.compra - 50) >= 10 && Math.abs(es.compra - 50) >= 10 ? ' · va al revés, cuidado' : ''}`);
  if (g && g.compras + g.ventas) s.push(`Operaciones grandes (15 min): ${g.compras} de compra, ${g.ventas} de venta`);
  if (r) s.push(`Movimiento: ${r >= 1.5 ? 'más de lo normal' : r <= .6 ? 'muy poco, cuidado' : 'normal'}`);
  const arriba = v.filter(n => n.precio > precio).sort((a, b) => a.precio - b.precio)[0], abajo = v.filter(n => n.precio <= precio).sort((a, b) => b.precio - a.precio)[0], q = n => `${claro(n.nombre)} ${n2(n.precio)} · a ${n2(Math.abs(n.precio - precio))} pts${n.parcial ? ' (dato incompleto)' : ''}`;
  s.push('', '📍 NIVELES CERCANOS', ...(v[0]?.viejo ? [`⚠️ DESACTUALIZADO (hace ${v[0].viejo} min): compruébalos en ATAS`] : []), `⬆️ ${arriba ? q(arriba) : 'ninguno'}`, `⬇️ ${abajo ? q(abajo) : 'ninguno'}`, '', '📝 ORDEN PREPARADA (tú decides y tú la envías)');
  if (pausa) s.push('🛑 Dos pérdidas seguidas: hoy toca parar.'); else for (const largo of [true, false]) {
    const o = ordenPreparada(largo, precio, v, ajustes), n = largo ? '🟢 COMPRA' : '🔴 VENTA'; if (o.motivo) { s.push(`${n}: ${o.motivo}`); continue; }
    s.push(`${n} · solo si ${largo ? 'aguanta' : 'frena en'} ${claro(o.nivel)}${o.parcial ? ' ⚠️ dato incompleto' : ''}`, `   ${o.contratos} MNQ · entrada ${n2(o.entrada)} · stop ${n2(o.sl)} · objetivo ${n2(o.tp)}`, `   Pierdes $${Math.round(o.pierde)} o ganas $${Math.round(o.gana)}`);
  }
  const G = pausa ? [] : filasRecorrido(recorrido({ t, precio, dia, rango, pulso, regimen, niveles, ajustes, opciones, eventos, pausa })); if (G.length) s.push('', '💰 HASTA DÓNDE DA EL DÍA', ...G);
  s.push('', '🎯 OPCIONES DEL NASDAQ', textoOpciones(opciones, t), ...(macro.length ? ['', '🌎 MERCADO', ...macro] : []), '', '📰 NOTICIAS');
  const prox = (eventos || []).filter(e => Date.parse(e.d) > t && Date.parse(e.d) - t < 5 * 864e5).sort((a, b) => Date.parse(a.d) - Date.parse(b.d)).slice(0, 3);
  s.push(...(eventos ? prox.length ? prox.map(e => `${hora(Date.parse(e.d), { weekday: 'short', day: 'numeric' })} · ${noticiaClara(e.t)}`) : ['Sin noticias fuertes en 5 días'] : ['Calendario no disponible: revísalo tú']), '', 'Es una referencia sin validar, no una señal.');
  return s.join('\n');
}
