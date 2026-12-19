// Calendario acotado de NQ/MNQ. Horas locales del equipo de captura (UTC-6).
// Fuente: https://www.cmegroup.com/trading-hours (revisado 19-dic-2026).
// Equities: 24-dic cierre 12:15 CT; Navidad y Año Nuevo sin sesión diurna.
export const EXCEPCIONES_SESION = Object.freeze({
  '2026-12-24': Object.freeze({ cierre_minutos: 735, motivo: 'Cierre anticipado de Navidad' }),
  '2026-12-25': Object.freeze({ sin_sesion: true, motivo: 'Navidad' }),
  '2027-01-01': Object.freeze({ sin_sesion: true, motivo: 'Año Nuevo' })
});
export function sesionDia(dia) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dia));
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], 12), e = EXCEPCIONES_SESION[dia];
  if (d.getFullYear() !== +m[1] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) return null;
  const sin_sesion = d.getDay() === 0 || d.getDay() === 6 || Boolean(e?.sin_sesion);
  return { dia, sin_sesion, inicio_minutos: 510, cierre_minutos: e?.cierre_minutos ?? 900, motivo: e?.motivo || (sin_sesion ? 'Fin de semana' : 'Sesión regular'), anticipada: Boolean(e?.cierre_minutos), cobertura_calendario: dia >= '2026-12-19' && dia <= '2027-01-03' };
}
