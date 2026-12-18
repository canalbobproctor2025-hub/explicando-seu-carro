import sys, math
from pathlib import Path
from PIL import Image, ImageDraw
C, L, W = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]) if len(sys.argv) > 3 else 240; F = sorted(Path("out/ql").glob("*.jpeg")); H = W * 16 // 9
for old in Path("out").glob("fl*.jpg"): old.unlink()
for k in range(math.ceil(len(F) / (C * L))):
    im = Image.new("RGB", (C * W, L * H))
    for i, f in enumerate(F[k * C * L:(k + 1) * C * L]):
        a = Image.open(f).resize((W, H)); ImageDraw.Draw(a).text((4, 4), f.stem, fill="white", stroke_width=2, stroke_fill="black"); im.paste(a, (i % C * W, i // C * H))
    im.save(f"out/fl{k}.jpg", quality=86)
print(len(F), "quadros em", k + 1, "folhas")
