import type { ToyDef, ToyId } from '../types';

/**
 * Toy registry — first toy is feather fishing rod; add laser/mouse later via this map.
 */
const TOYS: Record<ToyId, ToyDef> = {
  'feather-rod': {
    id: 'feather-rod',
    displayName: '낚시대 (깃털)',
    lureColor: '#e85d4c',
    rodColor: '#8b5a2b',
    stringColor: '#d9cbb8',
    lureRadius: 0.12,
  },
};

export function listToys(): ToyDef[] {
  return Object.values(TOYS);
}

export function getToy(id: ToyId): ToyDef {
  const toy = TOYS[id];
  if (!toy) {
    throw new Error(`Unknown toy: ${id}`);
  }
  return toy;
}

export function registerToy(def: ToyDef): void {
  TOYS[def.id] = def;
}
