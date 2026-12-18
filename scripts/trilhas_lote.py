"""Trilha + efeitos de cada Reel do lote (sintetizados, sem direitos de terceiros)."""
import json, sys, wave, numpy as np
from concurrent.futures import ProcessPoolExecutor
L = sys.argv[1] if len(sys.argv) > 1 else "lote02"; SR = 48000
T = lambda d: np.arange(int(SR * d)) / SR
def passa(x, a): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / (1 + (f / a) ** 4), len(x))
def faz(o):
    rng = np.random.default_rng(o["n"]); D = o["dur"] + .1; n = int(SR * D); out = np.zeros(n)
    def por(t, s, g=1.):
        i = max(0, int(t * SR)); s = s[:max(0, n - i)]; out[i:i + len(s)] += s * g
    ruidoB = lambda d, a: passa(rng.normal(size=int(SR * d)), a)
    vush = lambda: ruidoB(.4, 1800) * np.sin(np.pi * T(.4) / .4) ** 2
    def baque(): t = T(.7); return np.sin(2 * np.pi * (45 * t + 1.7 * (1 - np.exp(-t * 18)))) * np.exp(-t * 6) + ruidoB(.7, 4000) * np.exp(-t * 28) * .6
    def pop(): t = T(.12); return np.sin(2 * np.pi * (380 * t + 1500 * t * t)) * np.exp(-t * 30)
    def moeda(): t = T(.25); return (np.sin(2 * np.pi * 1975 * t) + .6 * np.sin(2 * np.pi * 2637 * t)) * np.exp(-t * 16)
    prog = [[45, 45, 41, 43], [40, 43, 45, 43], [43, 43, 46, 41], [38, 41, 43, 45]][o["n"] % 4]; b = [.6, .56, .52, .58][(o["n"] // 4) % 4]
    for i in range(int(D / b)):
        f = 440 * 2 ** ((prog[(i // 8) % 4] - 69) / 12); t = T(.5); por(i * b, np.sin(2 * np.pi * f * t) * np.exp(-t * 5), .11)
        t = T(.3); por(i * b + b / 2, np.sin(2 * np.pi * f * 4 * [1, 1.5, 1.2, 1.5][(i + o["n"]) % 4] * t) * np.exp(-t * 12), .035); t = T(.05); por(i * b + b / 2, rng.normal(size=len(t)) * np.exp(-t * 90), .016)
    for k, c in enumerate(o["cenas"]):
        a = c["t"]; p = c["p"]; fim = o["cenas"][k + 1]["t"] if k + 1 < len(o["cenas"]) else o["dur"]
        if k: por(a - .2, vush(), .2); por(a + .04, pop(), .13)
        if c["cena"] == "moedas":
            for i in range(17): por(a + .45 + i * .075, moeda(), .05)
        if p.get("bate") or (c["cena"] == "carro" and p.get("baixo") and p.get("lombada") and not p.get("lento")):
            x = a + .25
            while x < fim - .3: por(x, baque(), .22); x += 1.25
        if c["cena"] == "airbag" and p.get("abre") and not p.get("murcha"): por(a + .35, baque(), .5)
        if p.get("pipoco") or p.get("fogo"):
            x = a + .1
            while x < fim - .1: por(x, ruidoB(.09, 2500) * np.exp(-T(.09) * 50), .5); x += .14 + rng.random() * .2
        if p.get("chuva") or c["cena"] == "enchente": s = ruidoB(fim - a, 3500); s *= np.minimum(1, np.minimum(np.arange(len(s)), np.arange(len(s))[::-1]) / (.2 * SR)); por(a, s, .05)
        if c["cena"] == "final": por(a + .4, moeda(), .16)
    out *= np.minimum(1, np.linspace(D, 0, n) / .6); out = np.tanh(out) * .8
    with wave.open(f"public/{L}/trilha{o['n']:02d}.wav", "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype("<i2").tobytes())
if __name__ == "__main__":
    with ProcessPoolExecutor(6) as ex: list(ex.map(faz, json.load(open(f"src/{L}.json", encoding="utf-8"))))
    print("trilhas ok")
