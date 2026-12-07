import * as THREE from 'three';
import type { BreedDef, CatPose, LurePose, ToyDef } from '../core/types';
import { ProceduralCat } from './ProceduralCat';
import { FishingRod } from './FishingRod';
import { createToonMaterial, addOutline } from './ToonMaterials';

/**
 * First-person daycare playroom:
 * eye-level camera looking slightly down at the cat + lure play zone.
 * Rod enters from bottom (half visible); lure stays fully on screen.
 */
export class SceneWorld {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  private readonly cat: ProceduralCat;
  private readonly rod: FishingRod;
  private readonly clock = new THREE.Clock();

  constructor(canvas: HTMLCanvasElement, breed: BreedDef, toy: ToyDef) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Cooking-game-like FPS framing: eye height, slight downward tilt.
    this.camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.05, 40);
    this.camera.position.set(0, 1.28, 1.55);
    this.camera.lookAt(0, 0.28, -0.55);

    this.scene.background = new THREE.Color('#ffe8f0');
    this.scene.fog = new THREE.Fog('#ffe8f0', 6, 14);

    this.addLights();
    this.addDaycareRoom();

    this.cat = new ProceduralCat(breed);
    this.rod = new FishingRod(toy);
    this.scene.add(this.cat.root, this.rod.root);

    window.addEventListener('resize', this.onResize);
  }

  setBreed(breed: BreedDef): void {
    this.cat.setBreed(breed);
  }

  setToy(toy: ToyDef): void {
    this.rod.setToyColors(toy);
  }

  render(pose: CatPose, lure: LurePose): void {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.cat.sync(pose, dt);
    this.rod.setHeld(pose.state === 'catchHold');
    if (pose.state === 'catchHold') {
      const hold = new THREE.Vector3(
        pose.position.x + Math.sin(pose.yaw) * 0.28,
        0.32 + pose.position.y,
        pose.position.z + Math.cos(pose.yaw) * 0.28,
      );
      this.rod.lure.position.lerp(hold, 0.4);
    }
    this.rod.sync(lure, this.camera);
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResize);
    this.renderer.dispose();
  }

  private addLights(): void {
    const hemi = new THREE.HemisphereLight(0xfff0f6, 0xb8d9c8, 1.15);
    const key = new THREE.DirectionalLight(0xfff2d6, 1.2);
    key.position.set(2.5, 5.5, 3);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    const fill = new THREE.DirectionalLight(0xc9e7ff, 0.45);
    fill.position.set(-3, 2.5, 1);
    this.scene.add(hemi, key, fill);
  }

  private addDaycareRoom(): void {
    // Soft foam floor tiles (daycare vibe)
    const tileColors = ['#ffd6e7', '#d6f3ff', '#e8ffd6', '#fff0c2'];
    for (let x = -2; x <= 2; x++) {
      for (let z = -3; z <= 1; z++) {
        const color = tileColors[((x + 2) + (z + 3)) % tileColors.length]!;
        const tile = new THREE.Mesh(
          new THREE.BoxGeometry(0.96, 0.04, 0.96),
          createToonMaterial(color),
        );
        tile.position.set(x * 1.0, 0.02, z * 1.0);
        tile.receiveShadow = true;
        this.scene.add(tile);
      }
    }

    // Pastel walls
    const wallMat = createToonMaterial('#fff5fb');
    const back = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.4), wallMat);
    back.position.set(0, 1.7, -3.4);
    this.scene.add(back);

    const left = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.4), createToonMaterial('#e8f8ff'));
    left.position.set(-3.4, 1.7, -1);
    left.rotation.y = Math.PI / 2;
    this.scene.add(left);

    const right = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.4), createToonMaterial('#fff8e6'));
    right.position.set(3.4, 1.7, -1);
    right.rotation.y = -Math.PI / 2;
    this.scene.add(right);

    // Window + soft sky
    const windowPane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 1.2),
      createToonMaterial('#9ad7ff'),
    );
    windowPane.position.set(-1.2, 2.0, -3.35);
    this.scene.add(windowPane);

    // Wall stickers (stars / simple shapes)
    this.addStar(-0.1, 2.55, -3.35, '#ffb4d9');
    this.addStar(0.55, 2.35, -3.35, '#ffe08a');
    this.addStar(1.1, 2.6, -3.35, '#b8f0c8');

    // Cat tower (left)
    this.addCatTower(-1.85, 0, -1.7);

    // Scratching post (right)
    this.addScratcher(1.7, 0, -1.35);

    // Soft toy basket
    const basket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.32, 0.25, 12),
      createToonMaterial('#f0c27a'),
    );
    basket.position.set(1.55, 0.14, -0.35);
    basket.castShadow = true;
    addOutline(basket, 0.02);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), createToonMaterial('#ff7aa2'));
    ball.position.set(1.55, 0.32, -0.35);
    this.scene.add(basket, ball);

    // Low play bench / cushions
    const cushion = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.18, 0.55),
      createToonMaterial('#9ad0c2'),
    );
    cushion.position.set(-1.6, 0.12, -0.2);
    cushion.castShadow = true;
    addOutline(cushion, 0.02);
    this.scene.add(cushion);
  }

  private addCatTower(x: number, y: number, z: number): void {
    const wood = createToonMaterial('#e7c6a0');
    const carpet = createToonMaterial('#c9a0dc');
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.35, 10), wood);
    pole.position.set(x, y + 0.7, z);
    pole.castShadow = true;
    addOutline(pole, 0.03);

    const platform = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 16), carpet);
    platform.position.set(x, y + 0.85, z);
    platform.castShadow = true;
    addOutline(platform, 0.03);

    const house = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.55), carpet);
    house.position.set(x, y + 0.28, z);
    house.castShadow = true;
    addOutline(house, 0.03);

    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 14), wood);
    top.position.set(x, y + 1.35, z);
    this.scene.add(pole, platform, house, top);
  }

  private addScratcher(x: number, y: number, z: number): void {
    const sisal = createToonMaterial('#d2b48c');
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 14), createToonMaterial('#8fd3c8'));
    base.position.set(x, y + 0.04, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.85, 12), sisal);
    pole.position.set(x, y + 0.5, z);
    pole.castShadow = true;
    addOutline(pole, 0.03);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), createToonMaterial('#ff9ebd'));
    pad.position.set(x, y + 0.95, z);
    this.scene.add(base, pole, pad);
  }

  private addStar(x: number, y: number, z: number, color: string): void {
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), createToonMaterial(color));
    star.position.set(x, y, z);
    star.rotation.z = Math.PI / 4;
    this.scene.add(star);
  }

  private readonly onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };
}
