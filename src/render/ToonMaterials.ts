import * as THREE from 'three';

/** Hard 2-band ramp → reads closer to flat 2D cel than soft 3D lighting. */
function makeRampTexture(steps = 2): THREE.DataTexture {
  const data = new Uint8Array(steps * 4);
  for (let i = 0; i < steps; i++) {
    // Bias bright: most of the surface stays in the lit band.
    const v = i === 0 ? 95 : 255;
    const o = i * 4;
    data[o] = v;
    data[o + 1] = v;
    data[o + 2] = v;
    data[o + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, steps, 1, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

const sharedRamp = makeRampTexture(2);

export function createToonMaterial(
  color: string,
  options?: { emissive?: string; flat?: boolean },
): THREE.MeshToonMaterial | THREE.MeshBasicMaterial {
  if (options?.flat) {
    return new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
    });
  }
  return new THREE.MeshToonMaterial({
    color: new THREE.Color(color),
    gradientMap: sharedRamp,
    emissive: new THREE.Color(options?.emissive ?? '#000000'),
    emissiveIntensity: options?.emissive ? 0.22 : 0.04,
  });
}

/** Thick ink outline — key to 2D cartoon read. */
export function addOutline(
  mesh: THREE.Mesh,
  thickness = 0.06,
  color = '#1a120e',
): THREE.Mesh {
  const outlineMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color),
    side: THREE.BackSide,
  });
  const outline = new THREE.Mesh(mesh.geometry, outlineMat);
  outline.scale.multiplyScalar(1 + thickness);
  outline.renderOrder = (mesh.renderOrder ?? 0) - 1;
  mesh.add(outline);
  return outline;
}

export function applyRimHint(material: THREE.Material, strength = 0.12): void {
  if (material instanceof THREE.MeshToonMaterial) {
    material.emissive = material.color.clone().multiplyScalar(strength * 0.2);
    material.emissiveIntensity = strength;
  }
}
