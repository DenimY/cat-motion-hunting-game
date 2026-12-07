import * as THREE from 'three';
import type { BreedDef, CatPose, LurePose, ToyDef } from '../core/types';
import { ProceduralCat } from './ProceduralCat';
import { FishingRod } from './FishingRod';
import { createToonMaterial, addOutline } from './ToonMaterials';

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

    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 50);
    this.camera.position.set(0, 1.55, 4.2);
    this.camera.lookAt(0, 0.55, 0);

    this.scene.background = new THREE.Color('#c9d6c8');
    this.scene.fog = new THREE.Fog('#c9d6c8', 8, 18);

    this.addLights();
    this.addRoom();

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
      // Pin lure near paws during hold.
      const hold = new THREE.Vector3(
        pose.position.x + Math.sin(pose.yaw) * 0.35,
        0.35 + pose.position.y,
        pose.position.z + Math.cos(pose.yaw) * 0.35,
      );
      this.rod.lure.position.lerp(hold, 0.35);
    }
    this.rod.sync(lure);
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResize);
    this.renderer.dispose();
  }

  private addLights(): void {
    const hemi = new THREE.HemisphereLight(0xfff2df, 0x6f7f6a, 1.1);
    const key = new THREE.DirectionalLight(0xffe6c8, 1.35);
    key.position.set(3, 6, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    const rim = new THREE.DirectionalLight(0x9ec7ff, 0.55);
    rim.position.set(-4, 3, -2);
    this.scene.add(hemi, key, rim);
  }

  private addRoom(): void {
    const floorMat = createToonMaterial('#d8b58a');
    const floor = new THREE.Mesh(new THREE.CircleGeometry(4.5, 48), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const rug = new THREE.Mesh(
      new THREE.CircleGeometry(1.6, 32),
      createToonMaterial('#c46b5a'),
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = 0.01;
    this.scene.add(rug);

    const wallMat = createToonMaterial('#efe4d4');
    const back = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), wallMat);
    back.position.set(0, 2, -3.2);
    this.scene.add(back);

    const windowFrame = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.6),
      createToonMaterial('#9ec7e8'),
    );
    windowFrame.position.set(0, 2.1, -3.15);
    this.scene.add(windowFrame);

    const sofa = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.7, 0.8),
      createToonMaterial('#7f9e78'),
    );
    sofa.position.set(-2.2, 0.35, -1.8);
    sofa.castShadow = true;
    addOutline(sofa, 0.02);
    this.scene.add(sofa);

    const plantPot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.28, 10),
      createToonMaterial('#b57a5a'),
    );
    plantPot.position.set(2.3, 0.14, -1.5);
    const leaves = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 12, 10),
      createToonMaterial('#4f8f4a'),
    );
    leaves.position.set(2.3, 0.48, -1.5);
    this.scene.add(plantPot, leaves);
  }

  private readonly onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };
}
