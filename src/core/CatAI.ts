import type { CatPose, CatState, LurePose, Vec3 } from './types';

const INTEREST_RADIUS = 2.8;
const TRACK_RADIUS = 2.2;
const SWIPE_HEIGHT = 0.55;
const JUMP_HEIGHT = 0.95;
const CATCH_RADIUS = 0.28;
const HOLD_DURATION = 1.35;
const CROUCH_TIME = 0.28;

function distXZ(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.hypot(dx, dz);
}

function yawToward(from: Vec3, to: Vec3): number {
  return Math.atan2(to.x - from.x, to.z - from.z);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export class CatAI {
  readonly pose: CatPose = {
    // Sit on the daycare mat in front of the first-person camera (face +Z toward player).
    position: { x: 0, y: 0, z: -0.55 },
    yaw: 0,
    lookAt: { x: 0, y: 0.55, z: 1.2 },
    state: 'idle',
    pawSide: 'none',
    holdTimer: 0,
  };

  private crouchTimer = 0;
  private actionTimer = 0;
  private cooldown = 0;

  reset(): void {
    this.pose.position = { x: 0, y: 0, z: -0.55 };
    this.pose.yaw = 0;
    this.pose.state = 'idle';
    this.pose.pawSide = 'none';
    this.pose.holdTimer = 0;
    this.crouchTimer = 0;
    this.actionTimer = 0;
    this.cooldown = 0;
  }

  update(dt: number, lure: LurePose): void {
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.actionTimer = Math.max(0, this.actionTimer - dt);

    if (!lure.active && this.pose.state !== 'catchHold') {
      this.setState('idle');
      this.idleDrift(dt);
      return;
    }

    const cat = this.pose.position;
    const target = lure.position;
    const d = distXZ(cat, target);
    const desiredYaw = yawToward(cat, target);
    this.pose.lookAt = { ...target };

    switch (this.pose.state) {
      case 'idle':
        this.idleDrift(dt);
        if (lure.active && d < INTEREST_RADIUS) {
          this.setState('interested');
        }
        break;

      case 'interested':
        this.pose.yaw = lerpAngle(this.pose.yaw, desiredYaw, 1.8 * dt);
        if (d < TRACK_RADIUS) {
          this.setState('track');
        } else if (d > INTEREST_RADIUS * 1.15) {
          this.setState('idle');
        }
        break;

      case 'track':
        this.follow(dt, target, desiredYaw, 1.35);
        if (this.cooldown <= 0 && target.y > JUMP_HEIGHT && Math.abs(lure.velocity.y) > 0.6) {
          this.setState('crouch');
          this.crouchTimer = CROUCH_TIME;
        } else if (this.cooldown <= 0 && target.y < SWIPE_HEIGHT && d < 0.85) {
          this.setState(target.x < cat.x ? 'swipeL' : 'swipeR');
          this.pose.pawSide = target.x < cat.x ? 'left' : 'right';
          this.actionTimer = 0.45;
        }
        this.tryCatch(lure);
        break;

      case 'crouch':
        this.pose.yaw = lerpAngle(this.pose.yaw, desiredYaw, 3 * dt);
        this.crouchTimer -= dt;
        if (this.crouchTimer <= 0) {
          this.setState('jump');
          this.actionTimer = 0.55;
        }
        break;

      case 'jump': {
        const t = 1 - this.actionTimer / 0.55;
        this.pose.position.y = Math.sin(Math.PI * clamp(t, 0, 1)) * 0.75;
        this.follow(dt, target, desiredYaw, 0.4);
        this.tryCatch(lure);
        if (this.actionTimer <= 0) {
          this.pose.position.y = 0;
          this.cooldown = 0.55;
          this.setState('track');
        }
        break;
      }

      case 'swipeL':
      case 'swipeR':
        this.follow(dt, target, desiredYaw, 0.7);
        this.tryCatch(lure);
        if (this.actionTimer <= 0) {
          this.cooldown = 0.4;
          this.pose.pawSide = 'none';
          this.setState('track');
        }
        break;

      case 'catchHold':
        this.pose.holdTimer -= dt;
        this.pose.position.y = 0;
        if (this.pose.holdTimer <= 0) {
          this.cooldown = 0.8;
          this.pose.pawSide = 'none';
          this.setState(lure.active ? 'track' : 'idle');
        }
        break;
    }
  }

  private tryCatch(lure: LurePose): void {
    if (!lure.active || this.pose.state === 'catchHold') return;
    const pawY =
      this.pose.state === 'jump'
        ? this.pose.position.y + 0.55
        : this.pose.state.startsWith('swipe')
          ? 0.35
          : 0.25;
    const paw: Vec3 = {
      x: this.pose.position.x + Math.sin(this.pose.yaw) * 0.35,
      y: pawY,
      z: this.pose.position.z + Math.cos(this.pose.yaw) * 0.35,
    };
    const dx = paw.x - lure.position.x;
    const dy = paw.y - lure.position.y;
    const dz = paw.z - lure.position.z;
    if (Math.hypot(dx, dy, dz) < CATCH_RADIUS) {
      this.setState('catchHold');
      this.pose.holdTimer = HOLD_DURATION;
      this.pose.pawSide = 'none';
    }
  }

  private follow(dt: number, target: Vec3, desiredYaw: number, speed: number): void {
    this.pose.yaw = lerpAngle(this.pose.yaw, desiredYaw, 3.2 * dt);
    const dx = target.x - this.pose.position.x;
    const dz = target.z - this.pose.position.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.35) {
      const step = Math.min(speed * dt, d - 0.3);
      this.pose.position.x += (dx / d) * step;
      this.pose.position.z += (dz / d) * step;
    }
    this.pose.position.x = clamp(this.pose.position.x, -1.35, 1.35);
    this.pose.position.z = clamp(this.pose.position.z, -2.1, 0.15);
  }

  private idleDrift(dt: number): void {
    this.pose.position.y = 0;
    this.pose.yaw += Math.sin(performance.now() * 0.001) * 0.15 * dt;
    this.pose.lookAt = {
      x: this.pose.position.x + Math.sin(this.pose.yaw),
      y: 0.45,
      z: this.pose.position.z + Math.cos(this.pose.yaw),
    };
  }

  private setState(state: CatState): void {
    if (this.pose.state === state) return;
    this.pose.state = state;
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * clamp(t, 0, 1);
}

export { lerp };
