import type { HandSample, LurePose } from '../core/types';
import { HandTracker } from './HandTracker';
import { PointerFallback } from './PointerFallback';
import { Vec3OneEuro } from './OneEuroFilter';

export class InputManager {
  readonly tracker = new HandTracker();
  private readonly pointer: PointerFallback;
  private readonly lureFilter = new Vec3OneEuro();
  private cameraEnabled = true;
  private prev: LurePose = {
    // First-person play volume: in front of camera, above the floor mat.
    position: { x: 0.1, y: 0.55, z: -0.75 },
    velocity: { x: 0, y: 0, z: 0 },
    active: false,
  };

  constructor(canvas: HTMLElement) {
    this.pointer = new PointerFallback(canvas);
  }

  async init(video: HTMLVideoElement): Promise<void> {
    await this.tracker.init(video);
  }

  async enableCamera(on: boolean): Promise<void> {
    this.cameraEnabled = on;
    if (on) {
      await this.tracker.startCamera();
    } else {
      this.tracker.stopCamera();
    }
  }

  setMirror(on: boolean): void {
    this.tracker.setMirror(on);
  }

  sample(dt: number): LurePose {
    const hand = this.pickSample();
    if (!hand) {
      this.prev = { ...this.prev, active: false, velocity: { x: 0, y: 0, z: 0 } };
      return this.prev;
    }

    // First-person mapping: screen XY → lure left/right + height,
    // hand size (depth) nudges forward/back so the lure stays fully visible.
    const rawX = (hand.x - 0.5) * 1.9;
    const rawY = (1 - hand.y) * 1.05 + 0.12;
    const rawZ = -0.35 - (1 - hand.y) * 0.85 - (1 - hand.depth) * 0.45;

    const filtered = this.lureFilter.filter(rawX, rawY, rawZ, hand.timestamp);
    const velocity = {
      x: (filtered.x - this.prev.position.x) / Math.max(dt, 1e-3),
      y: (filtered.y - this.prev.position.y) / Math.max(dt, 1e-3),
      z: (filtered.z - this.prev.position.z) / Math.max(dt, 1e-3),
    };

    this.prev = {
      position: filtered,
      velocity,
      active: true,
    };
    return this.prev;
  }

  dispose(): void {
    this.tracker.dispose();
    this.pointer.dispose();
  }

  private pickSample(): HandSample | null {
    const tracked = this.cameraEnabled ? this.tracker.update() : null;
    if (tracked && tracked.confidence > 0.35) return tracked;
    return this.pointer.sample();
  }
}
