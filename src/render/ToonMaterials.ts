import * as THREE from 'three';

function makeRampTexture(steps = 3): THREE.DataTexture {
  const data = new Uint8Array(steps * 4);
  for (let i = 0; i < steps; i++) {
    const v = Math.round((i / (steps - 1)) * 255);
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

const sharedRamp = makeRampTexture(4);

export function createToonMaterial(color: string, options?: { emissive?: string }): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color: new THREE.Color(color),
    gradientMap: sharedRamp,
    emissive: new THREE.Color(options?.emissive ?? '#000000'),
    emissiveIntensity: options?.emissive ? 0.15 : 0,
  });
}

/** Inverted-hull outline mesh for cartoon silhouettes. */
export function addOutline(
  mesh: THREE.Mesh,
  thickness = 0.035,
  color = '#1a120e',
): THREE.Mesh {
  const outlineMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color),
    side: THREE.BackSide,
  });
  const outline = new THREE.Mesh(mesh.geometry, outlineMat);
  outline.scale.multiplyScalar(1 + thickness);
  outline.renderOrder = mesh.renderOrder - 1;
  mesh.add(outline);
  return outline;
}

export function applyRimHint(material: THREE.MeshToonMaterial, strength = 0.2): void {
  // MeshToonMaterial has no built-in rim; approximate with soft emissive lift.
  material.emissive = material.color.clone().multiplyScalar(strength * 0.25);
  material.emissiveIntensity = strength;
}
