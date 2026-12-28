// Contexto gratuito con unos minutos de retraso (Yahoo): miedo, bono, dólar y velas del NQ. No sirve para entrar, solo para orientarse.
import { partesZona } from './calendario.mjs';
const MIN = 60000, YAHOO = 'https://query1.finance.yahoo.com/v8/finance/chart/', UA = { 'user-agent': 'nq-academy/1.0 (educational data updater)' };
const grafica = async (s, q, pedir) => { const r = await pedir(`${YAHOO}${encodeURIComponent(s)}?${q}`, { headers: UA, signal: AbortSignal.timeout(10000) }); if (!r.ok) throw Error('Yahoo ' + r.status); return (await r.json()).chart.result[0]; };

export async function leerMacro(pedir = fetch) {
  const uno = async s => { try { const m = (await grafica(s, 'range=1d&interval=5m', pedir)).meta, v = m.regularMarketPrice, c = m.chartPreviousClose, t = m.regularMarketTime * 1000; return v > 0 && c > 0 && t > 0 ? { v, cambio: (v / c - 1) * 100, t } : null; } catch { return null; } };
  const [vix, vxn, bono, dolar] = await Promise.all(['^VIX', '^VXN', '^TNX', 'DX-Y.NYB'].map(uno)); return { vix, vxn, bono, dolar };
}
const fecha = t => new Date(t).toLocaleDateString('es-MX', { timeZone: 'America/Mexico_City', day: 'numeric', month: 'short' });
export function filasMacro(m, t, precio, cot, fed) {
  const s = [], viejo = x => t - x.t > 20 * 60 * MIN ? ` (dato del ${fecha(x.t)})` : '', va = x => Math.abs(x.cambio) < .05 ? 'sin cambio' : `${x.cambio > 0 ? 'sube' : 'baja'} ${Math.abs(x.cambio).toFixed(1)}%`;
  if (m?.vix) s.push(`Miedo del mercado (VIX): ${m.vix.v.toFixed(1)}, ${m.vix.v < 15 ? 'tranquilo' : m.vix.v < 20 ? 'normal' : m.vix.v < 30 ? 'nervioso' : 'miedo alto'}${viejo(m.vix)}`);
  if (m?.vxn && precio > 0) s.push(`Movimiento esperado en un día: ±${Math.round(precio * m.vxn.v / 100 / Math.sqrt(252))} pts${viejo(m.vxn)}`);
  if (m?.dolar) s.push(`Dólar: ${va(m.dolar)}${viejo(m.dolar)}`); if (m?.bono) s.push(`Bono a 10 años: ${m.bono.v.toFixed(2)}%, ${va(m.bono)}${viejo(m.bono)}`);
  const [a, b] = (cot?.weeks || []).slice(-2); if (Number.isFinite(b?.asset - a?.asset)) s.push(`Fondos (COT, ${fecha(Date.parse(b.d + 'T18:00:00Z'))}): ${b.asset > a.asset ? 'aumentaron' : 'redujeron'} su posición de compra`);
  const f = fed?.articles?.[0]; if (f && t - Date.parse(f.publishedAt) < 3 * 864e5) s.push(`Fed, ${fecha(Date.parse(f.publishedAt))}: ${String(f.title).slice(0, 90)}`);
  return s.length ? s : ['Sin datos de mercado ahora'];
}

export async function leerVelas(pedir = fetch) { const r = await grafica('NQ=F', 'range=5d&interval=5m', pedir), q = r.indicators.quote[0]; return r.timestamp.map((t, i) => ({ t: t * 1000, h: q.high[i], l: q.low[i], c: q.close[i] })).filter(v => v.h > 0 && v.l > 0 && v.c > 0); }
// Rango normal de un día (mediana de los últimos 20 completos) y extremos del día en curso, que empieza en `desde`.
export async function leerDias(pedir = fetch) { const r = await grafica('NQ=F', 'range=2mo&interval=1d', pedir), q = r.indicators.quote[0]; return r.timestamp.map((t, i) => ({ t: t * 1000, h: q.high[i], l: q.low[i] })).filter(v => v.h > 0 && v.l > 0); }
export function rangoDia(dias, desde) {
  const antes = (dias || []).filter(v => v.t < desde).slice(-20).map(v => v.h - v.l).sort((a, b) => a - b), hoy = (dias || []).filter(v => v.t >= desde); if (antes.length < 10) return null;
  return { normal: antes[antes.length >> 1], max: Math.max(...hoy.map(v => v.h)), min: Math.min(...hoy.map(v => v.l)) };
}
// Niveles aproximados desde velas de cinco minutos, para cuando ATAS está apagado.
export function nivelesVelas(velas, apertura) {
  const dia = t => { const p = partesZona(t, 'America/New_York'); return { d: `${p.year}-${p.month}-${p.day}`, m: +p.hour * 60 + +p.minute }; }, L = velas.map(v => ({ ...v, ...dia(v.t) })), n = [], ext = (l, H, B) => { if (l.length) n.push({ nombre: H, precio: Math.max(...l.map(v => v.h)) }, { nombre: B, precio: Math.min(...l.map(v => v.l)) }); };
  const ny = L.filter(v => v.t < apertura && v.m >= 570 && v.m < 960), ult = ny.at(-1)?.d, previa = ny.filter(v => v.d === ult); ext(previa, 'PDH', 'PDL'); if (previa.length) n.push({ nombre: 'PDC', precio: previa.at(-1).c });
  const m = dia(apertura).m, inicio = apertura - (m >= 1080 ? 0 : (m + 360) * MIN); if (m < 1080) ext(L.filter(v => v.t >= inicio && v.t < inicio + 540 * MIN), 'Asia High', 'Asia Low'); if (m >= 570 && m < 1080) ext(L.filter(v => v.t >= inicio + 540 * MIN && v.t < apertura), 'Londres High', 'Londres Low');
  return n;
}
