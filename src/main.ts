import { Game } from './core/Game';
import { Hud } from './ui/Hud';

function requireEl<T extends Element>(sel: string): T {
  const el = document.querySelector(sel);
  if (!el) throw new Error(`Missing element ${sel}`);
  return el as T;
}

async function boot(): Promise<void> {
  const canvas = requireEl<HTMLCanvasElement>('#game-canvas');
  const video = requireEl<HTMLVideoElement>('#camera');

  const game = new Game(canvas);
  const hud = new Hud({
    onBreed: (id) => game.setBreed(id),
    onToy: (id) => game.setToy(id),
    onCameraToggle: (on) => {
      void game.setCameraEnabled(on);
    },
    onMirrorToggle: (on) => game.setMirror(on),
    onFullscreen: () => {
      const root = requireEl<HTMLElement>('#app');
      if (!document.fullscreenElement) {
        void root.requestFullscreen?.();
      } else {
        void document.exitFullscreen?.();
      }
    },
  });

  game.setStatusHandler((msg) => hud.setStatus(msg));
  await game.start(video);

  window.addEventListener('beforeunload', () => game.stop());
}

void boot().catch((err) => {
  console.error(err);
  const status = document.querySelector('#status-line');
  if (status) status.textContent = '시작 실패 — 콘솔을 확인하세요';
});
