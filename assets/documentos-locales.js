/* Biblioteca privada del navegador. No usa store/sync, red, IA ni proveedores de datos. */
const NQDOC_KEY = 'nqa.documentos.v1', NQDOC_MAX = 512 * 1024;
function nqDocValidate(x) {
  if (!x || x.app !== 'nq-academy-documento' || x.v !== 1 || !/^[a-f0-9]{64}$/.test(x.id)) throw Error('Documento o versión no compatible.');
  const field = (v, max, required = false) => { if (typeof v !== 'string' || v.length > max || (required && !v.trim())) throw Error('Texto vacío o demasiado largo.'); return v; };
  const title = field(x.title, 160, true), text = field(x.text, 50000, true), s = x.source;
  if (!s || !['defuddle', 'pdf-inspector', 'windows-ocr', 'windows-speech', 'faster-whisper'].includes(s.parser)) throw Error('Extractor no compatible.');
  const filename = field(s.filename, 160, true), url = field(s.url, 2048), version = field(s.version, 40, true);
  if (/[\\/]/.test(filename)) throw Error('La referencia debe contener solo el nombre del archivo.');
  if (url) { const u = new URL(url); if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) throw Error('Enlace de fuente inválido.'); }
  const createdAt = field(x.createdAt, 40, true); if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(createdAt) || !Number.isFinite(Date.parse(createdAt))) throw Error('Fecha de extracción inválida.');
  return { app: 'nq-academy-documento', v: 1, id: x.id, title, text, source: { filename, url, parser: s.parser, version }, createdAt };
}
function nqDocBundle(documents) { return { app: 'nq-academy-biblioteca-local', v: 1, documents }; }
function nqDocRead(text) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).length > 2 * 1024 * 1024) throw Error('El JSON supera 2 MiB.');
  const raw = JSON.parse(text), list = raw?.app === 'nq-academy-biblioteca-local' && raw.v === 1 ? raw.documents : [raw];
  if (!Array.isArray(list) || list.length > 20) throw Error('La biblioteca admite como máximo 20 documentos.');
  return list.map(nqDocValidate);
}
function nqDocPlan(existing, incoming) {
  const docs = existing.map(nqDocValidate), ids = new Map(docs.map(x => [x.id, JSON.stringify([x.title, x.text, x.source])])); let duplicates = 0, added = 0;
  for (const raw of incoming) {
    const x = nqDocValidate(raw), key = JSON.stringify([x.title, x.text, x.source]);
    if (ids.has(x.id)) { if (ids.get(x.id) !== key) throw Error('Hay un ID con contenido diferente; no se sobrescribirá.'); duplicates++; continue; }
    docs.push(x); ids.set(x.id, key); added++;
  }
  if (docs.length > 20 || new TextEncoder().encode(JSON.stringify(nqDocBundle(docs))).length > NQDOC_MAX) throw Error('Se supera el límite local: 20 documentos o 512 KiB. Exporta una copia y conserva menos documentos.');
  return { documents: docs, duplicates, added };
}
function nqDocWire(host) {
  const escDoc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  host.innerHTML = `<details><summary>Documentos locales</summary><p class="dim">Importa el JSON preparado con el lector local. Se guarda aparte en este navegador; usa «Exportar biblioteca» para respaldarlo o llevarlo a otro equipo. Sin subida a la nube. Máximo 20 documentos y 512 KiB.</p><label>Documento o biblioteca JSON<input type="file" data-doc-file accept=".json,application/json"></label><div data-doc-status role="status" aria-live="polite"></div><button type="button" data-doc-save disabled>Confirmar importación</button><button type="button" data-doc-cancel>Cancelar</button><button type="button" data-doc-export>Exportar biblioteca</button><div data-doc-list></div><h3 data-doc-title></h3><p data-doc-source class="dim" style="overflow-wrap:anywhere"></p><pre data-doc-text style="white-space:pre-wrap;overflow-wrap:anywhere;font:inherit"></pre></details>`;
  const find = selector => host.querySelector(selector), status = find('[data-doc-status]'), button = find('[data-doc-save]'), input = find('[data-doc-file]'); let incoming = null, loading = 0;
  const read = () => { const saved = localStorage.getItem(NQDOC_KEY); return saved == null ? [] : nqDocRead(saved); };
  const download = documents => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(nqDocBundle(documents), null, 2)], { type: 'application/json' })); a.download = 'nq-biblioteca-local.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  const show = row => { find('[data-doc-title]').textContent = row?.title || ''; find('[data-doc-source]').textContent = row ? `${row.source.filename} · ${row.source.url || 'Archivo local'} · ${row.source.parser} ${row.source.version} · extraído ${row.createdAt}` : ''; find('[data-doc-text]').textContent = row?.text || ''; };
  const draw = () => { const docs = read(); find('[data-doc-list]').innerHTML = docs.length ? '<ul>' + docs.map(x => `<li><button type="button" data-doc-open="${x.id}" style="max-width:100%;overflow-wrap:anywhere">${escDoc(x.title)}</button> · ${escDoc(x.source.filename)} <button type="button" data-doc-delete="${x.id}" aria-label="Retirar documento">Retirar</button></li>`).join('') + '</ul>' : '<p class="dim">Todavía no hay documentos locales.</p>'; };
  input.addEventListener('change', async () => {
    const ticket = ++loading; incoming = null; button.disabled = true; status.textContent = ''; const file = input.files[0]; if (!file) return;
    try { if (file.size > 2 * 1024 * 1024) throw Error('El archivo supera 2 MiB.'); const text = await file.text(); if (ticket !== loading) return; incoming = nqDocRead(text); const p = nqDocPlan(read(), incoming); status.textContent = `${p.added} documentos nuevos; ${p.duplicates} duplicados. Revisa la fuente y el texto antes de conservarlos.`; button.disabled = !p.added; show(incoming[0]); }
    catch (e) { if (ticket === loading) status.textContent = e.message; }
  });
  find('[data-doc-cancel]').addEventListener('click', () => { ++loading; incoming = null; input.value = ''; button.disabled = true; status.textContent = 'Importación cancelada; no se guardaron documentos.'; show(null); });
  button.addEventListener('click', () => {
    if (!incoming) return;
    try { const before = read(), expected = JSON.stringify(before), p = nqDocPlan(before, incoming); if (!p.added || !confirm(`Añadir ${p.added} documentos a esta biblioteca local y descargar antes una copia. ¿Continuar?`)) return; download(before); if (JSON.stringify(read()) !== expected) throw Error('La biblioteca cambió durante la revisión. Carga el JSON de nuevo.'); localStorage.setItem(NQDOC_KEY, JSON.stringify(nqDocBundle(p.documents))); ++loading; incoming = null; input.value = ''; button.disabled = true; draw(); status.textContent = `Guardados ${p.added} documentos localmente. Conserva la copia descargada.`; }
    catch (e) { status.textContent = e.message; button.disabled = true; }
  });
  find('[data-doc-export]').addEventListener('click', () => { try { download(read()); status.textContent = 'Biblioteca exportada; conserva el JSON.'; } catch (e) { status.textContent = e.message; } });
  find('[data-doc-list]').addEventListener('click', e => {
    const open = e.target.closest('[data-doc-open]'), remove = e.target.closest('[data-doc-delete]'); if (!open && !remove) return;
    try {
      const docs = read(), id = open ? open.dataset.docOpen : remove.dataset.docDelete, row = docs.find(x => x.id === id); if (!row) return;
      if (open) show(row);
      else if (confirm('¿Retirar este documento de la biblioteca de este navegador? Su archivo original se conserva.')) { localStorage.setItem(NQDOC_KEY, JSON.stringify(nqDocBundle(docs.filter(x => x.id !== id)))); show(null); draw(); }
    } catch (e) { status.textContent = e.message; }
  });
  try { draw(); } catch (e) { status.textContent = 'No se modificó la biblioteca guardada: ' + e.message; }
}
