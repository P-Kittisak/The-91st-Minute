"""Small corrections drawn by hand: clock faces with the right numerals, stray moles, scribbles, a missing trophy handle.

Usage: python touchups.py [name ...]     Reads the generated originals, writes art/output/repairs/<name>.png
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as nd

import necks
from pen import S, fill, original, stroke, traced
from repair import load, patch

ART = Path(__file__).resolve().parent.parent
OUT = ART / "output" / "repairs"
INK = (27, 21, 27)


def ellipse(size, cx, cy, rx, ry):
    y, x = np.mgrid[:size[1], :size[0]]
    return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1


def pale_face(im, cx, cy, rx, ry, light):
    """The pale disc itself: bright pixels inside the ellipse, with the numerals filled in."""
    zone = ellipse(im.size, cx, cy, rx * 1.03, ry * 1.03)
    bright = zone & (np.asarray(im).min(-1) > light)
    solid = nd.binary_fill_holes(nd.binary_closing(np.pad(bright, 20), iterations=8)[20:-20, 20:-20])
    parts, _ = nd.label(solid & ellipse(im.size, cx, cy, rx, ry))
    face = parts == np.bincount(parts[parts > 0]).argmax()
    # Ends of old numerals between the disc and its rim: dark specks that stay inside the ellipse.
    specks, k = nd.label(np.asarray(im).min(-1) < 165)
    reach = nd.maximum(~ellipse(im.size, cx, cy, rx, ry), specks, np.arange(1, k + 1))
    inner = np.concatenate([[False], np.asarray(reach) == 0])[specks]
    return nd.binary_erosion(face, border_value=1) | nd.binary_dilation(inner, iterations=2) & ellipse(im.size, cx, cy, rx, ry)


def wipe(im, area, dark):
    """Fill everything darker than `dark` inside the area from the clean surface around it."""
    a = np.asarray(im).astype(np.float32)
    ink = area & nd.binary_dilation(a.min(-1) < dark, iterations=2)
    idx = nd.distance_transform_edt(ink | ~area, return_distances=False, return_indices=True)
    filled = a[tuple(idx)]
    smooth = np.stack([nd.gaussian_filter(filled[..., c], 3) for c in range(3)], -1)
    a[ink] = smooth[ink]
    return Image.fromarray(a.clip(0, 255).astype("uint8"))


def dial(im, cx, cy, rx, ry, hub, hands, font="BOD_B.TTF", dark=165, scale=1.0, light=180, rim=None):
    """Clean a clock face and letter it again: hours 1 to 12 in order, hands where they were."""
    face_area = np.asarray(traced(im.size, rim)) > 170 if rim else pale_face(im, cx, cy, rx, ry, light)
    im = wipe(im, face_area, dark)
    n = 900
    face = Image.new("L", (n, n), 0)
    d = ImageDraw.Draw(face)
    try:
        f = ImageFont.truetype(font, round(150 * scale))
    except OSError:
        f = ImageFont.truetype("timesbd.ttf", round(150 * scale))
    for h in range(1, 13):
        t = np.radians(h * 30)
        d.text((n / 2 + 330 * np.sin(t), n / 2 - 330 * np.cos(t)), str(h), font=f, fill=255, anchor="mm")
    w, h = round(rx * 2 * S), round(ry * 2 * S)
    big = Image.new("L", (im.width * S, im.height * S), 0)
    big.paste(face.resize((w, h), Image.LANCZOS), (round((cx - rx) * S), round((cy - ry) * S)))
    d = ImageDraw.Draw(big)
    hx, hy = hub
    for (tx, ty), wide, spade in hands:
        v = np.array([tx - hx, ty - hy], float)
        length = np.hypot(*v)
        u = v / length
        p = np.array([-u[1], u[0]])
        c = np.array([hx, hy], float)
        shape = [c - p * wide * .8, c + u * length * .72 - p * wide * .5, c + u * length, c + u * length * .72 + p * wide * .5, c + p * wide * .8]
        d.polygon([tuple(q * S) for q in shape], fill=255)
        if spade:
            k = c + u * length * .7
            d.polygon([tuple(q * S) for q in (k - u * wide * 1.6, k - p * wide * 1.5, k + u * wide * 2.4, k + p * wide * 1.5)], fill=255)
    r = max(w_ for _, w_, _ in hands) * 1.35
    d.ellipse([(hx - r) * S, (hy - r) * S, (hx + r) * S, (hy + r) * S], fill=255)
    mark = big.resize(im.size, Image.LANCZOS)
    # Nothing may spill over the rim.
    inside = Image.fromarray((face_area * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(.6))
    mark = Image.fromarray(np.minimum(np.asarray(mark), np.asarray(inside)))
    return Image.composite(Image.new("RGB", im.size, INK), im, mark)


def cover(im, area, like):
    """Cover a small mark with the nearest pixels of a given colour. `area` is a box or a polygon."""
    a = np.asarray(im).astype(np.float32).copy()
    if isinstance(area[0], int):
        x0, y0, x1, y1 = area
        area = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    area = np.asarray(traced(im.size, area)) > 100
    skin = like
    good = ~area & (np.abs(a - np.array(skin)).max(-1) < 40)
    idx = nd.distance_transform_edt(~good, return_distances=False, return_indices=True)
    fill = np.stack([nd.gaussian_filter(a[tuple(idx)][..., c], 2.5) for c in range(3)], -1)
    soft = nd.gaussian_filter(area.astype(np.float32), 1)[..., None]
    a = a * (1 - soft) + fill * soft
    return Image.fromarray(a.clip(0, 255).astype("uint8"))


# The front clock is seen at an angle, so its rim is traced.
FRONT_RIM = [(368.8, 316), (360, 331), (355, 353), (352.8, 380), (352.4, 402), (352.8, 424), (353.3, 451), (356, 478), (361, 493), (368.6, 506), (379.4, 512.6),
             (388, 505), (395, 489), (400, 464), (402.7, 438), (403.2, 411), (402.3, 389), (399, 364.5), (393.4, 342.5), (387, 327), (379, 318.4), (372, 315.6)]


def shop_clocks(im):
    im = dial(im, 3, 80, 50, 152, (5, 82), [((9, -40), 3, False), ((31, 104), 3.4, True)])
    im = dial(im, 315, 75, 20, 91, (311, 82), [((306, -8), 1.6, False), ((325, 92), 1.5, True)])
    im = dial(im, 120, 21, 41, 105, (121, 21), [((112, -20), 2.2, False), ((152, 28), 2.4, True)])
    im = dial(im, 208.5, 168.5, 31.5, 96.5, (209, 173), [((194, 103), 2, False), ((229, 181), 2.1, True)])
    im = dial(im, 379, 413.5, 25, 97, (379, 415), [((377, 350), 1.8, False), ((392, 402), 1.9, True)], rim=FRONT_RIM)
    im = dial(im, 116, 533.5, 33.5, 104, (117, 543), [((135, 480), 1.8, False), ((142, 531), 2.2, True)])
    return dial(im, 208, 569.5, 28, 86, (208, 573), [((211, 512), 1.8, False), ((222, 561), 2, True)])


def mirror_handle(im):
    """The trophy was drawn with one handle; the other side gets the same one."""
    outer = [(158, 596), (168, 597), (199, 605), (207, 607), (207, 647), (201, 647), (198, 626), (197, 614), (173, 608), (175, 622), (182, 638),
             (192, 650), (206, 661), (216, 668), (221, 676), (226, 694), (221, 697), (216, 692), (213, 681), (195, 667), (180, 651), (167, 632), (159, 612)]
    flip = im.transpose(Image.FLIP_LEFT_RIGHT)
    moved = Image.new("RGB", im.size)
    moved.paste(flip, (500 - im.width, 0))
    return Image.composite(moved, im, traced(im.size, [(500 - x, y) for x, y in outer]))


def pocket_watch(im):
    im = stroke(im, [(201.4, 628), (199.6, 632.6), (198, 637.4)], 1.9, (38, 44, 58))  # the sleeve's outline had a break
    return dial(im, 444, 1019.5, 43, 44.5, (444, 1020), [((427, 1003), 2.1, True), ((468, 996), 1.6, False)], scale=.95)


def shop(im):
    im = shop_clocks(im)
    white = (247, 247, 238)
    for box in ((180, 113, 186, 125), (178, 566, 183, 578)):
        im = cover(im, box, white)
    # Her far eye was open and yellow while the near one is closed.
    lid = traced(im.size, [(651.8, 278), (654, 275.6), (657.2, 278.6), (658.4, 285), (655, 285.4), (652, 283)])
    return Image.composite(Image.new("RGB", im.size, (252, 220, 201)), im, lid)


def doorway(im):
    """She has one mole, under her left eye."""
    return cover(cover(im, (619, 245, 628, 253), (254, 238, 225)), (715, 235, 721, 241), (254, 238, 225))


def pond(im):
    """Sanae wears no earrings, and her skirt lies in one round sweep instead of a box corner."""
    cloth, line = (199, 194, 163), (106, 58, 48)
    sweep = [(884, 504), (900, 508), (916, 514.6), (934, 526), (954, 541), (974, 558), (993.6, 576.6), (1009, 602), (1022, 634), (1030, 662), (1032.4, 676)]
    im = fill(im, sweep + [(1022, 670), (990, 610), (950, 580), (920, 540), (900, 514)], cloth, .4)
    im = stroke(im, sweep, 2.1, line)
    im = cover(im, [(578, 200), (583, 199), (587, 205), (588, 211), (583, 214), (578, 210)], (126, 107, 87))
    return cover(im, [(712, 202), (719, 202), (721, 210), (722, 217), (717, 226), (713, 224), (712, 210)], (126, 106, 84))


# Her right sleeve in that picture, whose outline had holes.
SLEEVE = [(674.2, 236), (672.8, 248), (672.2, 260), (673.2, 270), (675, 285), (677, 304), (678, 322), (680.4, 333), (682.6, 344), (680, 350), (678.4, 358), (676.4, 367),
          (676, 376), (677, 386), (678.4, 392), (675.6, 397), (673.4, 402)]


def pool(im):
    """The redrawn water reaches her outline, and the jacket loses a logo in no known script."""
    im = cover(im, (759, 262, 797, 277), (251, 108, 84))
    a = np.asarray(im).astype(np.float32).copy()
    for y in range(236, 404):
        dark = a[y].max(-1) < 125
        right = np.nonzero(dark[800:874])[0]
        if len(right):
            a[y, 800 + right[-1] + 2:882] = a[y, 882]
        a[y, 648:int(np.interp(y, [p[1] for p in SLEEVE], [p[0] for p in SLEEVE]))] = a[y, 647]
    return stroke(Image.fromarray(a.clip(0, 255).astype("uint8")), SLEEVE, 1.7, (84, 18, 24))


def sky_edge(im):
    a = np.asarray(im).astype(np.float32).copy()
    a[66:102, :20] = a[66:102, 24:60].mean(1, keepdims=True)
    return Image.fromarray(a.clip(0, 255).astype("uint8"))


def road(im):
    """A scribble like a logo on the street below the balcony."""
    soft = im.filter(ImageFilter.MedianFilter(21)).filter(ImageFilter.GaussianBlur(3))
    m = Image.fromarray((ellipse(im.size, 647, 468, 50, 27) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(5))
    m.paste(0, (0, 495, im.width, im.height))
    return Image.composite(soft, im, m)


def mina_work(im):
    """The stripe down her trousers had a kink in it."""
    teal = im.getpixel((580, 1040))
    im = fill(im, [(584, 992), (603, 992), (608, 1012), (614, 1040), (620, 1070), (625, 1098), (629, 1118), (622, 1112), (606, 1088), (584, 1070)], teal, .6)
    side = [(601.5, 979), (606, 1001), (613.4, 1036), (619, 1068), (624.4, 1098), (628, 1118), (632.6, 1146)]
    arm = [(606.6, 984), (609.6, 1001), (618.4, 1037), (623.4, 1069), (629, 1099), (628.8, 1117), (633, 1140)]
    im = fill(im, [(x - 1, y) for x, y in side] + arm[::-1], (12, 78, 88))
    im = stroke(im, side, 6.4, (13, 62, 72))
    return stroke(im, side, 3.6, (205, 226, 231))


def mina_cuff(im):
    """The rolled sleeve was cut off by the frame. It was redrawn on a wider picture and fits inside the old frame."""
    im = im.crop((80, 0, 976, 1344))
    im = fill(im, [(33.4, 806), (31.2, 814), (29, 823), (28.2, 832), (36, 834), (38, 812)], (236, 238, 234), .5)
    return stroke(im, [(33.6, 803), (31.2, 813), (28.8, 823), (27.8, 833)], 2, (16, 13, 16))


HAND_AREA = [(196, 872), (232, 918), (262, 926), (300, 900), (345, 895), (378, 935), (378, 1026), (290, 1026), (255, 1010), (215, 1002), (174, 960), (150, 930)]


def cut_out(im, area, skin, line=1.9):
    """The skin inside an area as a smooth shape, and an even pen line around it."""
    a = np.asarray(im).astype(np.float32)
    zone = np.asarray(traced(im.size, area)) > 128
    parts, k = nd.label(skin(a[..., 0], a[..., 1], a[..., 2]) & zone)
    body = parts == 1 + int(np.argmax(nd.sum(parts > 0, parts, np.arange(1, k + 1))))
    body = nd.binary_closing(body, iterations=2) | body
    big = Image.fromarray((nd.gaussian_filter(body.astype(np.float32), .9) * 255).astype("uint8")).resize((im.width * S, im.height * S), Image.BICUBIC)
    inner = np.asarray(big) > 118
    outer = nd.distance_transform_edt(~inner) < line * S
    small = lambda m: np.asarray(Image.fromarray((m * 255).astype("uint8")).resize(im.size, Image.BOX)).astype(np.float32) / 255
    return small(inner), small(outer)


def hand_on_hip(im, other):
    """Her arm ended in a stump behind the skirt. The hand of the other outfit stands at the same angle, so it is moved over."""
    dx, dy = 50, -46
    grey = im.getpixel((5, 5))
    skirt = [(297.6, 893), (293, 900), (288, 912), (280, 935), (270, 965), (258, 1001), (247, 1041)]
    im = fill(im, [(236, 903), (243, 911), (262, 868), (276, 878), (297, 893)] + skirt + [(215, 1041), (205, 960), (232, 930)], grey)
    im = stroke(im, skirt + [(244.4, 1052)], 2.4, (18, 30, 34))
    inner, outer = (np.roll(m, (dy, dx), (0, 1)) for m in cut_out(other, HAND_AREA, lambda r, g, b: (r - b > 34) & (r > 165) & (r - g > 14)))
    a = np.asarray(im).astype(np.float32).copy()
    # its shadow on the skirt
    teal = nd.gaussian_filter((a[..., 1] - a[..., 0] > 70).astype(np.float32), .5)
    k = (np.roll(outer, (7, 2), (0, 1)) * teal)[..., None]
    a = a * (1 - k) + np.array([25, 112, 120], np.float32) * k
    s = np.asarray(other).astype(np.float32)
    lit = np.clip((s[..., 0] - s[..., 2] - 20) / 20, 0, 1)[..., None]
    s = np.roll(s * (1 + lit * np.array([.044, .107, .146], np.float32)), (dy, dx), (0, 1))
    # fade in along the forearm, sharp everywhere else
    yy, xx = np.mgrid[:im.height, :im.width]
    along = np.clip(((xx - 240) * .7 + (yy - 880) * .71) / 9, 0, 1)
    hand = np.array([24, 17, 20], np.float32) * (1 - inner[..., None]) + s * inner[..., None]
    k = (outer * along)[..., None]
    a = a * (1 - k) + hand * k
    im = Image.fromarray(a.clip(0, 255).astype("uint8"))
    # both edges of the forearm run through in one line
    top = [(252, 846), (260, 857.4), (270, 869.6), (281, 881), (291, 889)]
    low = [(207, 878.4), (216, 886.4), (226, 895.8), (235, 904.8), (244, 914.4), (252.5, 924.4)]
    im = fill(im, [(x + .4, y - .6) for x, y in top] + [(293, 880), (276, 866), (258, 842)], grey)
    im = fill(im, [(x - .4, y + .6) for x, y in low] + [(244, 928), (222, 908), (206, 888)], grey)
    im = fill(im, [(x + .6, y - .4) for x, y in low[2:]] + [(256, 922), (244, 908), (232, 896)], (235, 187, 165), .6)
    return stroke(stroke(im, top, 1.9, (24, 17, 20)), low, 1.9, (24, 17, 20))


def even_cloth(im, area, cloth, above):
    """Flatten a glow on plain cloth: pixels of the cloth's own hue that are brighter than `above` take its colour."""
    a = np.asarray(im).astype(np.float32).copy()
    c = np.array(cloth, np.float32)
    share = a / np.maximum(a.sum(-1, keepdims=True), 1)
    same = (np.abs(share - c / c.sum()).max(-1) < .035) & (a[..., 0] > above)
    m = nd.gaussian_filter((same & (np.asarray(traced(im.size, area)) > 128)).astype(np.float32), .7)[..., None]
    return Image.fromarray((a * (1 - m) + c * m).clip(0, 255).astype("uint8"))


