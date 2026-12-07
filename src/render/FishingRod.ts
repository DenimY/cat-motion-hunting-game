import * as THREE from 'three';
import type { LurePose, ToyDef } from '../core/types';
import { createToonMaterial, addOutline } from './ToonMaterials';

export class FishingRod {
  readonly root = new THREE.Group();
  readonly lure = new THREE.Group();
  private readonly rod: THREE.Mesh;
  private readonly string: THREE.Line;
  private readonly feather: THREE.Mesh;
  private held = false;

  constructor(toy: ToyDef) {
    const rodMat = createToonMaterial(toy.rodColor);
    this.rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 1.4, 8), rodMat);
    this.rod.rotation.z = Math.PI / 2.6;
    this.rod.position.set(0.4, 1.2, 1.6);
    addOutline(this.rod, 0.03);
    this.root.add(this.rod);

    const points = [new THREE.Vector3(), new THREE.Vector3(0, -0.5, 0)];
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    this.string = new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({ color: new THREE.Color(toy.stringColor) }),
    );
    this.root.add(this.string);

    const featherMat = createToonMaterial(toy.lureColor, { emissive: toy.lureColor });
    this.feather = new THREE.Mesh(new THREE.SphereGeometry(toy.lureRadius, 12, 10), featherMat);
    this.feather.castShadow = true;
    addOutline(this.feather, 0.05);
    const tuft = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.22, 8),
      createToonMaterial('#f2d36b'),
    );
    tuft.position.y = 0.14;
    this.lure.add(this.feather, tuft);
    this.root.add(this.lure);
  }

  setToyColors(toy: ToyDef): void {
    (this.rod.material as THREE.MeshToonMaterial).color.set(toy.rodColor);
    (this.feather.material as THREE.MeshToonMaterial).color.set(toy.lureColor);
    (this.string.material as THREE.LineBasicMaterial).color.set(toy.stringColor);
  }

  setHeld(held: boolean): void {
    this.held = held;
  }

  sync(lure: LurePose, tipAnchor?: THREE.Vector3): void {
    const tip = tipAnchor ?? new THREE.Vector3(0.85, 1.55, 1.35);
    if (!lure.active && !this.held) {
      this.lure.visible = false;
      this.string.visible = false;
      return;
    }
    this.lure.visible = true;
    this.string.visible = true;

    const target = this.held
      ? this.lure.position.clone()
      : new THREE.Vector3(lure.position.x, lure.position.y, lure.position.z);

    if (!this.held) {
      this.lure.position.lerp(target, 0.55);
    }

    // Soft pendulum offset from rod tip.
    this.rod.position.set(tip.x - 0.45, tip.y - 0.2, tip.z + 0.15);
    this.rod.lookAt(this.lure.position);
    this.rod.rotateX(Math.PI / 2);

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
