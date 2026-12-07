import { listBreeds } from '../core/registries/breeds';
import { listToys } from '../core/registries/toys';
import type { BreedId, ToyId } from '../core/types';

export interface HudHandlers {
  onBreed: (id: BreedId) => void;
  onToy: (id: ToyId) => void;
  onCameraToggle: (on: boolean) => void;
  onMirrorToggle: (on: boolean) => void;
  onFullscreen: () => void;
}

export class Hud {
  private readonly status: HTMLElement;
  private readonly breedSelect: HTMLSelectElement;
  private readonly toySelect: HTMLSelectElement;

  constructor(handlers: HudHandlers) {
    this.status = document.querySelector('#status-line')!;
    this.breedSelect = document.querySelector('#breed-select')!;
    this.toySelect = document.querySelector('#toy-select')!;

    for (const b of listBreeds()) {
      const opt = document.createElement('option');
      opt.value = b.id;
      opt.textContent = b.displayName;
      this.breedSelect.append(opt);
    }
    for (const t of listToys()) {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = t.displayName;
      this.toySelect.append(opt);
    }

    this.breedSelect.addEventListener('change', () => {
      handlers.onBreed(this.breedSelect.value as BreedId);
    });
    this.toySelect.addEventListener('change', () => {
      handlers.onToy(this.toySelect.value as ToyId);
    });

    document.querySelector('#camera-toggle')!.addEventListener('change', (e) => {
      handlers.onCameraToggle((e.target as HTMLInputElement).checked);
    });
    document.querySelector('#mirror-toggle')!.addEventListener('change', (e) => {
      handlers.onMirrorToggle((e.target as HTMLInputElement).checked);
    });
    document.querySelector('#fullscreen-btn')!.addEventListener('click', () => {
      handlers.onFullscreen();
    });
  }

  setStatus(msg: string): void {
    this.status.textContent = msg;
  }

  show(): void {
    for (const sel of ['#hud-top', '#hud-panel', '#hud-hint']) {
      const el = document.querySelector(sel);
      if (el) el.removeAttribute('hidden');
    }
  }
}
