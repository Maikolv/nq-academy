// Une las piezas de src/ en una sola página. Uso: node scripts/build.mjs
import fs from 'node:fs';
const r = f => fs.readFileSync(f, 'utf8');
const j = (f, d) => { try { return JSON.parse(r(f)); } catch { return d; } };
// Apuntes y afirmaciones extra sacados de las listas (data/notes.json)
function extra() { const n = j('data/notes.json', { videos: [], facts: [] });
  return 'const NOTES = ' + JSON.stringify(n.videos) + ';\nfor (const x of ' + JSON.stringify(n.facts) + ') { if (!FACTS[x.lv]) continue; if (x.v) FACTS[x.lv].V.push(x.v); else if (x.f && x.fix) FACTS[x.lv].F.push([x.f, x.fix]); }'; }
const today = new Date().toISOString().slice(0, 10);
const js = [`const UPDATED = "${today}";`, `let HOLIDAYS = ${JSON.stringify(j('data/holidays.json', {}))};`, `let MARKET = ${JSON.stringify(j('data/market.json', {}))};`,
  r('src/content1.js'), r('src/content2.js'), r('src/quiz.js'), extra(), 'let LIVE = ' + JSON.stringify(j('data/streams.json', {})) + ';', 'let CAL = ' + JSON.stringify(j('data/calendar.json', {})) + ';', 'const ACADEMY_NOTES = ' + JSON.stringify(j('data/academy.json', [])) + ';', r('src/extras.js'), r('src/content3.js'), r('src/extras2.js'), r('src/ui2.js'), 'let NEWS = ' + JSON.stringify(j('data/news.json', {})) + ';', 'let ALERTS = ' + JSON.stringify(j('data/alerts.json', {})) + ';', r('src/panel.js'), r('src/diario.js'), r('src/voz.js'), r('src/diaria.js'), r('src/auto.js'), r('src/engine.js')].join('\n');
const page = r('src/shell.html') + '<script>\n' + js.replace(/<\/script/gi, '<\\/script') + '\n</script>\n';
fs.writeFileSync('index.html', '<!doctype html>\n<html lang="es">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<style>body{margin:0}</style>\n' + page);
fs.writeFileSync('../index.html', page); // copia sin cabecera para la página privada
console.log('ok', page.length, 'bytes');
