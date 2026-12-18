"""Finaliza o lote: audio em -14 LUFS, checagem (duracao, preto, congelado), capa e legenda em postagem/fila/<lote>/.
Uso: python scripts/finalizar_lote.py lote02   (pode rodar durante a renderizacao; pula o que ja foi feito)"""
import json, re, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
L = sys.argv[1]; O = Path("out") / L; F = Path("postagem/fila") / L; F.mkdir(parents=True, exist_ok=True)
R = json.load(open(f"src/{L}.json", encoding="utf-8"))
cab = [l[1:].split("|") for l in open(f"{L}/roteiros.txt", encoding="utf-8").read().split("\n") if l.startswith("@")]
CTA = ["💾 Salva pra lembrar e manda pra quem precisa ver isso.", "📲 Marca aquele amigo que faz isso no carro.", "💬 Já aconteceu com você? Conta nos comentários.", "💾 Salva esse vídeo: um dia você vai precisar.", "📲 Envia pra quem acabou de comprar um carro."]
def ff(*a): return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-y", *a], capture_output=True, text=True, encoding="utf-8", errors="replace")
def faz(r):
    n, N, c = r["n"], f"{r['n']:02d}", cab[r["n"] - 1]; assert c[0] == r["slug"]
    ent, sai = O / f"{N}.mp4", F / f"{N}-{r['slug']}.mp4"
    if not ent.exists(): return N, None, []
    gancho = re.split(r"(?<=[.?!])\s", " ".join(p[0] for l in r["leg"] for p in l["p"]))[0]
    tags = " ".join("#" + t for t in dict.fromkeys(c[4].split() + ["carros", "dicasautomotivas", "mecanica", "curiosidades"]))
    sai.with_suffix(".txt").write_text(f"{gancho} 🚗\n\n{c[3]}\n\n{CTA[n % 5]}\n👉 Siga @explicandoseucarro para entender seu carro por dentro.\n\n{tags}\n", encoding="utf-8")
    shutil.copy(O / f"{N}.png", sai.with_suffix(".png"))
    if not sai.exists() or sai.stat().st_mtime < ent.stat().st_mtime:
        j = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", ff("-i", str(ent), "-vn", "-af", "loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json", "-f", "null", "-").stderr).group(0))
        tmp = sai.with_suffix(".tmp.mp4"); x = ff("-i", str(ent), "-c:v", "copy", "-af", f"loudnorm=I=-14:TP=-1.2:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", str(tmp))
        if x.returncode: return N, None, ["ffmpeg " + x.stderr[-200:]]
        tmp.replace(sai)
    e = ff("-i", str(sai), "-vf", "scale=270:-1,blackdetect=d=0.1:pix_th=0.05,freezedetect=n=0.0005:d=0.9", "-af", "ebur128=peak=true", "-f", "null", "-").stderr; p = []
    lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1]); pico = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", e)[-1]); h, m, s = re.search(r"Duration: (\d+):(\d+):([\d.]+)", e).groups(); d = int(h) * 3600 + int(m) * 60 + float(s)
    if abs(d - r["dur"]) > .15: p.append(f"duracao {d} x {r['dur']}")
    if abs(lufs + 14) > 1.2 or pico > -.3: p.append(f"audio {lufs} pico {pico}")
    if "black_start" in e: p.append("preto")
    if "freeze_start" in e: p.append("congelado em " + ",".join(re.findall(r"freeze_start: ([\d.]+)", e)))
    if "1080x1920" not in e: p.append("tamanho")
    if len(sai.with_suffix(".txt").read_text(encoding="utf-8")) > 2100: p.append("legenda longa")
    return N, (d, lufs, pico, sai.stat().st_size / 1e6), p
if __name__ == "__main__":
    with ThreadPoolExecutor(4) as ex: res = list(ex.map(faz, R))
    ok = [x for x in res if x[1]]; print(len(ok), "de", len(R), "finalizados")
    for N, m, p in res:
        if p: print(N, "|", "; ".join(p))
    if ok: print("LUFS", min(x[1][1] for x in ok), max(x[1][1] for x in ok), "| pico max", max(x[1][2] for x in ok), "| MB max", round(max(x[1][3] for x in ok), 1), "| total min", round(sum(x[1][0] for x in ok) / 60, 1))
