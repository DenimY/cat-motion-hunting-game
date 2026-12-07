import * as THREE from 'three';
import type { BreedDef, CatPose } from '../core/types';
import { addOutline, applyRimHint, createToonMaterial } from './ToonMaterials';

/**
 * Temporary procedural cartoon cat used until a licensed GLB is dropped in.
 * Keep bone-like pivots so a future AnimationMixer / IK path can map onto the same hierarchy.
 */
export class ProceduralCat {
  readonly root = new THREE.Group();
  private readonly body: THREE.Group;
  private readonly head: THREE.Group;
  private readonly tail: THREE.Group;
  private readonly leftFront: THREE.Group;
  private readonly rightFront: THREE.Group;
  private furMats: THREE.MeshToonMaterial[] = [];
  private pointMats: THREE.MeshToonMaterial[] = [];
  private eyeMats: THREE.MeshToonMaterial[] = [];
  private phase = 0;

  constructor(breed: BreedDef) {
    this.body = new THREE.Group();
    this.head = new THREE.Group();
    this.tail = new THREE.Group();
    this.leftFront = new THREE.Group();
    this.rightFront = new THREE.Group();

    this.root.add(this.body);
    this.build(breed);
  }

  setBreed(breed: BreedDef): void {
    for (const m of this.furMats) m.color.set(breed.fur);
    for (const m of this.pointMats) m.color.set(breed.point ?? breed.fur);
    for (const m of this.eyeMats) m.color.set(breed.eye);
  }

  sync(pose: CatPose, dt: number): void {
    this.phase += dt;
    this.root.position.set(pose.position.x, pose.position.y, pose.position.z);
    this.root.rotation.y = pose.yaw;

    // Head / eye tracking toward lure.
    const localLook = this.root.worldToLocal(
      new THREE.Vector3(pose.lookAt.x, pose.lookAt.y, pose.lookAt.z),
    );
    const headYaw = Math.atan2(localLook.x, localLook.z);
    const headPitch = -Math.atan2(localLook.y - 0.45, Math.hypot(localLook.x, localLook.z));
    this.head.rotation.y = THREE.MathUtils.clamp(headYaw, -0.7, 0.7);
    this.head.rotation.x = THREE.MathUtils.clamp(headPitch, -0.45, 0.35);

    // Procedural spine / tail / paws by state.
    const breathe = Math.sin(this.phase * 2.2) * 0.02;
    this.body.scale.y = 1 + breathe;

    switch (pose.state) {
      case 'idle':
        this.tail.rotation.x = 0.2 + Math.sin(this.phase * 1.5) * 0.25;
        this.leftFront.rotation.x = 0;
        this.rightFront.rotation.x = 0;
        break;
      case 'interested':
      case 'track':
        this.tail.rotation.x = 0.45 + Math.sin(this.phase * 4) * 0.35;
        this.body.rotation.x = -0.08;
        break;
      case 'crouch':
        this.body.rotation.x = 0.25;
        this.body.position.y = -0.08;
        this.tail.rotation.x = 0.8;
        break;
      case 'jump':
        this.body.rotation.x = -0.35;
        this.leftFront.rotation.x = -0.9;
        this.rightFront.rotation.x = -0.9;
        this.tail.rotation.x = -0.2;
        break;
      case 'swipeL':
        this.leftFront.rotation.x = -1.1;
        this.leftFront.rotation.z = 0.5;
        this.rightFront.rotation.x = 0;
        break;
      case 'swipeR':
        this.rightFront.rotation.x = -1.1;
        this.rightFront.rotation.z = -0.5;
        this.leftFront.rotation.x = 0;
        break;
      case 'catchHold':
        this.leftFront.rotation.x = -0.7;
        this.rightFront.rotation.x = -0.7;
        this.body.rotation.x = 0.15;
        this.tail.rotation.x = 0.1 + Math.sin(this.phase * 8) * 0.1;
        break;
      default:
        break;
    }

    if (pose.state !== 'crouch' && pose.state !== 'catchHold') {
      this.body.position.y = 0;
      if (pose.state !== 'jump' && pose.state !== 'track' && pose.state !== 'interested') {
        this.body.rotation.x = 0;
      }
    }
  }

  private build(breed: BreedDef): void {
    const fur = createToonMaterial(breed.fur);
    const point = createToonMaterial(breed.point ?? breed.fur);
    const eye = createToonMaterial(breed.eye, { emissive: breed.eye });
    const nose = createToonMaterial('#e89aa4');
    applyRimHint(fur, 0.18);
    applyRimHint(point, 0.18);
    this.furMats = [fur];
    this.pointMats = [point];
    this.eyeMats = [eye];

    const torso = this.mesh(new THREE.CapsuleGeometry(0.28, 0.42, 6, 12), fur);
    torso.rotation.z = Math.PI / 2;
    torso.position.set(0, 0.42, 0);
    this.body.add(torso);

    this.head.position.set(0, 0.62, 0.34);
    const skull = this.mesh(new THREE.SphereGeometry(0.22, 16, 12), point);
    this.head.add(skull);
    const earL = this.mesh(new THREE.ConeGeometry(0.08, 0.16, 8), point);
    earL.position.set(-0.12, 0.2, 0);
    const earR = earL.clone();
    earR.position.x = 0.12;
    this.head.add(earL, earR);
    const eyeL = this.mesh(new THREE.SphereGeometry(0.045, 10, 8), eye);
    eyeL.position.set(-0.08, 0.04, 0.18);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.08;
    this.head.add(eyeL, eyeR);
    const noseMesh = this.mesh(new THREE.SphereGeometry(0.03, 8, 6), nose);
    noseMesh.position.set(0, -0.02, 0.21);
    this.head.add(noseMesh);
    this.body.add(this.head);

    this.leftFront.position.set(-0.16, 0.34, 0.18);
    this.rightFront.position.set(0.16, 0.34, 0.18);
    const legGeo = new THREE.CapsuleGeometry(0.06, 0.22, 4, 8);
    this.leftFront.add(this.mesh(legGeo, fur));
    this.rightFront.add(this.mesh(legGeo, fur));
    const backL = this.mesh(legGeo, fur);
    backL.position.set(-0.16, 0.34, -0.22);
    const backR = this.mesh(legGeo, fur);
    backR.position.set(0.16, 0.34, -0.22);
    this.body.add(this.leftFront, this.rightFront, backL, backR);

    this.tail.position.set(0, 0.5, -0.38);
    const tailMesh = this.mesh(new THREE.CapsuleGeometry(0.045, 0.38, 4, 8), point);
    tailMesh.position.z = -0.2;
    this.tail.add(tailMesh);
    this.body.add(this.tail);
  }

  private mesh(geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh {
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = true;
    m.receiveShadow = true;
    addOutline(m, 0.04);
    return m;
  }
}
