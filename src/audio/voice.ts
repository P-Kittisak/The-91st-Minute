/** Plays one recorded line at a time. Files live in public/voice, named by voiceId(). */
export class Voice {
  private readonly loaded = new Map<string, Promise<AudioBuffer | null>>();
  private now: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  /** Rises with every request, so a line that loads late never talks over a newer one. */
  private turn = 0;
  private waiting = false;

  constructor(private readonly ctx: AudioContext, private readonly out: AudioNode, private readonly onChange: (speaking: boolean) => void) {}

  get speaking(): boolean { return this.waiting || !!this.now; }

  preload(id: string): Promise<AudioBuffer | null> {
    let file = this.loaded.get(id);
    if (!file) {
      file = fetch(`${import.meta.env.BASE_URL}voice/${id}.mp3`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((data) => this.ctx.decodeAudioData(data))
        .catch(() => { this.loaded.delete(id); return null; });
      this.loaded.set(id, file);
      // Decoded sound is large; keep only the most recent lines.
      if (this.loaded.size > 14) this.loaded.delete(this.loaded.keys().next().value!);
    }
    return file;
  }

  async speak(id: string): Promise<void> {
    this.hush();
    const turn = this.turn;
    this.waiting = true;
    const buffer = await this.preload(id);
    if (turn !== this.turn) return;
    this.waiting = false;
    if (!buffer) return;
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    source.buffer = buffer;
    source.connect(gain).connect(this.out);
    source.onended = () => { if (this.now?.source === source) { this.now = null; this.onChange(false); } };
    this.now = { source, gain };
    this.onChange(true);
    source.start();
  }

  hush(): void {
    this.turn++;
    this.waiting = false;
    if (!this.now) return;
    const { source, gain } = this.now;
    this.now = null;
    gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.025);
    source.stop(this.ctx.currentTime + 0.15);
    this.onChange(false);
  }
}
