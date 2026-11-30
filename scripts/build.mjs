// Une las piezas de src/ en una sola página. Uso: node scripts/build.mjs
import fs from 'node:fs';
const r = f => fs.readFileSync(f, 'utf8');
const j = (f, d) => { try { return JSON.parse(r(f)); } catch { return d; } };
const today = new Date().toISOString().slice(0, 10);
const js = [`const UPDATED = "${today}";`, `let MARKET = ${JSON.stringify(j('data/market.json', {}))};`,
  r('src/content1.js'), r('src/content2.js'), r('src/quiz.js'), r('src/engine.js')].join('\n');
const page = r('src/shell.html') + '<script>\n' + js.replace(/<\/script/g, '<\/script') + '\n</script>\n';
fs.writeFileSync('index.html', '<!doctype html>\n<html lang="es">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<style>body{margin:0}</style>\n' + page);
fs.writeFileSync('../index.html', page); // copia sin cabecera para la página privada
console.log('ok', page.length, 'bytes');
