"""Write repair settings for the faces of all characters.

tidy   blurred fringe ends, scratches on the forehead and the pale spot on the nose are redrawn; the expression stays
blink  the same face again with both eyes closed

Usage: python face_jobs.py tidy|blink > settings.json, then repair.py settings.json, then (for blink) lids.py
"""
import json
import sys
from pathlib import Path

ART = Path(__file__).resolve().parent.parent
# Where strands or glasses cross the eyes they are redrawn together; elsewhere the eyes are left alone.
OPEN_EYES = {"khwankhao": "all", "nuan": "all", "jane": ("neutral", "surprised")}
SHUT = {("khwankhao", "laugh"), ("jane", "laugh")}  # these laugh with closed eyes already
CLOSED = {"laugh": "Laughing with both eyes closed in happy upward arcs, open smiling mouth.", "smile": "Both eyes gently closed in a content smile."}


def around(points, by):
    cx, cy = (sum(p[i] for p in points) / len(points) for i in (0, 1))
    return [[round(cx + (x - cx) * by), round(cy + (y - cy) * by)] for x, y in points]


def people():
    for who in ("rin", "mina", "khwankhao", "jane", "nuan"):
        faces = json.loads((ART / "characters" / f"{who}-work-faces.json").read_text(encoding="utf8"))
        sprite = json.loads((ART / "characters" / f"{who}-sprites.json").read_text(encoding="utf8"))
        xs, ys = zip(*sprite["face"])
        yield who, faces, sprite, (min(xs) + max(xs)) // 2, (min(ys) + max(ys)) // 2


def tidy():
    out = {}
    for who, faces, sprite, cx, cy in people():
        for face, source in sprite.get("drafts", sprite["faces"]).items():
            what = faces["expressions"].get(face, "Relaxed neutral expression, small closed mouth, eyes open looking at viewer.")
            what = what if isinstance(what, dict) else {"prompt": what}
            free = OPEN_EYES.get(who, ())
            out[f"face-{who}-{face}"] = {
                "image": source, "crop": [cx - 165, cy - 170, 330], "paint": [around(sprite["face"], 1.13)], "soft": True, "feather": 5,
                "keep": [] if free == "all" or face in free else [around(e["cover"], 1.22) for e in sprite["lids"]],
                "pale": sprite["nose"] if who in ("rin", "mina", "jane") else None, "denoise": 0.42, "seed": 17, "takes": 1, "size": 896, "steps": 20,
                "prompt": f'{faces["character"]} {what["prompt"]} Crisp sharp eyes, clean separate bangs, smooth even skin.',
                "avoid": ", ".join(filter(None, [faces["negative"], what.get("avoid"), "white spot on nose, nose highlight, nose blush, bandage, smudge, smeared lines, double lines, scratches"])),
            }
    return out


def blink():
    out = {}
    for who, faces, sprite, cx, cy in people():
        for face, source in sprite["faces"].items():
            if (who, face) in SHUT:
                continue
            out[f"blink-{who}-{face}"] = {
                "image": source, "crop": [cx - 140, cy - 150, 280], "paint": [around(e["cover"], 1.42) for e in sprite["lids"]], "soft": False, "feather": 2,
                "denoise": 0.86, "seed": 23, "takes": 1, "size": 832, "steps": 20,
                "prompt": f'{faces["character"]} {CLOSED.get(face, "Calm face with both eyes gently closed.")} Smooth closed eyelids, one curved line of dark lashes under each lid, no iris visible.',
                "avoid": f'{faces["negative"]}, open eyes, half-open eyes, iris, pupils, one eye open, wink, sunken eyes, eye shadow, smudge',
            }
    return out


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf8")
    json.dump({"tidy": tidy, "blink": blink}[sys.argv[1]](), sys.stdout, ensure_ascii=False, indent=1)
