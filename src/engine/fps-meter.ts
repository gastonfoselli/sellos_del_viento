export interface FpsSample {
  readonly average: number;
  readonly frameTime: number;
}

const SAMPLE_WINDOW_MS = 500;

export class FpsMeter {
  private previousFrameTime: number | undefined;
  private elapsed = 0;
  private frames = 0;

  sample(now: number): FpsSample | undefined {
    if (this.previousFrameTime === undefined) {
      this.previousFrameTime = now;
      return undefined;
    }

    const delta = Math.max(0, now - this.previousFrameTime);
    this.previousFrameTime = now;
    this.elapsed += delta;
    this.frames += 1;

    if (this.elapsed < SAMPLE_WINDOW_MS) {
      return undefined;
    }

    const average = (this.frames * 1000) / this.elapsed;
    const frameTime = this.elapsed / this.frames;
    this.elapsed = 0;
    this.frames = 0;

    return { average, frameTime };
  }
}

