import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { BreedDef } from '../core/types';
import { createToonMaterial } from './ToonMaterials';

/**
 * Drop-in GLB loader for production cat models.
 * Expected clip names: idle, interested, track, crouch, jump, swipe_l, swipe_r, catch_hold
 * When modelPath is absent/fails, callers should keep using ProceduralCat.
 */
export class GlbCatLoader {
  private readonly loader = new GLTFLoader();

  async tryLoad(breed: BreedDef): Promise<{
    root: THREE.Object3D;
    mixer: THREE.AnimationMixer;
    actions: Map<string, THREE.AnimationAction>;
  } | null> {
    if (!breed.modelPath) return null;
    try {
      const gltf = await this.loader.loadAsync(breed.modelPath);
      const root = gltf.scene;
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          const color =
            obj.name.toLowerCase().includes('eye')
              ? breed.eye
              : obj.name.toLowerCase().includes('point')
                ? (breed.point ?? breed.fur)
                : breed.fur;
          obj.material = createToonMaterial(color, { flat: true });
          obj.castShadow = false;
          obj.receiveShadow = false;
        }
      });

      const mixer = new THREE.AnimationMixer(root);
      const actions = new Map<string, THREE.AnimationAction>();
      for (const clip of gltf.animations) {
        actions.set(clip.name, mixer.clipAction(clip));
      }
      return { root, mixer, actions };
    } catch (err) {
      console.warn('[GlbCatLoader] failed, using procedural cat', err);
      return null;
    }
  }

  /** Crossfade helper for skeletal clips once a GLB is present. */
  static crossFade(
    from: THREE.AnimationAction | undefined,
    to: THREE.AnimationAction | undefined,
    duration = 0.25,
  ): void {
    if (!to) return;
    to.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
    if (from && from !== to) {
      from.crossFadeTo(to, duration, false);
    }
  }
}
