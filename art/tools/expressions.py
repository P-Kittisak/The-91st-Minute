"""Make expression variants of a character by editing only the face.

The head is cropped, enlarged, edited with Qwen-Image-Edit through ComfyUI, then
pasted back inside a soft face mask, so body, clothes and hair outline never move.

Usage: python expressions.py <config.json> [expression ...]
Server: COMFY_URL (default http://127.0.0.1:8188)
"""
import io
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SERVER = os.environ.get("COMFY_URL", "http://127.0.0.1:8188")
# 768 keeps the model, the image and its reference inside 16 GB of graphics memory.
EDIT_SIZE = 768
KEEP = (
    " Keep the same person, hairstyle, hair color, hair clips, eye color, beauty mark, head angle,"
    " framing, clothes, line art, cel shading and background exactly unchanged."
)


def call(path, data=None, headers=None):
    req = urllib.request.Request(SERVER + path, data=data, headers=headers or {})
    with urllib.request.urlopen(req, timeout=60) as res:
        return res.read()


def upload(image, name):
    buf = io.BytesIO()
    image.save(buf, "PNG")
    mark = uuid.uuid4().hex
    body = (
        f'--{mark}\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n'
        f'--{mark}\r\nContent-Disposition: form-data; name="image"; filename="{name}"\r\n'
        f"Content-Type: image/png\r\n\r\n"
    ).encode() + buf.getvalue() + f"\r\n--{mark}--\r\n".encode()
    reply = call("/api/upload/image", body, {"Content-Type": f"multipart/form-data; boundary={mark}"})
    return json.loads(reply)["name"]


def workflow(image_name, prompt, seed):
    def node(kind, **inputs):
        return {"class_type": kind, "inputs": inputs}

    return {
        "unet": node("UnetLoaderGGUF", unet_name="qwen-image-edit-2511-Q4_K_M.gguf"),
        "lora": node("LoraLoaderModelOnly", model=["unet", 0], strength_model=1.0,
                     lora_name="Qwen-Image-Edit-2511-Lightning-4steps-V1.0-bf16.safetensors"),
        "shift": node("ModelSamplingAuraFlow", model=["lora", 0], shift=3.1),
        "clip": node("CLIPLoader", clip_name="qwen_2.5_vl_7b_fp8_scaled.safetensors", type="qwen_image", device="default"),
        "vae": node("VAELoader", vae_name="qwen_image_vae.safetensors"),
        "image": node("LoadImage", image=image_name),
        "postext": node("TextEncodeQwenImageEditPlus", clip=["clip", 0], prompt=prompt, image1=["image", 0]),
        "pos": node("ReferenceLatent", conditioning=["postext", 0], latent=["latent", 0]),
        "neg": node("ConditioningZeroOut", conditioning=["pos", 0]),
        "posref": node("FluxKontextMultiReferenceLatentMethod", conditioning=["pos", 0], reference_latents_method="index_timestep_zero"),
        "negref": node("FluxKontextMultiReferenceLatentMethod", conditioning=["neg", 0], reference_latents_method="index_timestep_zero"),
        "latent": node("VAEEncode", pixels=["image", 0], vae=["vae", 0]),
        "sample": node("KSampler", model=["shift", 0], positive=["posref", 0], negative=["negref", 0], latent_image=["latent", 0],
                       seed=seed, steps=4, cfg=1.0, sampler_name="euler", scheduler="simple", denoise=1.0),
        "decode": node("VAEDecode", samples=["sample", 0], vae=["vae", 0]),
        "save": node("SaveImage", images=["decode", 0], filename_prefix="date-receipt/face"),
    }


