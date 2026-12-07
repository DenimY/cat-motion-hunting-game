/**
 * One Euro Filter — reduces jitter while preserving fast motion.
 * Based on Casiez et al.; Apache/MIT-friendly reimplementation for game input.
 */
export class OneEuroFilter {
  private xPrev: number | null = null;
  private dxPrev = 0;
  private tPrev: number | null = null;

  constructor(
    private minCutoff = 1.0,
    private beta = 0.007,
    private dCutoff = 1.0,
  ) {}

  reset(): void {
    this.xPrev = null;
    this.dxPrev = 0;
    this.tPrev = null;
  }

  filter(x: number, timestampMs: number): number {
    if (this.tPrev === null || this.xPrev === null) {
      this.tPrev = timestampMs;
      this.xPrev = x;
      this.dxPrev = 0;
      return x;
    }

    const dt = Math.max((timestampMs - this.tPrev) / 1000, 1e-3);
    this.tPrev = timestampMs;

    const dx = (x - this.xPrev) / dt;
    const edx = this.smooth(dx, this.dxPrev, this.alpha(dt, this.dCutoff));
    this.dxPrev = edx;

    const cutoff = this.minCutoff + this.beta * Math.abs(edx);
    const filtered = this.smooth(x, this.xPrev, this.alpha(dt, cutoff));
    this.xPrev = filtered;
    return filtered;
  }

  private alpha(dt: number, cutoff: number): number {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }

  private smooth(value: number, prev: number, a: number): number {
    return a * value + (1 - a) * prev;
  }
}

export class Vec3OneEuro {
  private readonly fx = new OneEuroFilter();
  private readonly fy = new OneEuroFilter();
  private readonly fz = new OneEuroFilter();

  reset(): void {
    this.fx.reset();
    this.fy.reset();
    this.fz.reset();
  }

  filter(x: number, y: number, z: number, t: number): { x: number; y: number; z: number } {
    return {
      x: this.fx.filter(x, t),
      y: this.fy.filter(y, t),
      z: this.fz.filter(z, t),
    };
  }
}
