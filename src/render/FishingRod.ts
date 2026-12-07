import * as THREE from 'three';
import type { LurePose, ToyDef } from '../core/types';
import { createToonMaterial, addOutline } from './ToonMaterials';

/**
 * First-person toy rod:
 * - only about half the stick is visible (enters from bottom of frame)
 * - the lure (feather) is always fully visible when active
 */
export class FishingRod {
  readonly root = new THREE.Group();
  readonly lure = new THREE.Group();
  private readonly rod: THREE.Mesh;
  private readonly string: THREE.Line;
  private readonly feather: THREE.Mesh;
  private held = false;
  private tipLocal = new THREE.Vector3(0.22, -0.05, -0.55);

  constructor(toy: ToyDef) {
    // Short stick: intentionally truncated so ~half is off-screen below the camera.
    const rodMat = createToonMaterial(toy.rodColor);
    this.rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.72, 10), rodMat);
    this.rod.castShadow = true;
    addOutline(this.rod, 0.04);
    this.root.add(this.rod);

    const points = [new THREE.Vector3(), new THREE.Vector3(0, -0.5, 0)];
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    this.string = new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({ color: new THREE.Color(toy.stringColor), linewidth: 2 }),
    );
    this.root.add(this.string);

    const featherMat = createToonMaterial(toy.lureColor, { emissive: toy.lureColor });
    this.feather = new THREE.Mesh(new THREE.SphereGeometry(toy.lureRadius, 14, 12), featherMat);
    this.feather.castShadow = true;
    addOutline(this.feather, 0.06);

    const tuft = new THREE.Mesh(
      new THREE.ConeGeometry(0.07, 0.24, 8),
      createToonMaterial('#f2d36b'),
    );
    tuft.position.y = 0.16;
    const tuft2 = tuft.clone();
    tuft2.rotation.z = 0.5;
    tuft2.position.set(0.05, 0.12, 0);
    this.lure.add(this.feather, tuft, tuft2);
    this.root.add(this.lure);

    // Default resting pose near bottom-right of first-person view.
    this.lure.position.set(0.15, 0.55, -0.85);
  }

  setToyColors(toy: ToyDef): void {
    (this.rod.material as THREE.MeshToonMaterial).color.set(toy.rodColor);
    (this.feather.material as THREE.MeshToonMaterial).color.set(toy.lureColor);
    (this.string.material as THREE.LineBasicMaterial).color.set(toy.stringColor);
  }

  setHeld(held: boolean): void {
    this.held = held;
  }

  /**
   * @param camera - first-person camera; rod tip is anchored in camera space
   */
  sync(lure: LurePose, camera: THREE.PerspectiveCamera): void {
    // Tip in world space from a fixed offset in camera view (bottom of frame).
    const tip = this.tipLocal.clone().applyMatrix4(camera.matrixWorld);

    // Keep rod half-visible: place short stick from below-camera toward tip.
    const grip = new THREE.Vector3(0.28, -0.55, -0.15).applyMatrix4(camera.matrixWorld);
    this.rod.position.copy(grip).lerp(tip, 0.55);
    this.rod.lookAt(tip);
    this.rod.rotateX(Math.PI / 2);

    if (!lure.active && !this.held) {
      // Still show a gentle idle lure so first-person framing stays readable.
      const idle = tip.clone().add(new THREE.Vector3(0.05, -0.35, -0.35));
      this.lure.position.lerp(idle, 0.12);
    } else if (!this.held) {
      const target = new THREE.Vector3(lure.position.x, lure.position.y, lure.position.z);
      this.lure.position.lerp(target, 0.45);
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
