import * as THREE from 'three';
import type { BreedDef, CatPose } from '../core/types';
import { addOutline, applyRimHint, createToonMaterial } from './ToonMaterials';

/**
 * Chibi / paper-cutout cat: oversized head & eyes, flattened depth,
 * thick outlines — reads closer to 2D cartoon than volumetric 3D.
 */
export class ProceduralCat {
  readonly root = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly head = new THREE.Group();
  private readonly tail = new THREE.Group();
  private readonly leftFront = new THREE.Group();
  private readonly rightFront = new THREE.Group();
  private leftPaw!: THREE.Mesh;
  private rightPaw!: THREE.Mesh;
  private furMats: THREE.Material[] = [];
  private pointMats: THREE.Material[] = [];
  private eyeMats: THREE.Material[] = [];
  private phase = 0;

  constructor(breed: BreedDef) {
    // Flatten Z so silhouettes feel like layered 2D cutouts.
    this.root.scale.set(1.05, 1.05, 0.55);
    this.root.add(this.body);
    this.build(breed);
  }

  setBreed(breed: BreedDef): void {
    for (const m of this.furMats) {
      if ('color' in m) (m as THREE.MeshBasicMaterial).color.set(breed.fur);
    }
    for (const m of this.pointMats) {
      if ('color' in m) (m as THREE.MeshBasicMaterial).color.set(breed.point ?? breed.fur);
    }
    for (const m of this.eyeMats) {
      if ('color' in m) (m as THREE.MeshBasicMaterial).color.set(breed.eye);
    }
  }

  sync(pose: CatPose, dt: number): void {
    this.phase += dt;
    this.root.position.set(pose.position.x, pose.position.y, pose.position.z);
    this.root.rotation.y = pose.yaw;
    this.root.visible = pose.hideAmount < 0.98;
    const hideScale = THREE.MathUtils.lerp(1, 0.55, pose.hideAmount);
    this.root.scale.set(1.05 * hideScale, 1.05 * hideScale, 0.55 * hideScale);

    const localLook = this.root.worldToLocal(
      new THREE.Vector3(pose.lookAt.x, pose.lookAt.y, pose.lookAt.z),
    );
    const headYaw = Math.atan2(localLook.x, localLook.z);
    const headPitch = -Math.atan2(localLook.y - 0.5, Math.hypot(localLook.x, localLook.z));
    this.head.rotation.y = THREE.MathUtils.clamp(headYaw, -0.55, 0.55);
    this.head.rotation.x = THREE.MathUtils.clamp(headPitch, -0.35, 0.3);

    const breathe = Math.sin(this.phase * 2.4) * 0.015;
    this.body.scale.y = 1 + breathe;
    this.body.rotation.x = pose.arch * 0.28;
    this.body.position.y = pose.arch > 0.5 ? -0.05 * pose.arch : 0;

    const splay = pose.splay;
    this.leftPaw.scale.setScalar(1 + splay * 0.7);
    this.rightPaw.scale.setScalar(1 + splay * 0.7);

    this.leftFront.rotation.set(0, 0, 0);
    this.rightFront.rotation.set(0, 0, 0);
    this.tail.rotation.set(0.15 + Math.sin(this.phase * 1.6) * 0.18, 0, 0);

    switch (pose.state) {
      case 'prepLock':
      case 'shuffleTrack':
        this.tail.rotation.x = 0.4 + Math.sin(this.phase * 5) * 0.25;
        break;
      case 'swipeOutL':
        this.leftFront.rotation.x = -0.35 - splay * 1.05;
        this.leftFront.rotation.z = 0.2 + splay * 0.5;
        break;
      case 'swipeOutR':
        this.rightFront.rotation.x = -0.35 - splay * 1.05;
        this.rightFront.rotation.z = -0.2 - splay * 0.5;
        break;
      case 'pinUnderPaw':
        this.leftFront.rotation.x = -0.9;
        this.rightFront.rotation.x = -0.9;
        break;
      case 'crouchLoad':
        this.tail.rotation.x = 0.75;
        break;
      case 'launchStretch':
      case 'reachSplay':
        this.leftFront.rotation.x = -0.65 - splay * 0.65;
        this.rightFront.rotation.x = -0.65 - splay * 0.65;
        this.leftFront.rotation.z = 0.18 + splay * 0.4;
        this.rightFront.rotation.z = -0.18 - splay * 0.4;
        break;
      case 'claspPull':
      case 'catchHold':
        this.leftFront.rotation.x = -0.8;
        this.rightFront.rotation.x = -0.8;
        break;
      case 'hideBreak':
      case 'hideCrawl':
      case 'hideEnter':
      case 'hidePeek':
      case 'hideExit':
        this.body.rotation.x = 0.3;
        break;
      default:
        break;
    }
  }

