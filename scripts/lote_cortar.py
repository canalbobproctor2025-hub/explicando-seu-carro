"""Corta lote/narracao.mp3 em um audio por Reel (pausas longas) e gera src/<lote>.json com cenas e legendas."""
import json, re, subprocess, sys, unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from lote_texto import ler
LOTE = Path(sys.argv[1] if len(sys.argv) > 1 else "lote02"); R = ler(LOTE)
norm = lambda w: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", w.lower()).encode("ascii", "ignore").decode())
seg = lambda s: sum(float(x.replace(",", ".")) * m for x, m in zip(s.split(":"), (3600, 60, 1)))
P = []  # (palavra, inicio, fim, fim_de_trecho)
for a, b, c in re.findall(r"(\S+) --> (\S+)\n(.+?)(?:\n\n|\Z)", (LOTE / "narracao.srt").read_text(encoding="utf-8").replace("\r", ""), re.S):
    a, b, ws = seg(a), seg(b), c.split(); tot = sum(len(w) + 1 for w in ws); ac = 0
    for i, w in enumerate(ws):
        P.append((w, a + (b - a) * ac / tot, a + (b - a) * (ac + len(w)) / tot, i == len(ws) - 1)); ac += len(w) + 1
S = [l.split(": ") for l in (LOTE / "silencios.txt").read_text().split("\n") if l]
ini = [float(v) for k, v in S if k == "silence_start"]; fim = [float(v) for k, v in S if k == "silence_end"]
longos = [(a, b) for a, b in zip(ini, fim) if b - a > 1.5]; assert len(longos) == len(R) - 1
durT = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(LOTE / "narracao.mp3")], capture_output=True, text=True).stdout)
lim = list(zip([0] + [b for _, b in longos], [a for a, _ in longos] + [durT])); out, i, maior = [], 0, 0
pub = Path("public") / LOTE.name; pub.mkdir(parents=True, exist_ok=True)
for n, (r, (a0, b0)) in enumerate(zip(R, lim), 1):
    ini_r = max(0, a0 - 0.08); cenas, leg = [], []
    for c in r["cenas"]:
        ws = c["frase"].split(); tr = P[i:i + len(ws)]; i += len(ws)
        assert [norm(x[0]) for x in tr] == [norm(w) for w in ws], (r["slug"], ws, [x[0] for x in tr])
        assert a0 - 0.35 <= tr[0][1] and tr[-1][2] <= b0 + 0.45, (r["slug"], c["frase"], tr[0][1], tr[-1][2], a0, b0)
        t = min((f for f in fim if abs(f - tr[0][1]) < 0.35), key=lambda f: abs(f - tr[0][1]), default=tr[0][1]) if cenas else a0; maior = max(maior, abs(t - tr[0][1]))
        cenas.append({**{k: c[k] for k in ("cena", "p", "rot")}, "t": round(max(0, t - ini_r - 0.06), 3) if cenas else 0})
        atual = []
        for k, (w, x, y, ult) in enumerate(tr):
            atual.append([w, round(x - ini_r, 3)])
            if ult or len(atual) >= 5 or sum(len(q[0]) + 1 for q in atual) > 24 or k == len(tr) - 1:
                leg.append({"a": atual[0][1], "b": round(y - ini_r, 3), "p": atual}); atual = []
    j = 1  # junta pedacos de uma palavra so
    while j < len(leg):
        if len(leg[j]["p"]) == 1 and len(leg[j-1]["p"]) <= 4 and leg[j]["a"] - leg[j-1]["b"] < 0.15 and not re.search(r"[.?!]$", leg[j-1]["p"][-1][0]):
            leg[j-1]["p"] += leg[j]["p"]; leg[j-1]["b"] = leg[j]["b"]; del leg[j]
        else: j += 1
    out.append({"n": n, "slug": r["slug"], "t1": r["t1"], "t2": r["t2"], "dur": round(b0 - ini_r + 0.75, 3), "voz": [round(ini_r, 3), round(b0 + 0.12, 3)], "cenas": cenas, "leg": leg})
assert i == len(P), (i, len(P))
def corta(o):
    a, b = o["voz"]; subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(a), "-to", str(b), "-i", str(LOTE / "narracao.mp3"), "-af", f"afade=t=in:d=0.02,afade=t=out:st={b - a - 0.06}:d=0.06", "-ar", "48000", "-ac", "1", str(pub / f"{o['n']:02d}.wav")], check=True)
with ThreadPoolExecutor(6) as ex: list(ex.map(corta, out))
Path(f"src/{LOTE.name}.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
d = [o["dur"] for o in out]; print("ok", len(out), "| duracao min/media/max", min(d), round(sum(d) / len(d), 1), max(d), "| maior ajuste", round(maior, 2))
print("cena mais curta", min(b["t"] - a["t"] for o in out for a, b in zip(o["cenas"], o["cenas"][1:])), "| legenda mais longa", max(sum(len(w[0]) + 1 for w in l["p"]) for o in out for l in o["leg"]))
