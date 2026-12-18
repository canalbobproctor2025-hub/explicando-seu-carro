"""Le lote02/roteiros.txt, valida e grava lote02/narracao.txt (um texto so, com pausa entre os Reels)."""
import json, re, sys
from pathlib import Path

LOTE = Path(sys.argv[1] if len(sys.argv) > 1 else "lote02")


def ler(lote=LOTE):
    reels = []
    for b in re.split(r"^@", (lote / "roteiros.txt").read_text(encoding="utf-8"), flags=re.M):
        if not b.strip():
            continue
        cab, *linhas = b.strip().split("\n")
        slug, t1, t2, legenda, tags = cab.split("|")
        cenas = []
        for l in linhas:
            c, rot, frase = [x.strip() for x in l.split(" >", 2)]
            frase = frase.lstrip("> ").strip()
            nome, *ps = c.split()
            p = {}
            for x in ps:
                k, v = x.split("=", 1)
                p[k] = float(v) if re.fullmatch(r"[\d.]+", v) else v.replace("_", " ")
            cenas.append({"cena": nome, "p": p, "rot": rot, "frase": frase})
        reels.append({"slug": slug, "t1": t1, "t2": t2, "legenda": legenda, "tags": tags.split(), "cenas": cenas})
    return reels


if __name__ == "__main__":
    R = ler()
    assert len({r["slug"] for r in R}) == len(R)
    usos, tot = {}, 0
    for r in R:
        w = sum(len(c["frase"].split()) for c in r["cenas"])
        tot += w
        assert r["cenas"][-1]["cena"] == "final" and not r["cenas"][0]["rot"], r["slug"]
        assert all(c["frase"] and (c["rot"] or i in (0, len(r["cenas"]) - 1)) for i, c in enumerate(r["cenas"])), r["slug"]
        if not 55 <= w <= 100:
            print("tamanho", r["slug"], w)
        if max(len(r["t1"]), len(r["t2"])) > 18:
            print("titulo", r["t1"], r["t2"])
        for c in r["cenas"]:
            usos.setdefault(c["cena"], set()).update(f"{k}" for k in c["p"])
    for k, v in usos.items():
        print(k, sorted(v))
    txt = '\n\n<break time="2.5s"/>\n\n'.join("\n".join(c["frase"] for c in r["cenas"]) for r in R)
    (LOTE / "narracao.txt").write_text(txt, encoding="utf-8")
    print(len(R), "reels |", tot, "palavras |", len(txt), "caracteres | ~", round(tot / 160), "min")
