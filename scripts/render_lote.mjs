// node scripts/render_lote.mjs lote02 [1,2,3|tudo]  -> out/lote02/NN.mp4 + NN.png (retoma de onde parou)
import {bundle} from '@remotion/bundler'; import {selectComposition, renderMedia, renderStill} from '@remotion/renderer'; import fs from 'fs';
const [lote, quais = 'tudo'] = process.argv.slice(2), opt = {chromiumOptions: {gl: 'angle'}, browserExecutable: fs.readFileSync('out/navegador.txt', 'utf8').trim(), logLevel: 'error'};
const R = JSON.parse(fs.readFileSync(`src/${lote}.json`, 'utf8')), D = `out/${lote}`; fs.mkdirSync(D, {recursive: true});
const fila = R.map((r) => r.n).filter((n) => quais === 'tudo' || quais.split(',').includes(String(n))), serveUrl = await bundle({entryPoint: 'src/index.tsx', publicDir: 'public'}); let falhas = 0;
await Promise.all([0, 1].map(async () => { while (fila.length) { const n = fila.shift(), N = String(n).padStart(2, '0'), inputProps = {lote, n}, t0 = Date.now(); if (fs.existsSync(`${D}/${N}.mp4`) && fs.existsSync(`${D}/${N}.png`)) continue;
  for (let k = 0; k < 2; k++) try { const c = await selectComposition({serveUrl, id: 'Lote', inputProps, ...opt}), capa = await selectComposition({serveUrl, id: 'CapaLote', inputProps, ...opt}); await renderStill({serveUrl, composition: capa, inputProps, output: `${D}/${N}.png`, overwrite: true, ...opt});
    await renderMedia({serveUrl, composition: c, inputProps, codec: 'h264', crf: 18, concurrency: 5, outputLocation: `${D}/${N}.parcial.mp4`, overwrite: true, ...opt}); fs.renameSync(`${D}/${N}.parcial.mp4`, `${D}/${N}.mp4`); console.log('ok', N, Math.round((Date.now() - t0) / 1000) + 's'); break; } catch (e) { console.log('ERRO', N, String(e.message).slice(0, 200)); if (k) falhas++; } } }));
console.log('FIM falhas', falhas); process.exit(falhas ? 1 : 0);