  private build(breed: BreedDef): void {
    // Flat materials = less 3D shading on the character itself.
    const fur = createToonMaterial(breed.fur, { flat: true });
    const point = createToonMaterial(breed.point ?? breed.fur, { flat: true });
    const eyeWhite = createToonMaterial('#fff8f0', { flat: true });
    const eye = createToonMaterial(breed.eye, { flat: true, emissive: breed.eye });
    const nose = createToonMaterial('#ff9eb5', { flat: true });
    applyRimHint(fur, 0.08);
    this.furMats = [fur];
    this.pointMats = [point];
    this.eyeMats = [eye];

    // Loaf body (chibi)
    const torso = this.mesh(new THREE.SphereGeometry(0.38, 18, 14), fur);
    torso.scale.set(1.15, 0.85, 1);
    torso.position.set(0, 0.36, 0);
    this.body.add(torso);

    // Big head
    this.head.position.set(0, 0.72, 0.22);
    this.head.add(this.mesh(new THREE.SphereGeometry(0.3, 18, 14), point));

    const earL = this.mesh(new THREE.ConeGeometry(0.1, 0.18, 6), point);
    earL.position.set(-0.16, 0.26, 0);
    const earR = earL.clone();
    earR.position.x = 0.16;
    const earInL = this.mesh(new THREE.ConeGeometry(0.05, 0.1, 5), createToonMaterial('#4a3a40', { flat: true }));
    earInL.position.set(-0.16, 0.24, 0.02);
    const earInR = earInL.clone();
    earInR.position.x = 0.16;
    this.head.add(earL, earR, earInL, earInR);

    // Big kawaii eyes
    const eyeWL = this.mesh(new THREE.SphereGeometry(0.085, 12, 10), eyeWhite);
    eyeWL.position.set(-0.1, 0.04, 0.24);
    eyeWL.scale.set(1, 1.15, 0.45);
    const eyeWR = eyeWL.clone();
    eyeWR.position.x = 0.1;
    const pupilL = this.mesh(new THREE.SphereGeometry(0.04, 10, 8), eye);
    pupilL.position.set(-0.09, 0.035, 0.28);
    const pupilR = pupilL.clone();
    pupilR.position.x = 0.09;
    const shineL = this.mesh(new THREE.SphereGeometry(0.015, 6, 6), createToonMaterial('#ffffff', { flat: true }));
    shineL.position.set(-0.07, 0.05, 0.3);
    const shineR = shineL.clone();
    shineR.position.x = 0.11;
    this.head.add(eyeWL, eyeWR, pupilL, pupilR, shineL, shineR);

    const noseMesh = this.mesh(new THREE.SphereGeometry(0.028, 8, 6), nose);
    noseMesh.position.set(0, -0.02, 0.3);
    this.head.add(noseMesh);
    this.body.add(this.head);

    // Short stubby legs + round paws
    this.leftFront.position.set(-0.18, 0.22, 0.2);
    this.rightFront.position.set(0.18, 0.22, 0.2);
    const legGeo = new THREE.CapsuleGeometry(0.07, 0.1, 4, 8);
    this.leftFront.add(this.mesh(legGeo, fur));
    this.rightFront.add(this.mesh(legGeo, fur));
    this.leftPaw = this.mesh(new THREE.SphereGeometry(0.09, 10, 8), fur);
    this.leftPaw.position.set(0, -0.12, 0.03);
    this.rightPaw = this.mesh(new THREE.SphereGeometry(0.09, 10, 8), fur);
    this.rightPaw.position.set(0, -0.12, 0.03);
    this.leftFront.add(this.leftPaw);
    this.rightFront.add(this.rightPaw);

    const backL = this.mesh(legGeo, fur);
    backL.position.set(-0.18, 0.22, -0.18);
    const backR = this.mesh(legGeo, fur);
    backR.position.set(0.18, 0.22, -0.18);
    this.body.add(this.leftFront, this.rightFront, backL, backR);

    this.tail.position.set(0, 0.42, -0.34);
    const tailMesh = this.mesh(new THREE.CapsuleGeometry(0.05, 0.28, 4, 8), point);
    tailMesh.position.z = -0.14;
    this.tail.add(tailMesh);
    this.body.add(this.tail);
  }

  private mesh(geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh {
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = false;
    m.receiveShadow = false;
    addOutline(m, 0.07);
    return m;
  }
}
