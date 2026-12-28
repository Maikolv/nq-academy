import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
// Los dos módulos se importan entre sí: si el principal espera con await, la consulta a ATAS no termina nunca (27-dic-2026).
test('Avisos: al arrancar como programa puede cargar el módulo que consulta ATAS', () => {
  const raiz = path.dirname(path.dirname(fileURLToPath(import.meta.url))), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nqa-arranque-'));
  try {
    fs.cpSync(path.join(raiz, 'bridge'), path.join(tmp, 'bridge'), { recursive: true, filter: f => fs.statSync(f).isDirectory() || f.endsWith('.mjs') || f.endsWith('.json') }); fs.cpSync(path.join(raiz, 'data'), path.join(tmp, 'data'), { recursive: true });
    const f = path.join(tmp, 'bridge', 'avisos-telegram.mjs'), s = fs.readFileSync(f, 'utf8'), corte = s.lastIndexOf('vigilar()'); assert.ok(corte > 0);
    fs.writeFileSync(f, s.slice(0, corte) + "import('./abrir-sesion.mjs').then(m => typeof m.conAtas)" + s.slice(corte + 'vigilar()'.length));
    const r = spawnSync(process.execPath, [f], { encoding: 'utf8', timeout: 20000 }); assert.equal(r.stdout.trim(), 'function', r.stderr || 'no terminó'); assert.equal(r.status, 0);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
