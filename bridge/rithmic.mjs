#!/usr/bin/env node
// Punto de entrada reservado para el adaptador de mercado de solo lectura.
const required = ['RITHMIC_USER', 'RITHMIC_PASSWORD', 'RITHMIC_SYSTEM', 'RITHMIC_GATEWAY'];
const missing = required.filter(name => !process.env[name]?.trim());
if (missing.length) console.error('Rithmic: faltan variables de entorno: ' + missing.join(', ') + '.');
console.error('Rithmic: conexión pendiente del permiso escrito de Tradeify y del acceso a R | Protocol API. Consulta docs/PUENTE_LOCAL.md.');
process.exitCode = 1;
