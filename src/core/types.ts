export type CatState =
  | 'idle'
  | 'interested'
  | 'track'
  | 'crouch'
  | 'jump'
  | 'swipeL'
  | 'swipeR'
  | 'catchHold';

export type BreedId = 'black' | 'white' | 'cheese' | 'ragdoll';

export type ToyId = 'feather-rod';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface BreedDef {
  id: BreedId;
  displayName: string;
  /** Base fur color */
  fur: string;
  /** Point/mask color for ragdoll-style markings */
  point?: string;
  eye: string;
  /** Optional GLB path relative to public/; when missing, procedural cat is used */
  modelPath?: string;
}

export interface ToyDef {
  id: ToyId;
  displayName: string;
  lureColor: string;
  rodColor: string;
  stringColor: string;
  lureRadius: number;
}

export interface HandSample {
  /** Normalized 0..1, origin top-left of camera frame (mirrored optionally) */
  x: number;
  y: number;
  /** Relative depth proxy from palm size (larger = closer) */
  depth: number;
  /** Palm pitch-ish tilt in radians */
  tilt: number;
  confidence: number;
  timestamp: number;
}

export interface LurePose {
  position: Vec3;
  velocity: Vec3;
  active: boolean;
}

export interface CatPose {
  position: Vec3;
  yaw: number;
  lookAt: Vec3;
  state: CatState;
  pawSide: 'left' | 'right' | 'none';
  holdTimer: number;
}
