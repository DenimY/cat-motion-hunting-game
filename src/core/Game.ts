import type { BreedId, ToyId } from './types';
import { CatAI } from './CatAI';
import { getBreed } from './registries/breeds';
import { getToy } from './registries/toys';
import { InputManager } from '../input/InputManager';
import { SceneWorld } from '../render/SceneWorld';

/**
 * Platform-independent game loop core.
 * Web (Vite), and later Electron/Tauri, should only supply canvas/video/DOM chrome.
 */
export class Game {
  private readonly ai = new CatAI();
  private readonly input: InputManager;
  private readonly world: SceneWorld;
  private breedId: BreedId = 'black';
  private toyId: ToyId = 'feather-rod';
  private raf = 0;
  private last = performance.now();
  private running = false;
  private onStatus: ((msg: string) => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.input = new InputManager(canvas);
    this.world = new SceneWorld(canvas, getBreed(this.breedId), getToy(this.toyId));
  }

  setStatusHandler(handler: (msg: string) => void): void {
    this.onStatus = handler;
  }

  async start(video: HTMLVideoElement): Promise<void> {
    this.onStatus?.('MediaPipe 로컬 모델 로딩…');
    try {
      await this.input.init(video);
      await this.input.enableCamera(true);
      this.onStatus?.('카메라 손 트래킹 활성 · 마우스/터치 폴백 가능');
    } catch (err) {
      console.warn(err);
      this.onStatus?.('카메라 불가 — 마우스/터치로 플레이하세요 (localhost 또는 HTTPS 필요)');
    }
    this.running = true;
    this.last = performance.now();
    this.tick();
  }

  setBreed(id: BreedId): void {
    this.breedId = id;
    this.world.setBreed(getBreed(id));
  }

  setToy(id: ToyId): void {
    this.toyId = id;
    this.world.setToy(getToy(id));
  }

  async setCameraEnabled(on: boolean): Promise<void> {
    try {
      await this.input.enableCamera(on);
      this.onStatus?.(on ? '손 트래킹 ON' : '손 트래킹 OFF · 마우스/터치 사용');
    } catch {
      this.onStatus?.('카메라 권한/보안 컨텍스트 오류 — 폴백만 사용');
    }
  }

  setMirror(on: boolean): void {
    this.input.setMirror(on);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.input.dispose();
    this.world.dispose();
  }

  private tick = (): void => {
    if (!this.running) return;
    const now = performance.now();
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;

    const lure = this.input.sample(dt);
    this.ai.update(dt, lure);
    this.world.render(this.ai.pose, lure);

    const state = this.ai.pose.state;
    if (state === 'catchHold') {
      this.onStatus?.('잡았다! 잠깐 쉬는 중…');
    } else if (state.startsWith('hide')) {
      this.onStatus?.('숨숨집으로…');
    } else if (state === 'reachSplay' || state === 'launchStretch') {
      this.onStatus?.('점프!');
    } else if (state === 'swipeOutL' || state === 'swipeOutR') {
      this.onStatus?.('앞발 훅!');
    }

    this.raf = requestAnimationFrame(this.tick);
  };
}
