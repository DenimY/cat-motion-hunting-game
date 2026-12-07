export const MIN_LOADING_MS = 1000;

export interface LoadingScreenOptions {
  /** Minimum time the splash stays visible (default 1000ms). */
  minMs?: number;
  title?: string;
  subtitle?: string;
}

/**
 * Start screen: black cat holding a lure, looking at the player,
 * English title centered, small loading bar at the bottom.
 */
export class LoadingScreen {
  private readonly root: HTMLElement;
  private readonly fill: HTMLElement;
  private readonly label: HTMLElement;
  private readonly minMs: number;

  constructor(options: LoadingScreenOptions = {}) {
    this.minMs = options.minMs ?? MIN_LOADING_MS;
    this.root = document.querySelector('#loading-screen')!;
    this.fill = document.querySelector('#loading-bar-fill')!;
    this.label = document.querySelector('#loading-label')!;

    const title = document.querySelector('#loading-title');
    const subtitle = document.querySelector('#loading-subtitle');
    if (title && options.title) title.textContent = options.title;
    if (subtitle && options.subtitle) subtitle.textContent = options.subtitle;

    this.setProgress(0.05, 'Warming up…');
    this.root.hidden = false;
    this.root.setAttribute('aria-busy', 'true');
  }

  setProgress(ratio: number, message?: string): void {
    const t = Math.max(0, Math.min(1, ratio));
    this.fill.style.width = `${(t * 100).toFixed(1)}%`;
    if (message) this.label.textContent = message;
  }

  /**
   * Run work in parallel with a minimum splash duration.
   * Progress eases toward 0.9 until work finishes, then completes to 1.
   */
  async run<T>(work: (report: (ratio: number, msg?: string) => void) => Promise<T>): Promise<T> {
    const started = performance.now();
    let workRatio = 0.08;

    const tick = window.setInterval(() => {
      const elapsed = performance.now() - started;
      const timeRatio = Math.min(0.85, elapsed / this.minMs);
      const shown = Math.max(workRatio, timeRatio);
      this.setProgress(shown);
    }, 50);

    try {
      const result = await work((ratio, msg) => {
        workRatio = Math.max(workRatio, Math.min(0.92, ratio));
        this.setProgress(Math.max(workRatio, Math.min(0.85, (performance.now() - started) / this.minMs)), msg);
      });

      const remain = this.minMs - (performance.now() - started);
      if (remain > 0) {
        this.setProgress(0.95, 'Almost ready…');
        await sleep(remain);
      }

      this.setProgress(1, 'Ready');
      await sleep(120);
      return result;
    } finally {
      window.clearInterval(tick);
    }
  }

  hide(): void {
    this.root.classList.add('is-done');
    this.root.setAttribute('aria-busy', 'false');
    window.setTimeout(() => {
      this.root.hidden = true;
    }, 420);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
