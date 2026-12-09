const SAMPLE_SIZE = 60;
const DEFAULT_FPS = 60;

/** Based on wtc-measure-fps (see LICENSE). Shared by emitters. */
class MeasureFPS {
  current = 0;
  low = DEFAULT_FPS;
  averageOverall = DEFAULT_FPS;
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
    ) return;

    this.lastTime = undefined;
    this.ticks = 0;
    this.recentTotal = 0;
    this.current = 0;
    this.low = this.averageOverall = this.average60 = DEFAULT_FPS;
    this.frame = globalThis.requestAnimationFrame(this.sample);
  }

  stop() {
    if (this.frame === null) return;
    globalThis.cancelAnimationFrame(this.frame);
    this.frame = null;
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

      this.current = fps;
      this.low = this.ticks === 0 ? fps : Math.min(this.low, fps);
      this.ticks++;
      this.averageOverall += (fps - this.averageOverall) / this.ticks;
      this.average60 = this.recentTotal / Math.min(this.ticks, SAMPLE_SIZE);
    }
    this.frame = globalThis.requestAnimationFrame(this.sample);
  };
}

export const fpsMeasure = new MeasureFPS();
