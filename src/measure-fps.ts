const SAMPLE_SIZE = 60;
const DEFAULT_FPS = 60;

/** Based on wtc-measure-fps */
class MeasureFPS {
  average60 = DEFAULT_FPS;

  private frame: number | null = null;
  private lastTime: number | undefined;
  private ticks = 0;
  private readonly recent = new Float64Array(SAMPLE_SIZE);
  private recentTotal = 0;

  start() {
    if (
      this.frame !== null ||
      typeof globalThis.requestAnimationFrame !== "function" ||
      typeof globalThis.cancelAnimationFrame !== "function"
    )
      return;

    this.lastTime = undefined;
    this.ticks = 0;
    this.recentTotal = 0;
    this.average60 = DEFAULT_FPS;
    this.frame = globalThis.requestAnimationFrame(this.sample);
  }

  stop() {
    if (this.frame === null) return;
    globalThis.cancelAnimationFrame(this.frame);
    this.frame = null;
    // Let the next burst start before there are fresh samples to throttle it.
    this.average60 = DEFAULT_FPS;
  }

  private readonly sample = (now: number) => {
    const elapsed = this.lastTime === undefined ? 0 : now - this.lastTime;
    this.lastTime = now;
    if (elapsed > 0 && Number.isFinite(elapsed)) {
      const fps = 1000 / elapsed;
      const index = this.ticks % SAMPLE_SIZE;
      if (this.ticks >= SAMPLE_SIZE) this.recentTotal -= this.recent[index];
      this.recent[index] = fps;
      this.recentTotal += fps;

      this.average60 = this.recentTotal / Math.min(++this.ticks, SAMPLE_SIZE);
    }
    this.frame = globalThis.requestAnimationFrame(this.sample);
  };
}

export const fpsMeasure = new MeasureFPS();
