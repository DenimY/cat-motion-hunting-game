import type { HandSample } from '../core/types';

/** Mouse / touch fallback when camera tracking is unavailable. */
export class PointerFallback {
  private active = false;
  private x = 0.5;
  private y = 0.45;
  private depth = 0.45;
  private pointerId: number | null = null;

  constructor(private readonly target: HTMLElement) {
    target.addEventListener('pointerdown', this.onDown);
    target.addEventListener('pointermove', this.onMove);
    target.addEventListener('pointerup', this.onUp);
    target.addEventListener('pointercancel', this.onUp);
    target.addEventListener('pointerleave', this.onUp);
    window.addEventListener('wheel', this.onWheel, { passive: true });
  }

  dispose(): void {
    this.target.removeEventListener('pointerdown', this.onDown);
    this.target.removeEventListener('pointermove', this.onMove);
    this.target.removeEventListener('pointerup', this.onUp);
    this.target.removeEventListener('pointercancel', this.onUp);
    this.target.removeEventListener('pointerleave', this.onUp);
    window.removeEventListener('wheel', this.onWheel);
  }

  sample(): HandSample | null {
    if (!this.active) return null;
    return {
      x: this.x,
      y: this.y,
      depth: this.depth,
      tilt: 0,
      confidence: 1,
      timestamp: performance.now(),
    };
  }

  private readonly onDown = (e: PointerEvent): void => {
    this.pointerId = e.pointerId;
    this.active = true;
    this.target.setPointerCapture(e.pointerId);
    this.updateFromEvent(e);
  };

  private readonly onMove = (e: PointerEvent): void => {
    if (!this.active || (this.pointerId !== null && e.pointerId !== this.pointerId)) return;
    this.updateFromEvent(e);
  };

  private readonly onUp = (e: PointerEvent): void => {
    if (this.pointerId !== null && e.pointerId !== this.pointerId) return;
    this.active = false;
    this.pointerId = null;
  };

  private readonly onWheel = (e: WheelEvent): void => {
    this.depth = Math.max(0.05, Math.min(1, this.depth - e.deltaY * 0.0015));
  };

  private updateFromEvent(e: PointerEvent): void {
    const rect = this.target.getBoundingClientRect();
    this.x = (e.clientX - rect.left) / Math.max(rect.width, 1);
    this.y = (e.clientY - rect.top) / Math.max(rect.height, 1);
  }
}