def redraw(image_name, prompt, negative, seed, denoise):
    """The fast way: Anima repaints the enlarged face; denoise sets how far it may drift."""
    def node(kind, **inputs):
        return {"class_type": kind, "inputs": inputs}

    return {
        "unet": node("UNETLoader", unet_name="anima-aesthetic-v1.1.safetensors", weight_dtype="default"),
        "clip": node("CLIPLoader", clip_name="qwen_3_06b_base.safetensors", type="stable_diffusion", device="default"),
        "vae": node("VAELoader", vae_name="qwen_image_vae.safetensors"),
        "image": node("LoadImage", image=image_name),
        "pos": node("CLIPTextEncode", clip=["clip", 0], text=prompt),
        "neg": node("CLIPTextEncode", clip=["clip", 0], text=negative),
        "latent": node("VAEEncode", pixels=["image", 0], vae=["vae", 0]),
        "sample": node("KSampler", model=["unet", 0], positive=["pos", 0], negative=["neg", 0], latent_image=["latent", 0],
                       seed=seed, steps=30, cfg=4.5, sampler_name="er_sde", scheduler="simple", denoise=denoise),
        "decode": node("VAEDecode", samples=["sample", 0], vae=["vae", 0]),
        "save": node("SaveImage", images=["decode", 0], filename_prefix="date-receipt/face"),
    }


def run(graph):
    body = json.dumps({"prompt": graph}).encode()
    try:
        job = json.loads(call("/api/prompt", body, {"Content-Type": "application/json"}))["prompt_id"]
    except urllib.error.HTTPError as err:
        raise SystemExit(f"ComfyUI rejected the workflow: {err.read().decode()[:1500]}")
    while True:
        entry = json.loads(call(f"/api/history/{job}")).get(job)
        if entry and entry["status"]["status_str"] == "error":
            raise SystemExit(f"Generation failed: {json.dumps(entry['status']['messages'][-1])[:1500]}")
        if entry and "save" in entry["outputs"]:
            info = entry["outputs"]["save"]["images"][0]
            return Image.open(io.BytesIO(call("/api/view?" + urllib.parse.urlencode(info)))).convert("RGB")
        time.sleep(0.5)


def main():
    config_path = Path(sys.argv[1]).resolve()
    cfg = json.loads(config_path.read_text(encoding="utf8"))
    art = config_path.parent.parent
    master = Image.open(art / cfg["master"]).convert("RGB")
    out = art / cfg["output"]
    out.mkdir(parents=True, exist_ok=True)

    x, y, size = cfg["crop"]
    crop = master.crop((x, y, x + size, y + size))
    fast = cfg.get("engine") == "anima"
    big = 1024 if fast else EDIT_SIZE
    name = upload(crop.resize((big, big), Image.LANCZOS), f"{config_path.stem}-head.png")

    mask = Image.new("L", crop.size, 0)
    ImageDraw.Draw(mask).polygon([(px - x, py - y) for px, py in cfg["face"]], fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(cfg.get("feather", 4)))
    outside = np.asarray(mask) == 0

    # Several takes per expression are saved as <name>-1, <name>-2 ... to choose from.
    takes = cfg.get("takes", 1)
    jobs = [(k, t) for k in (sys.argv[2:] or cfg["expressions"]) for t in range(takes)]
    for key, take in jobs:
        started = time.time()
        label = f"{key}-{take + 1}" if takes > 1 else key
        what = cfg["expressions"][key]
        if fast:
            what = what if isinstance(what, dict) else {"prompt": what}
            graph = redraw(name, f'{cfg["character"]} {what["prompt"]}', cfg["negative"] + ", " + what.get("avoid", ""),
                           what.get("seed", cfg.get("seed", 1)) + take * 100, what.get("denoise", cfg.get("denoise", 0.55)))
        else:
            graph = workflow(name, what + KEEP, cfg.get("seed", 1))
        edited = run(graph)
        edited = edited.resize(crop.size, Image.LANCZOS)
        edited.save(out / f"{label}-raw.png")
        drift = np.abs(np.asarray(edited, np.float32) - np.asarray(crop, np.float32)).mean(-1)[outside].mean()
        result = master.copy()
        result.paste(Image.composite(edited, crop, mask), (x, y))
        result.save(out / f"{label}.png")
        print(f"{label}: {time.time() - started:.1f} s, drift outside the face {drift:.2f}/255", flush=True)


if __name__ == "__main__":
    main()
