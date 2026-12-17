#!/usr/bin/env python3
"""Photolog images (Lucas, 17.12.2026).

Exports every Photolog image from Lucas's finished log into public/images/photolog/:
  <name>.webp       long side 1600 px (gallery, desktop)
  <name>-800.webp   long side 800 px (gallery, phones)
  sprite.webp       one 96 px square per image, 8 per row (the hero collage draws from it)
  tile.webp         the homepage tile, the same mini-cube collage as a still
and prints the list the page uses (order, size, caption key).

Bildkompetenz comes from the submitted PDF (the submission order). Left out on purpose:
the Poor Images chapter (found film stills) and the Archive page (found archive material),
both other people's images. The Concept typology is one slide, rebuilt as its 5x4 grid;
Performance and Political removed (Lucas, 17.12.2026). Technical intro keeps only the mirrored
night portrait (Lucas, 17.12.2026: the long-lens/wide-angle pair and the four red taps removed).

Usage: python3 scripts/photolog/export.py
"""
import io, json, os, random
import fitz
from PIL import Image, ImageDraw, ImageOps

LOG = os.path.expanduser("~/Documents/creative-work/finished/log_photos:videos")
PDF = LOG + "/26.01.28_Bildkompetenz_Portfolio/Bildkompetenz_Portfolio.pdf"
OUT = os.path.join(os.path.dirname(__file__), "../../public/images/photolog")
os.makedirs(OUT, exist_ok=True)

doc = fitz.open(PDF)

def xref_image(xref):
    return Image.open(io.BytesIO(doc.extract_image(xref)["image"])).convert("RGB")

def clip(page, rect, dpi=300):
    pix = doc[page - 1].get_pixmap(clip=fitz.Rect(*rect), dpi=dpi)
    return Image.frombytes("RGB", (pix.width, pix.height), pix.samples)

def typology():
    """The 5x4 cigarette typology of page 23, each cell from its own rect, gaps transparent."""
    xs, ys = [189, 328, 467, 608, 746], [35, 217, 400, 583]
    cw, ch = 115.2, 156.0
    s = 300 / 72
    ox, oy = xs[0], ys[0]
    W = round((xs[-1] + cw - ox) * s); H = round((ys[-1] + ch - oy) * s)
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for y in ys:
        for x in xs:
            cell = clip(23, (x, y, x + cw, y + ch))
            out.paste(cell, (round((x - ox) * s), round((y - oy) * s)))
    return out

def grid(xrefs, cols, gap=40):
    """Several pictures as one slide (Lucas, 17.12.2026: the political wheels as one collage).
    Every cell takes the first picture's size; gaps are transparent."""
    ims = [xref_image(x) for x in xrefs]
    w, h = ims[0].size
    rows = -(-len(ims) // cols)
    out = Image.new("RGBA", (cols * w + (cols - 1) * gap, rows * h + (rows - 1) * gap), (0, 0, 0, 0))
    for i, im in enumerate(ims):
        out.paste(ImageOps.fit(im, (w, h), Image.LANCZOS), ((i % cols) * (w + gap), (i // cols) * (h + gap)))
    return out

# (file stem, image, caption key)
ITEMS = [
    ("elevator", Image.open(LOG + "/26.02.06_Digital_Elevator/final.PNG").convert("RGB"), "elevator"),
    ("bk-01-technik", clip(4, (0, 181, 1191, 575), dpi=200), "technique"),
    ("bk-08-komposition", xref_image(35), "composition"),
    ("bk-09-komposition", xref_image(39), "composition"),
    ("bk-10-komposition", xref_image(44), "composition"),
    ("bk-11-komposition", xref_image(47), "composition"),
    ("bk-12-portraet", xref_image(53), "portrait"),
    ("bk-13-portraet", xref_image(55), "portrait"),
    ("bk-14-portraet", xref_image(59).rotate(90, expand=True), "portrait"),  # turned sideways (Lucas, 17.12.2026)
    ("bk-15-reproduktion", xref_image(85), "reproduction"),
    ("bk-16-reproduktion", xref_image(86), "reproduction"),
    ("bk-17-reproduktion", xref_image(89), "reproduction"),
    ("bk-18-konzept", typology(), "concept"),
]

def fit(im, long_side):
    im = im.copy()
    im.thumbnail((long_side, long_side), Image.LANCZOS)
    return im

listing = []
cells = []
for stem, im, cap in ITEMS:
    fit(im, 1600).save(f"{OUT}/{stem}.webp", quality=82, method=6)
    fit(im, 800).save(f"{OUT}/{stem}-800.webp", quality=80, method=6)
    big = fit(im, 1600)
    listing.append({"src": stem, "w": big.width, "h": big.height, "cap": cap})
    sq = ImageOps.fit(im.convert("RGBA") if im.mode == "RGBA" else im, (96, 96), Image.LANCZOS)
    cells.append(sq.convert("RGB") if sq.mode != "RGBA" else
                 Image.alpha_composite(Image.new("RGBA", sq.size, (220, 220, 227, 255)), sq).convert("RGB"))

# Sprite: 8 per row, 96 px cells, no gaps (the page draws the gaps).
cols = 8
rows = -(-len(cells) // cols)
sprite = Image.new("RGB", (cols * 96, rows * 96), (220, 220, 227))
for i, c in enumerate(cells):
    sprite.paste(c, ((i % cols) * 96, (i // cols) * 96))
sprite.save(f"{OUT}/sprite.webp", quality=78, method=6)

# Hero collage sprite (Lucas, 17.12.2026: "keep this collage"): every gallery picture plus
# the Bildkompetenz pictures taken out of the gallery, so the hero keeps all of them.
HERO_EXTRA = [17, 18, 23, 25, 27, 29, 149, 152, 155, 158, 164, 166, 168, 170, 172, 174]
hero_cells = cells + [ImageOps.fit(xref_image(x), (96, 96), Image.LANCZOS) for x in HERO_EXTRA]
hrows = -(-len(hero_cells) // cols)
hsprite = Image.new("RGB", (cols * 96, hrows * 96), (220, 220, 227))
for i, c in enumerate(hero_cells):
    hsprite.paste(c, ((i % cols) * 96, (i // cols) * 96))
hsprite.save(f"{OUT}/collage.webp", quality=78, method=6)
print("hero cells", len(hero_cells), file=__import__("sys").stderr)

# Homepage tile: the collage as a 3:2 still, same rules as the hero (no cell next to its
# own image on the left or above). Transparent gaps, so the page surface shows between cubes.
def collage(cols, rows, cell, gap, seed=7):
    rnd = random.Random(seed)
    W = cols * cell + (cols + 1) * gap; H = rows * cell + (rows + 1) * gap
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    mask = Image.new("L", (cell * 4, cell * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, cell * 4 - 1, cell * 4 - 1), radius=round(cell * 4 * 0.1), fill=255)
    mask = mask.resize((cell, cell), Image.LANCZOS)
    grid = []
    for r in range(rows):
        row = []
        for c in range(cols):
            bad = {row[c - 1] if c else -1, grid[r - 1][c] if r else -1}
            k = rnd.randrange(len(hero_cells))
            while k in bad:
                k = rnd.randrange(len(hero_cells))
            row.append(k)
            out.paste(hero_cells[k].resize((cell, cell), Image.LANCZOS), (gap + c * (cell + gap), gap + r * (cell + gap)), mask)
        grid.append(row)
    return out

collage(30, 20, 48, 6).save(f"{OUT}/tile.webp", quality=70, method=6)
print(json.dumps(listing))
