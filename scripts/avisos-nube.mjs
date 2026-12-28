// Respaldo desde GitHub Actions: si el tablero del equipo dejó de editarse, mantiene otro con datos retrasados. Nunca propone entradas ni conoce cuentas.
// El registro de Actions es público: solo se escriben estados, nunca chats ni textos.
import { pathToFileURL } from 'node:url'; import { enVentana, noticiaCerca, siguienteSesion, telegram } from '../bridge/avisos-telegram.mjs';
import { claro, crearCruces, noticiaClara, textoCruce } from '../bridge/tablero.mjs'; import { filasMacro, leerMacro, leerVelas, nivelesVelas } from '../bridge/mercado.mjs';
const MIN = 60000, PUB = 'https://maikolv.github.io/nq-academy/data/', n2 = v => v.toFixed(2), hora = (t, x) => new Date(t).toLocaleString('es-MX', { timeZone: 'America/Mexico_City', hour: '2-digit', minute: '2-digit', hour12: false, ...x });

// 'ajeno' = este bot o chat no es el del tablero: no se escribe nada.
export function estadoEquipo(fijado, t) {
  const x = fijado?.text || ''; if (x.startsWith('📴')) return 'respaldo'; if (!/^(📋|✅|🟢|🔴)/u.test(x)) return 'ajeno';
  return t - Math.max(fijado.date || 0, fijado.edit_date || 0) * 1000 < (/^(🟢|🔴)/u.test(x) ? 20 : 12) * MIN ? 'encendido' : 'apagado';
}
export function textoRespaldo({ t, sesion, velas, eventos, macro, cot, fed }) {
  const v = velas.at(-1), s = velas.filter(x => x.t >= sesion.apertura), sig = siguienteSesion(sesion), n = v ? nivelesVelas(velas, sesion.apertura) : [], a = n.filter(x => x.precio > v?.c).sort((x, y) => x.precio - y.precio)[0], b = n.filter(x => x.precio <= v?.c).sort((x, y) => y.precio - x.precio)[0], q = x => x ? `${claro(x.nombre)} ${n2(x.precio)}` : 'ninguno';
  const prox = (eventos || []).filter(e => Date.parse(e.d) > t && Date.parse(e.d) - t < 5 * 864e5).slice(0, 3);
  return [`📴 EQUIPO APAGADO · ${sesion.nombre} · ${hora(t)}`, 'Datos con retraso: sirven para orientarte, NO para entrar.', '',
    ...(v ? [`NQ: ${n2(v.c)} (dato de las ${hora(v.t + 5 * MIN)})`, ...(s.length ? [`Sesión: máximo ${n2(Math.max(...s.map(x => x.h)))} · mínimo ${n2(Math.min(...s.map(x => x.l)))}`] : []), `⬆️ ${q(a)}`, `⬇️ ${q(b)}`] : ['Sin precio del NQ ahora']),
    '', '🌎 MERCADO', ...filasMacro(macro, t, v?.c, cot, fed), '', '📰 NOTICIAS', ...(!eventos ? ['Calendario no disponible: revísalo tú'] : prox.length ? prox.map(e => `${hora(Date.parse(e.d), { weekday: 'short', day: 'numeric' })} · ${noticiaClara(e.t)}`) : ['Sin noticias fuertes en 5 días']),
    '', ...(sig ? [`Sigue ${sig.nombre} a las ${hora(sig.t)}`] : []), 'Para presión, entradas y calls/puts, enciende el equipo con ATAS.'].join('\n');
}
export async function respaldar({ tg, ahora = Date.now, leer, dormir, hasta }) {
  let id = null, clave = '', cruza = null; const dichas = new Set(); let previo = '';
  while (ahora() < hasta) {
    const t = ahora(), sesion = enVentana(t), chat = sesion && await tg('getChat', {}), e = !sesion ? 'sin sesión' : chat ? estadoEquipo(chat.pinned_message, t) : 'sin respuesta'; if (e !== previo) { console.log(new Date(t).toISOString(), e); previo = e; }
    if (e === 'respaldo') id = chat.pinned_message.message_id;
    if (e === 'encendido' && id) { await tg('unpinChatMessage', { message_id: id }); id = null; }
    if (e === 'respaldo' || e === 'apagado') {
      const d = await leer(), text = textoRespaldo({ t, sesion, ...d }), k = sesion.nombre + sesion.apertura; if (clave !== k) { clave = k; cruza = crearCruces(); }
      if (e === 'respaldo') await tg('editMessageText', { message_id: id, text }); else { const m = await tg('sendMessage', { text }); if (m?.message_id) { id = m.message_id; await tg('pinChatMessage', { message_id: id, disable_notification: true }); } }
      const nota = noticiaCerca(d.eventos, t, 15, 0); if (nota && !dichas.has(nota.d + nota.t)) { dichas.add(nota.d + nota.t); await tg('sendMessage', { text: `📰 Noticia a las ${hora(Date.parse(nota.d))}: ${noticiaClara(nota.t)}. Mejor no entrar pegado a ella.` }); }
      const v = d.velas.at(-1), c = v && cruza(v.c, nivelesVelas(d.velas, sesion.apertura)); if (c) await tg('sendMessage', { text: `📌 Con retraso: el NQ ${textoCruce(c)}. No es una entrada.` });
    }
    await dormir(5 * MIN);
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const token = (process.env.AVISOS_TELEGRAM_TOKEN || '').trim(), ids = process.env.AVISOS_TELEGRAM_CHAT || '', chats = ids.split(',').map(x => x.trim()).filter(x => /^\d+$/.test(x)); // solo chats privados, nunca grupos
  if (!token || !chats.length) { console.log('Faltan los secretos de Telegram.'); process.exit(0); }
  const j = async f => { try { const r = await fetch(PUB + f, { signal: AbortSignal.timeout(10000) }); return r.ok ? await r.json() : null; } catch { return null; } };
  const leer = async () => { const [velas, macro, cal, cot, fed] = await Promise.all([leerVelas().catch(() => []), leerMacro(), j('calendar.json'), j('cot.json'), j('news.json')]); return { velas, macro, cot, fed, eventos: Array.isArray(cal?.events) ? cal.events : null }; };
  const hasta = Date.now() + (process.argv[2] === '--una' ? 1 : 330 * MIN), dormir = ms => process.argv[2] === '--una' ? null : new Promise(r => setTimeout(r, ms));
  await Promise.all(chats.map(chat => respaldar({ hasta, leer, dormir, tg: (m, c) => telegram(m, c, { env: { FUTUROSLAB_TELEGRAM_TOKEN: token, FUTUROSLAB_TELEGRAM_CHAT: chat } }) })));
}
