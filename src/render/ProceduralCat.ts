import * as THREE from 'three';
import type { BreedDef, CatPose } from '../core/types';
import { addOutline, applyRimHint, createToonMaterial } from './ToonMaterials';

/**
 * Temporary procedural cartoon cat used until a licensed GLB is dropped in.
 * Reads fine-grained CatAI states + splay/arch/hideAmount for hunting poses.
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
  private furMats: THREE.MeshToonMaterial[] = [];
  private pointMats: THREE.MeshToonMaterial[] = [];
  private eyeMats: THREE.MeshToonMaterial[] = [];
  private phase = 0;

  constructor(breed: BreedDef) {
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
    this.root.visible = pose.hideAmount < 0.98;
    this.root.scale.setScalar(THREE.MathUtils.lerp(1, 0.55, pose.hideAmount));

    const localLook = this.root.worldToLocal(
      new THREE.Vector3(pose.lookAt.x, pose.lookAt.y, pose.lookAt.z),
    );
    const headYaw = Math.atan2(localLook.x, localLook.z);
    const headPitch = -Math.atan2(localLook.y - 0.45, Math.hypot(localLook.x, localLook.z));
    this.head.rotation.y = THREE.MathUtils.clamp(headYaw, -0.75, 0.75);
    this.head.rotation.x = THREE.MathUtils.clamp(headPitch, -0.5, 0.4);

    const breathe = Math.sin(this.phase * 2.2) * 0.02;
    this.body.scale.y = 1 + breathe;
    this.body.rotation.x = pose.arch * 0.35;
    this.body.position.y = pose.arch > 0.5 ? -0.06 * pose.arch : 0;

    const splay = pose.splay;
    this.leftPaw.scale.setScalar(1 + splay * 0.55);
    this.rightPaw.scale.setScalar(1 + splay * 0.55);

    this.leftFront.rotation.set(0, 0, 0);
    this.rightFront.rotation.set(0, 0, 0);
    this.tail.rotation.set(0.2 + Math.sin(this.phase * 1.5) * 0.2, 0, 0);

    switch (pose.state) {
      case 'idle':
        break;
      case 'prepLock':
      case 'shuffleTrack':
        this.tail.rotation.x = 0.45 + Math.sin(this.phase * 5) * 0.3;
        break;
      case 'swipeOutL':
        this.leftFront.rotation.x = -0.4 - splay * 1.1;
        this.leftFront.rotation.z = 0.25 + splay * 0.55;
        this.leftFront.rotation.y = -splay * 0.35;
        break;
      case 'swipeOutR':
        this.rightFront.rotation.x = -0.4 - splay * 1.1;
        this.rightFront.rotation.z = -0.25 - splay * 0.55;
        this.rightFront.rotation.y = splay * 0.35;
        break;
      case 'pinUnderPaw':
        this.leftFront.rotation.x = -0.95;
        this.rightFront.rotation.x = -0.95;
        break;
      case 'crouchLoad':
        this.tail.rotation.x = 0.85;
        break;
      case 'launchStretch':
      case 'reachSplay':
        this.leftFront.rotation.x = -0.7 - splay * 0.7;
        this.rightFront.rotation.x = -0.7 - splay * 0.7;
        this.leftFront.rotation.z = 0.2 + splay * 0.45;
        this.rightFront.rotation.z = -0.2 - splay * 0.45;
        this.tail.rotation.x = -0.15;
        break;
      case 'claspPull':
      case 'catchHold':
        this.leftFront.rotation.x = -0.85;
        this.rightFront.rotation.x = -0.85;
        this.leftFront.rotation.z = 0.15;
        this.rightFront.rotation.z = -0.15;
        this.tail.rotation.x = 0.15 + Math.sin(this.phase * 7) * 0.12;
        break;
      case 'hideBreak':
      case 'hideCrawl':
      case 'hideEnter':
      case 'hidePeek':
      case 'hideExit':
        this.body.rotation.x = 0.35 + pose.arch * 0.15;
        this.tail.rotation.x = 0.6;
        break;
      default:
        break;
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
    this.head.add(this.mesh(new THREE.SphereGeometry(0.22, 16, 12), point));
    const earL = this.mesh(new THREE.ConeGeometry(0.08, 0.16, 8), point);
    earL.position.set(-0.12, 0.2, 0);
    const earR = earL.clone();
    earR.position.x = 0.12;
    this.head.add(earL, earR);
    const eyeL = this.mesh(new THREE.SphereGeometry(0.05, 10, 8), eye);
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
    const legGeo = new THREE.CapsuleGeometry(0.06, 0.18, 4, 8);
    this.leftFront.add(this.mesh(legGeo, fur));
    this.rightFront.add(this.mesh(legGeo, fur));

    this.leftPaw = this.mesh(new THREE.SphereGeometry(0.07, 10, 8), fur);
    this.leftPaw.position.set(0, -0.16, 0.04);
    this.rightPaw = this.mesh(new THREE.SphereGeometry(0.07, 10, 8), fur);
    this.rightPaw.position.set(0, -0.16, 0.04);
    this.leftFront.add(this.leftPaw);
    this.rightFront.add(this.rightPaw);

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
