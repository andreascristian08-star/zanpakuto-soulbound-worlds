import json, os
from PIL import Image
from extract import cut, pack
import bosses_cfg as C
OUT = "/home/claude/zanpakuto-soulbound-worlds/public/bosses"
os.makedirs(OUT, exist_ok=True)
summary = {}
for boss, sheet, rows, thr in [("kyoru", "kyoru.png", C.KYORU, 11), ("menos", "menos.png", C.MENOS, 9),
                               ("girl", "fischer.png", C.FISCHER0, 11), ("fischer1", "fischer.png", C.FISCHER1, 11), ("fischer2", "fischer.png", C.FISCHER2, 11)]:
    meta = pack(boss, cut(sheet, rows, thr), OUT)
    summary[boss] = {a: len(v) for a, v in meta.items()}
# cinematic art from the Fischer sheet, kept as painted (no cut-out)
im = Image.open("fischer.png")
panels = [(32, 584, 203, 681), (235, 584, 357, 681), (390, 584, 512, 681), (545, 584, 667, 681), (700, 584, 822, 681), (846, 584, 966, 681)]
strip = Image.new("RGB", (sum(b[2] - b[0] for b in panels), 97)); x = 0; cine = []
for b in panels:
    c = im.crop(b); strip.paste(c, (x, 0)); cine.append({"x": x, "y": 0, "w": c.width, "h": c.height}); x += c.width
strip.save(f"{OUT}/fischer_mask.png")
for name, box in [("art_girl", (1170, 0, 1536, 292)), ("art_hollow", (1170, 292, 1536, 600)), ("art_awakened", (1170, 600, 1536, 1024))]:
    im.crop(box).save(f"{OUT}/{name}.png")
json.dump({"mask": cine}, open(f"{OUT}/fischer_mask.json", "w"))
print(json.dumps(summary))
for f in sorted(os.listdir(OUT)): print(f, os.path.getsize(f"{OUT}/{f}"))
