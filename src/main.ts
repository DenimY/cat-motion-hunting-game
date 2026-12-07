import { Game } from './core/Game';
import { Hud } from './ui/Hud';
import { LoadingScreen, MIN_LOADING_MS } from './ui/LoadingScreen';

function requireEl<T extends Element>(sel: string): T {
  const el = document.querySelector(sel);
  if (!el) throw new Error(`Missing element ${sel}`);
  return el as T;
}

async function boot(): Promise<void> {
  const canvas = requireEl<HTMLCanvasElement>('#game-canvas');
  const video = requireEl<HTMLVideoElement>('#camera');

  const loading = new LoadingScreen({
    minMs: MIN_LOADING_MS,
    title: 'Cat Motion Hunting',
    subtitle: 'Hold still… the kitten already caught your feather.',
  });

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

  await loading.run(async (report) => {
    report(0.15, 'Preparing playroom…');
    report(0.35, 'Loading hand tracking…');
    await game.start(video);
    report(0.9, 'Starting…');
  });

  loading.hide();
  hud.show();

  window.addEventListener('beforeunload', () => game.stop());
}

void boot().catch((err) => {
  console.error(err);
  const status = document.querySelector('#status-line');
  if (status) {
    status.removeAttribute('hidden');
    status.textContent = '시작 실패 — 콘솔을 확인하세요';
  }
  const top = document.querySelector('#hud-top');
  top?.removeAttribute('hidden');
});
