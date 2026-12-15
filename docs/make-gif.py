"""Stitch docs/frames/*.png (from docs/capture.mjs) into docs/images/demo.gif. Needs Pillow."""
import json
from pathlib import Path
from PIL import Image

docs = Path(__file__).resolve().parent
frames = docs / "frames"
scenes = json.loads((frames / "scenes.json").read_text())
CLEAR = 255  # palette slot reserved for the transparent rounded corners

images = []
for n, _ in enumerate(scenes, 1):
    rgba = Image.open(frames / f"{n:02}.png").convert("RGBA")
    frame = rgba.convert("RGB").quantize(colors=255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    frame.paste(CLEAR, mask=rgba.getchannel("A").point(lambda a: 255 if a < 128 else 0))
    images.append(frame)

out = docs / "images" / "demo.gif"
images[0].save(out, save_all=True, append_images=images[1:], duration=[s["hold"] for s in scenes],
               loop=0, transparency=CLEAR, disposal=2, optimize=False)
print(f"Wrote {out.relative_to(docs.parent)} ({out.stat().st_size // 1024} KB, {len(images)} frames)")
