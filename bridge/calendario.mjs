// NY define RTH/IB; México define el día del archivo. Nunca el huso del equipo.
// Fuente: https://www.cmegroup.com/trading-hours (consulta 19-dic-2026).
// Confirmado NQ (146) y MNQ (8668), 19-dic-2026, servicio público de la tabla CME:
// https://www.cmegroup.com/services/trading-hours-by-product?id=146,8668&pageNumber=1&pageSize=2&fromEventDate=2027-01-01&toEventDate=2027-12-31
// Tiempos del servicio: Chicago. Aquí se expresan en NY y se limita la sesión regular.
// CME puede actualizar el calendario: véase docs/CALENDARIO_CME_2027.md.
export const ZONA_NY = 'America/New_York', ZONA_ARCHIVOS = 'America/Mexico_City';
const formatos = new Map();
export function partesZona(t, zona = ZONA_ARCHIVOS) {
  if (!formatos.has(zona)) formatos.set(zona, new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));
  return Object.fromEntries(formatos.get(zona).formatToParts(new Date(t)).filter(p => p.type !== 'literal').map(p => [p.type, p.value]));
}
export function fechaMexico(t) { const p = partesZona(t); return `${p.year}-${p.month}-${p.day}`; }
export function diaAnterior(dia) { return new Date(Date.parse(dia + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10); }
export function instanteNY(dia, minutos) {
  const [y, m, d] = dia.split('-').map(Number), base = Date.UTC(y, m - 1, d, Math.floor(minutos / 60), minutos % 60);
  let t = base;
  for (let i = 0; i < 3; i++) { const p = partesZona(t, ZONA_NY); t += base - Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute); }
  return t;
}
const anticipado = (motivo, cierre_ny_minutos = 780) => Object.freeze({ motivo, cierre_ny_minutos });
export const EXCEPCIONES_SESION = Object.freeze({
  '2026-12-24': Object.freeze({ cierre_ny_minutos: 795, motivo: 'Cierre anticipado de Navidad' }),
  '2026-12-25': Object.freeze({ sin_sesion: true, motivo: 'Navidad' }),
  '2027-01-01': Object.freeze({ sin_sesion: true, motivo: 'Año Nuevo' }),
  '2027-01-18': anticipado('Martin Luther King Jr.'),
  '2027-02-15': anticipado('Presidents Day'),
  '2027-03-26': Object.freeze({ sin_sesion: true, motivo: 'Viernes Santo' }),
  '2027-05-31': anticipado('Memorial Day'),
  '2027-06-18': anticipado('Juneteenth observado'),
  '2027-07-05': anticipado('Independencia observada'),
  '2027-09-06': anticipado('Labor Day'),
  '2027-11-25': anticipado('Thanksgiving'),
  '2027-11-26': anticipado('Día posterior a Thanksgiving', 795),
  '2027-12-23': Object.freeze({ motivo:'Víspera de Navidad observada: sesión regular confirmada' }),
  '2027-12-24': Object.freeze({ sin_sesion: true, motivo: 'Navidad observada' })
});
export function sesionDia(dia) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dia))) return null;
  const d = new Date(dia + 'T12:00:00Z');
  if (!Number.isFinite(+d) || d.toISOString().slice(0, 10) !== dia) return null;
  const e = EXCEPCIONES_SESION[dia], sin_sesion = [0, 6].includes(d.getUTCDay()) || Boolean(e?.sin_sesion);
  const inicio_ms = instanteNY(dia, 570), cierre_ms = instanteNY(dia, e?.cierre_ny_minutos ?? 960);
  const minutosMx = t => { const p = partesZona(t); return +p.hour * 60 + +p.minute; };
  const pendiente_validacion = Boolean(e?.pendiente_validacion), cobertura_calendario = dia >= '2026-12-01' && dia <= '2027-12-31';
  return { dia, sin_sesion, inicio_ms, cierre_ms, revision_ms: cierre_ms + 60000, ib_fin_ms: instanteNY(dia, 630), inicio_minutos: minutosMx(inicio_ms), cierre_minutos: minutosMx(cierre_ms),
    motivo: e?.motivo || (sin_sesion ? 'Fin de semana' : 'Sesión regular'), anticipada: Boolean(e?.cierre_ny_minutos), pendiente_validacion, cobertura_calendario,
    calendario_validado: cobertura_calendario && !pendiente_validacion, advertencia: pendiente_validacion ? 'pendiente de validar contra calendario oficial CME' : cobertura_calendario ? '' : 'Fuera de cobertura del calendario CME' };
}