def dot(im, cx, cy, rx, ry, colour):
    t = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    return fill(im, [(cx + rx * np.cos(k), cy + ry * np.sin(k)) for k in t], colour)


def jane_surprised(im):
    """Her pupils had turned white."""
    for x, y in ((405, 248.6), (497.9, 235)):
        im = dot(im, x, y, 4, 5, (36, 18, 20))
        im = dot(im, x - 4.6, y - 5, 2, 2.3, (252, 250, 250))
        im = dot(im, x + 4, y + 6, 1.1, 1.2, (226, 226, 232))
    return im


def sanae_rim(face):
    """Tidying her face let the outer rim of her glasses fade where it crosses the hair; the first picture still has it."""
    drafts = json.loads((ART / "characters" / "khwankhao-sprites.json").read_text(encoding="utf8"))["drafts"]
    tidy, draft = Image.open(OUT / f"face-khwankhao-{face}-1.png").convert("RGB"), Image.open(ART / drafts[face]).convert("RGB")
    m = traced(tidy.size, [(541, 240), (562, 240), (562, 312), (540, 312), (540, 290), (541.5, 262)]).filter(ImageFilter.GaussianBlur(1.2))
    return Image.composite(draft, tidy, m)


def nuan_hood(im):
    """The back of the hood faded out beside her neck and a scrap of the old shirt collar showed through."""
    grey, cloth, deep = im.getpixel((5, 5)), (138, 143, 157), (120, 127, 142)
    im = fill(im, [(507, 371), (520, 371), (538, 373), (538, 380), (530, 377.4), (522, 376.8), (514, 377.8), (508, 376)], grey)
    im = fill(im, [(512, 379), (522, 378), (530, 378.6), (537, 382), (540, 388), (506, 388)], cloth)
    im = fill(im, [(484.5, 364), (489, 367), (496, 372), (503, 377), (507, 380.5), (502, 385.4), (484.5, 385)], deep, .5)
    im = stroke(im, [(497, 369), (503, 373.6), (508, 377.4), (514, 378.6), (522, 377.6), (529, 378.2), (536, 381.4)], 2, (30, 28, 36))
    im = stroke(im, [(511.6, 379), (505.4, 387), (499.6, 396.6)], 1.8, (30, 28, 36))
    im = fill(im, [(398.5, 372), (401, 368), (405, 366), (406, 372), (405.4, 379.6), (401, 377.4)], cloth, .4)
    return stroke(im, [(398, 374.4), (401.4, 377.4), (405.6, 379.6)], 1.5, (30, 28, 36))


