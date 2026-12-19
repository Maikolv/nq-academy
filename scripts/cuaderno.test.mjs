import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const leer = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const cuaderno = () => vm.runInNewContext(leer('src/reglas.js') + '\n({regCuadernoUrl,regCuadernoHtml})', { URL });
test('Cuaderno: solo HTTPS y hosts exactos; rechaza credenciales, puertos y confusión de dominios', () => {
  const r = cuaderno();
  for (const dominio of ['notebook.google.com', 'notebooklm.google.com']) { const url = 'https://' + dominio + '/notebook/ejemplo-sintetico'; assert.equal(r.regCuadernoUrl(url), url); assert.match(r.regCuadernoHtml(url), /target="_blank" rel="noopener noreferrer"/); }
  for (const url of ['http://notebooklm.google.com/', 'javascript:alert(1)', 'https://notebooklm.google.com.ejemplo.invalid/', 'https://notebooklm.google.com@ejemplo.invalid/', 'https://usuario@notebook.google.com/', 'https://notebook.google.com:8443/', '//notebook.google.com/', '<script>', '']) assert.equal(r.regCuadernoUrl(url), '');
});
test('Cuaderno: contenido escapado y clave del perfil normal; no permite HTML desde el campo', () => {
  const r = cuaderno(); assert.doesNotMatch(r.regCuadernoHtml('https://notebook.google.com/?x="<img>'), /<img>/);
  const s = leer('src/engine.js'); assert.match(s, /store\.set\("nq2\.cuaderno", url\)/); assert.match(s, /regCuadernoUrl\(entrada\)/);
});
