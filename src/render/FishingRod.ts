import * as THREE from 'three';
import type { LurePose, ToyDef } from '../core/types';
import { createToonMaterial, addOutline } from './ToonMaterials';

/**
 * Flat / sticker-like fishing toy for a 2D cartoon read.
 * Half the stick stays off-screen; lure stays fully visible.
 */
export class FishingRod {
  readonly root = new THREE.Group();
  readonly lure = new THREE.Group();
  private readonly rod: THREE.Mesh;
  private readonly string: THREE.Line;
  private readonly featherCore: THREE.Mesh;
  private readonly featherPlanes: THREE.Mesh[] = [];
  private held = false;
  private tipLocal = new THREE.Vector3(0.2, -0.02, -0.5);

  constructor(toy: ToyDef) {
    // Flat stick (thin box) instead of round cylinder.
    const rodMat = createToonMaterial(toy.rodColor, { flat: true });
    this.rod = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.72, 0.02), rodMat);
    addOutline(this.rod, 0.08);
    this.root.add(this.rod);

    const points = [new THREE.Vector3(), new THREE.Vector3(0, -0.5, 0)];
    this.string = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: new THREE.Color('#6b5a4a') }),
    );
    this.root.add(this.string);

    // Paper-cut feather: overlapping flat planes + small core.
    this.featherCore = new THREE.Mesh(
      new THREE.CircleGeometry(toy.lureRadius * 0.85, 16),
      createToonMaterial(toy.lureColor, { flat: true, emissive: toy.lureColor }),
    );
    addOutline(this.featherCore, 0.1);
    this.lure.add(this.featherCore);

    const featherColors = [toy.lureColor, '#f2d36b', '#ff8f6b', '#ffe08a'];
    for (let i = 0; i < 4; i++) {
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.12 + i * 0.02, 0.28 - i * 0.03),
        createToonMaterial(featherColors[i] ?? toy.lureColor, { flat: true }),
      );
      plane.position.set((i - 1.5) * 0.03, 0.12 + i * 0.02, 0.01 * i);
      plane.rotation.z = (i - 1.5) * 0.22;
      addOutline(plane, 0.09);
      this.featherPlanes.push(plane);
      this.lure.add(plane);
    }

    this.root.add(this.lure);
    this.lure.position.set(0.12, 0.55, -0.85);
  }

  setToyColors(toy: ToyDef): void {
    (this.rod.material as THREE.MeshBasicMaterial).color.set(toy.rodColor);
    (this.featherCore.material as THREE.MeshBasicMaterial).color.set(toy.lureColor);
    (this.string.material as THREE.LineBasicMaterial).color.set('#6b5a4a');
  }

  setHeld(held: boolean): void {
    this.held = held;
  }

  sync(lure: LurePose, camera: THREE.PerspectiveCamera): void {
    const tip = this.tipLocal.clone().applyMatrix4(camera.matrixWorld);
    const grip = new THREE.Vector3(0.26, -0.52, -0.12).applyMatrix4(camera.matrixWorld);
    this.rod.position.copy(grip).lerp(tip, 0.55);
    this.rod.lookAt(tip);
    this.rod.rotateX(Math.PI / 2);

    // Billboard-ish: keep feather planes facing the camera for a 2D sticker feel.
    this.lure.quaternion.copy(camera.quaternion);

    if (!lure.active && !this.held) {
      const idle = tip.clone().add(new THREE.Vector3(0.04, -0.32, -0.32));
      this.lure.position.lerp(idle, 0.12);
    } else if (!this.held) {
      this.lure.position.lerp(
        new THREE.Vector3(lure.position.x, lure.position.y, lure.position.z),
        0.45,
      );
    }

    this.lure.visible = true;
    this.string.visible = true;

    const positions = this.string.geometry.attributes.position;
    if (positions) {
      positions.setXYZ(0, tip.x, tip.y, tip.z);
      positions.setXYZ(1, this.lure.position.x, this.lure.position.y, this.lure.position.z);
      positions.needsUpdate = true;
    }
  }

  getLureWorldPosition(): THREE.Vector3 {
    return this.lure.position.clone();
  }
}
