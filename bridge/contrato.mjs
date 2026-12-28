// Contrato trimestral que se opera. Es el único sitio que se cambia en cada rollover: letra de mes (H, M, U, Z) y último dígito del año.
import { instanteNY, partesZona, ZONA_NY } from './calendario.mjs';
export const CONTRATO = 'H7';
const MESES = ['H', 'M', 'U', 'Z'], DIA = 86400000;

// Vence el tercer viernes; el cambio habitual es el lunes anterior. shortcut: década 2020 y sin festivos, comprobar la fecha en CME cada trimestre.
export function rollover(codigo = CONTRATO) {
  const i = MESES.indexOf(codigo[0]), anio = 2020 + Number(codigo[1]); if (i < 0 || !/^[HMUZ]\d$/.test(codigo)) throw Error('Contrato inválido');
  const primero = Date.UTC(anio, i * 3 + 2, 1), viernes = primero + ((5 - new Date(primero).getUTCDay() + 7) % 7 + 14) * DIA, dia = t => new Date(t).toISOString().slice(0, 10);
  return { codigo, vence: dia(viernes), cambio: dia(viernes - 4 * DIA), siguiente: MESES[(i + 1) % 4] + (Number(codigo[1]) + (i === 3 ? 1 : 0)) % 10 };
}
// Desde 7 días antes del cambio. «vivo» es el contrato que llega de verdad: si ya es otro, no hay nada que avisar.
export function avisoContrato(t, vivo = null, codigo = CONTRATO) {
  const r = rollover(codigo), p = partesZona(t, ZONA_NY), faltan = Math.round((Date.parse(r.cambio) - Date.parse(`${p.year}-${p.month}-${p.day}`)) / DIA); if (faltan > 7 || vivo && !vivo.endsWith(codigo)) return null;
  const d = r.cambio.split('-').reverse().slice(0, 2).join('/'), que = `de ${codigo} a ${r.siguiente}`;
  return `${faltan > 0 ? `🗓️ Cambio de contrato ${que} en ${faltan} día${faltan === 1 ? '' : 's'} (${d})` : faltan ? `⚠️ El cambio de contrato ${que} era el ${d}` : `⚠️ Hoy toca cambiar de contrato ${que}`}. Cámbialo tú en ATAS y Tradesea; confirma la fecha en CME.`;
}
