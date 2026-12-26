// Generates character art through a running ComfyUI server.
// Usage: node generate.mjs <character> [count] [firstSeed]
// Server address: COMFY_URL (default http://127.0.0.1:8000, the ComfyUI Desktop port)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const server = process.env.COMFY_URL ?? 'http://127.0.0.1:8000';
const [name = 'rin', count = '1', firstSeed = '240001'] = process.argv.slice(2);

// Optional: init (image path relative to this folder) redraws that image; denoise sets how much may change.
const { positive, negative, width, height, init, denoise = 0.4 } = JSON.parse(
  await readFile(join(here, 'characters', `${name}.json`), 'utf8'),
);

let initName;
if (init) {
  const form = new FormData();
  form.append('image', new Blob([await readFile(join(here, init))]), basename(init));
  form.append('overwrite', 'true');
  const res = await fetch(`${server}/api/upload/image`, { method: 'POST', body: form });
  if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
  initName = (await res.json()).name;
}

const workflow = (seed) => ({
  model: { class_type: 'UNETLoader', inputs: { unet_name: 'anima-aesthetic-v1.1.safetensors', weight_dtype: 'default' } },
  clip: { class_type: 'CLIPLoader', inputs: { clip_name: 'qwen_3_06b_base.safetensors', type: 'stable_diffusion', device: 'default' } },
  vae: { class_type: 'VAELoader', inputs: { vae_name: 'qwen_image_vae.safetensors' } },
  pos: { class_type: 'CLIPTextEncode', inputs: { text: positive, clip: ['clip', 0] } },
  neg: { class_type: 'CLIPTextEncode', inputs: { text: negative, clip: ['clip', 0] } },
  ...(initName
    ? {
        source: { class_type: 'LoadImage', inputs: { image: initName } },
        latent: { class_type: 'VAEEncode', inputs: { pixels: ['source', 0], vae: ['vae', 0] } },
      }
    : { latent: { class_type: 'EmptyLatentImage', inputs: { width, height, batch_size: 1 } } }),
  sample: {
    class_type: 'KSampler',
    inputs: {
      seed, steps: 30, cfg: 4, sampler_name: 'er_sde', scheduler: 'simple', denoise: initName ? denoise : 1,
      model: ['model', 0], positive: ['pos', 0], negative: ['neg', 0], latent_image: ['latent', 0],
    },
  },
  decode: { class_type: 'VAEDecode', inputs: { samples: ['sample', 0], vae: ['vae', 0] } },
  save: { class_type: 'SaveImage', inputs: { images: ['decode', 0], filename_prefix: `date-receipt/${name}` } },
});

async function generate(seed) {
  const started = Date.now();
  const res = await fetch(`${server}/api/prompt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: workflow(seed) }),
  });
  const queued = await res.json();
  if (!res.ok) throw new Error(`ComfyUI rejected the workflow: ${JSON.stringify(queued)}`);

  for (;;) {
    const history = await (await fetch(`${server}/api/history/${queued.prompt_id}`)).json();
    const job = history[queued.prompt_id];
    if (job?.status?.status_str === 'error') {
      throw new Error(`Generation failed: ${JSON.stringify(job.status.messages.at(-1))}`);
    }
    if (job?.outputs?.save) {
      const image = job.outputs.save.images[0];
      const data = await fetch(`${server}/api/view?${new URLSearchParams(image)}`);
      const file = join(here, 'output', name, `${name}-${seed}.png`);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, Buffer.from(await data.arrayBuffer()));
      console.log(`${file}  (${((Date.now() - started) / 1000).toFixed(1)} s)`);
      return;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
}

for (let i = 0; i < Number(count); i++) await generate(Number(firstSeed) + i);
