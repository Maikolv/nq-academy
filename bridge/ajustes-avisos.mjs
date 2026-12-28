// Validación numérica compartida. No lee configuración, cuentas ni datos del usuario.
const DEFAULT = Object.freeze({ StopPts: 20, R: 2, Riesgo: 100, Costo: 2, Max: 3, LimiteDia: 200, DeslizTicks: 1, MinR: 1.5 });
export function errorAjustesAvisos(ajustes = {}, campos = Object.keys(DEFAULT)) {
  if (!ajustes || typeof ajustes !== 'object' || Array.isArray(ajustes)) return 'ajustes de riesgo inválidos';
  const valor = k => ajustes[k] === undefined ? DEFAULT[k] : ajustes[k];
  const invalidos = campos.filter(k => {
    const v = valor(k);
    if (typeof v !== 'number' || !Number.isFinite(v)) return true;
    if (k === 'Max') return !Number.isSafeInteger(v) || v < 1;
    return ['Costo', 'DeslizTicks'].includes(k) ? v < 0 : v <= 0;
  });
  if (invalidos.length) return 'ajustes de riesgo inválidos: ' + invalidos.join(', ');
  if (!Number.isFinite(valor('StopPts') * 2 + valor('Costo') + valor('DeslizTicks')) || !Number.isFinite(valor('StopPts') * valor('R'))) return 'ajustes de riesgo fuera de rango numérico';
  return null;
}
