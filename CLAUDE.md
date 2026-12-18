# Explicando Seu Carro (@explicandoseucarro)
Reels animados em 3D (codigo), em portugues do Brasil: curiosidades e prevencao para o motorista comum.
- Postagem: skill /instagram-nuvem (GitHub Actions, `relogio.yml`). Horarios padrao: 8h, 11h30, 14h, 18h, 21h (Brasilia).
- Fila: `postagem/fila/<lote>/NN-nome.mp4` + `.txt` (legenda) + `.png` (capa).
- Voz aprovada pelo usuario no Dark Planner: Will - Natural Brazilian Narrator, `64909a01-8c04-45a7-859f-7597e36dbe59`.
- Segredos so no `.env` (PC) e nos segredos do GitHub.
- Nao ligar o relogio antes de o usuario aprovar os videos.

## Producao dos Reels (Remotion + three.js, tudo em codigo)
- `src/kit.tsx` camera, luz, materiais, particulas | `src/motor.tsx` cilindro em corte, valvulas, polias, correia | `src/carro.tsx` carro, estrada, mecanico
- Um Reel = `roteiro_NN_*.txt` -> `audio/NN.mp3` + `.srt` -> `src/legendaNN.ts` + `src/cenasNN.tsx` (uma funcao por cena, tempo em segundos da narracao) -> `scripts/trilhaNN.py`
- Conferir: `node scripts/quadros.mjs 01 1.5 20.9 ...` e `bash scripts/folha.sh saida.jpg 4x3`
- Renderizar: `npx remotion render src/index.tsx Reel01 out/reel01.mp4 --gl=angle --concurrency=6 --crf=17` (cerca de 1 min); audio final em -14 LUFS
- Rotulos nunca na faixa da legenda (y 1290 a 1580). Titulo no topo, palavra forte em amarelo.
- Roteiro e video 01 aprovados em 18/12/2026 (publicado em 18/12/2026: https://www.instagram.com/reel/DhF7U-Eq27K/). Cada video pronto precisa do OK do usuario antes de ir para a fila na nuvem.
- Foto e textos do perfil: `identidade/`
- Envio na nuvem: o Instagram busca o video pelo link do Release (`criar_container_link`). O envio direto (rupload) recusou o Reel 01 todas as vezes.
