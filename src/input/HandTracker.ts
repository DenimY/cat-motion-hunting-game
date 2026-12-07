import {
  FilesetResolver,
  HandLandmarker,
  type HandLandmarkerResult,
} from '@mediapipe/tasks-vision';
import type { HandSample } from '../core/types';
import { OneEuroFilter } from './OneEuroFilter';

const WASM_PATH = `${import.meta.env.BASE_URL}mediapipe/wasm`;
const MODEL_PATH = `${import.meta.env.BASE_URL}mediapipe/models/hand_landmarker.task`;

export class HandTracker {
  private landmarker: HandLandmarker | null = null;
  private video: HTMLVideoElement | null = null;
  private stream: MediaStream | null = null;
  private running = false;
  private lastVideoTime = -1;
  private latest: HandSample | null = null;
  private mirror = true;

  private readonly fx = new OneEuroFilter(1.2, 0.01, 1.0);
  private readonly fy = new OneEuroFilter(1.2, 0.01, 1.0);
  private readonly fz = new OneEuroFilter(1.0, 0.007, 1.0);

  async init(video: HTMLVideoElement): Promise<void> {
    this.video = video;
    const vision = await FilesetResolver.forVisionTasks(WASM_PATH);
    this.landmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: MODEL_PATH,
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numHands: 1,
    });
  }

  async startCamera(): Promise<void> {
    if (!this.video) throw new Error('HandTracker video element missing');
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'user',
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
      audio: false,
    });
    this.video.srcObject = this.stream;
    await this.video.play();
    this.running = true;
  }

  stopCamera(): void {
    this.running = false;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    if (this.video) this.video.srcObject = null;
    this.latest = null;
  }

  setMirror(enabled: boolean): void {
    this.mirror = enabled;
  }

  setEnabled(enabled: boolean): void {
    if (!enabled) {
      this.stopCamera();
      return;
    }
    void this.startCamera().catch(() => {
      this.running = false;
    });
  }

  update(): HandSample | null {
    if (!this.running || !this.landmarker || !this.video) return this.latest;
    if (this.video.readyState < 2) return this.latest;

    const now = performance.now();
    if (this.video.currentTime === this.lastVideoTime) return this.latest;
    this.lastVideoTime = this.video.currentTime;

    const result = this.landmarker.detectForVideo(this.video, now);
    this.latest = this.toSample(result, now);
    return this.latest;
  }

  getLastResultForDebug(): HandLandmarkerResult | null {
    return null;
  }

  dispose(): void {
    this.stopCamera();
    this.landmarker?.close();
    this.landmarker = null;
  }

  private toSample(result: HandLandmarkerResult, timestamp: number): HandSample | null {
    const hand = result.landmarks[0];
    if (!hand || hand.length < 10) {
      return null;
    }

    const wrist = hand[0]!;
    const indexMcp = hand[5]!;
    const pinkyMcp = hand[17]!;
    const middleMcp = hand[9]!;

    const cx = (wrist.x + middleMcp.x) * 0.5;
    const cy = (wrist.y + middleMcp.y) * 0.5;
    const palmSpan = Math.hypot(indexMcp.x - pinkyMcp.x, indexMcp.y - pinkyMcp.y);
    const depth = Math.min(1, Math.max(0.05, palmSpan * 4.2));
    const tilt = Math.atan2(middleMcp.y - wrist.y, middleMcp.x - wrist.x) - Math.PI / 2;

    let x = this.mirror ? 1 - cx : cx;
    let y = cy;

    x = this.fx.filter(x, timestamp);
    y = this.fy.filter(y, timestamp);
    const z = this.fz.filter(depth, timestamp);

    return {
      x,
      y,
      depth: z,
      tilt,
      confidence: result.handedness[0]?.[0]?.score ?? 0.5,
      timestamp,
    };
  }
}
