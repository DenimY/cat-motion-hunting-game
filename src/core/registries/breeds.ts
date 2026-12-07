import type { BreedDef, BreedId } from '../types';

/**
 * Breed registry — add new entries (and optional GLB) without touching AI/render core.
 * Shared skeleton / procedural mesh + albedo/tint swap is the extension path.
 */
const BREEDS: Record<BreedId, BreedDef> = {
  black: {
    id: 'black',
    displayName: '블랙',
    fur: '#1a1514',
    eye: '#f0c94d',
  },
  white: {
    id: 'white',
    displayName: '화이트',
    fur: '#f4f0ea',
    eye: '#6bb7d6',
  },
  cheese: {
    id: 'cheese',
    displayName: '치즈',
    fur: '#e0a045',
    eye: '#4f8f3a',
  },
  ragdoll: {
    id: 'ragdoll',
    displayName: '렉돌',
    fur: '#f0ebe4',
    point: '#4a3428',
    eye: '#7ec8e8',
  },
};

export function listBreeds(): BreedDef[] {
  return Object.values(BREEDS);
}

export function getBreed(id: BreedId): BreedDef {
  const breed = BREEDS[id];
  if (!breed) {
    throw new Error(`Unknown breed: ${id}`);
  }
  return breed;
}

export function registerBreed(def: BreedDef): void {
  BREEDS[def.id] = def;
}