FACES = ("neutral", "smile", "shy", "sad", "surprised", "annoyed", "laugh", "serious")
JOBS = {
    **{f"khwankhao-face-{f}": (lambda f=f: sanae_rim(f)) for f in FACES},
    "cg-rin-blue": lambda: shop(original("cg-rin-blue/cg-rin-blue-930.png")),
    "cg-rin-black": lambda: doorway(original("cg-rin-black/cg-rin-black-932.png")),
    "cg-mina-pink": lambda: mirror_handle(original("cg-mina-pink/cg-mina-pink-912.png")),
    "cg-mina-blue": lambda: pool(patch(original("cg-mina-blue/cg-mina-blue-911.png"), "cg-mina-blue-water", 1)),
    "cg-khwankhao-blue": lambda: pond(original("cg-khwankhao-blue/cg-khwankhao-blue-970.png")),
    "cg-nuan-blue": lambda: cover(original("cg-nuan-blue/cg-nuan-blue-971.png"), (605, 201, 616, 212), (252, 220, 206)),
    "bg-beach": lambda: sky_edge(original("bg-beach/bg-beach-500.png")),
    "bg-rooftop": lambda: road(original("bg-rooftop/bg-rooftop-500.png")),
    "mina-work-lines": lambda: mina_work(original("mina-v2/mina-v2-260101.png")),
    "mina-date-lines": lambda: necks.mina_date(original("mina-outfits/date-2.png")),
    "mina-date-done": lambda: mina_cuff(patch(load({"path": "output/repairs/mina-date-lines.png", "side": 80}), "mina-date-arm", 1)),
    "mina-festival-lines": lambda: hand_on_hip(necks.mina_festival(patch(patch(original("mina-outfits/festival-2.png"), "mina-festival-collar", 2), "mina-festival-shoulder", 1)), original("mina-outfits/date-2.png")),
    "khwankhao-work-neck": lambda: necks.sanae_work(original("khwankhao/khwankhao-270001.png")),
    "khwankhao-date-neck": lambda: necks.sanae_date(patch(original("khwankhao-outfits/date-3.png"), "khwankhao-date-braid", 1)),
    "khwankhao-festival-neck": lambda: necks.sanae_festival(original("khwankhao-outfits/festival-1.png")),
    "khwankhao-festival-done": lambda: necks.sanae_braid(patch(JOBS["khwankhao-festival-neck"](), "khwankhao-festival-braid", 1)),
    "jane-surprised-eyes": lambda: jane_surprised(Image.open(OUT / "face-jane-surprised-1.png").convert("RGB")),
    "jane-festival-done": lambda: necks.jane_festival(even_cloth(patch(patch(original("jane-outfits/festival-3.png"), "jane-festival-right", 1), "jane-festival-curls", 1),
                                                                 [(226, 480), (420, 440), (450, 470), (450, 690), (226, 690)], (105, 43, 61), 100)),
    "nuan-date-hood": lambda: necks.nuan_date(nuan_hood(original("nuan-outfits/date-1.png"))),
    "nuan-festival-neck": lambda: necks.nuan_festival(original("nuan-outfits/festival-1.png")),
    "jane-date-neck": lambda: necks.jane_date(patch(original("jane-outfits/date-1.png"), "jane-date-curls", 1)),
    "rin-work-neck": lambda: necks.rin_work(original("rin-work/neutral.png")),
    "rin-date-watch": lambda: pocket_watch(necks.rin_date(original("rin-outfits/date-3.png"))),
    "rin-festival-neck": lambda: necks.rin_festival(patch(patch(original("rin-outfits/festival-1.png"), "rin-festival-collar", 3), "rin-festival-shoulder", 1)),
}

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:] or JOBS:
        JOBS[name]().save(OUT / f"{name}.png")
        print(name)
