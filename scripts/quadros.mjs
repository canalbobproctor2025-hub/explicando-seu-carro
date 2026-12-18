// Renderiza quadros de conferência: node scripts/quadros.mjs 01 1.5 5.6 ...  (reaproveita um só navegador, 4 por vez)
import {bundle} from '@remotion/bundler'; import {selectComposition, renderStill, openBrowser} from '@remotion/renderer'; import fs from 'fs';
const [id, ...ts] = process.argv.slice(2); const nav = fs.existsSync('out/navegador.txt') ? fs.readFileSync('out/navegador.txt', 'utf8').trim() : null; const opt = {chromiumOptions: {gl: 'angle'}, browserExecutable: nav};
const serveUrl = await bundle({entryPoint: 'src/index.tsx', publicDir: 'public'}); const browser = await openBrowser('chrome', opt); fs.mkdirSync('out/q', {recursive: true});
const fila = ts.map((t) => +t), composition = await selectComposition({serveUrl, id: 'Reel' + id, puppeteerInstance: browser, ...opt});
await Promise.all([0, 1, 2, 3].map(async () => { while (fila.length) { const t = fila.shift(); await renderStill({serveUrl, composition, frame: Math.round(t * 30), output: `out/q/${t.toFixed(2).padStart(5, '0')}.jpeg`, imageFormat: 'jpeg', scale: 0.4, puppeteerInstance: browser, overwrite: true, ...opt}); } }));
await browser.close({silent: true}); 
