import type { CatPose, CatState, LurePose, Vec3 } from './types';

const INTEREST_RADIUS = 2.4;
const TRACK_RADIUS = 1.9;
const SWIPE_HEIGHT = 0.58;
const JUMP_HEIGHT = 0.88;
const CATCH_RADIUS = 0.3;
const SPLAT_CATCH_RADIUS = 0.38;
const HOLD_DURATION = 1.35;
const CROUCH_TIME = 0.32;
const LAUNCH_TIME = 0.22;
const REACH_TIME = 0.28;
const CLASP_TIME = 0.22;
const SWIPE_TIME = 0.42;
const PIN_TIME = 0.35;
const HIDE_DEN: Vec3 = { x: -1.85, y: 0, z: -1.7 };
const MISS_STREAK_TO_HIDE = 3;
const BOREDOM_TIME = 14;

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

function lerpAngle(a: number, b: number, t: number): number {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * clamp(t, 0, 1);
}

export class CatAI {
  readonly pose: CatPose = {
    position: { x: 0, y: 0, z: -0.55 },
    yaw: 0,
    lookAt: { x: 0, y: 0.55, z: 1.2 },
    state: 'idle',
    pawSide: 'none',
    holdTimer: 0,
    splay: 0,
    arch: 0,
    hideAmount: 0,
  };

  private phaseTimer = 0;
  private cooldown = 0;
  private missStreak = 0;
  private boredom = 0;
  private peekTimer = 0;

  reset(): void {
    this.pose.position = { x: 0, y: 0, z: -0.55 };
    this.pose.yaw = 0;
    this.pose.state = 'idle';
    this.pose.pawSide = 'none';
    this.pose.holdTimer = 0;
    this.pose.splay = 0;
    this.pose.arch = 0;
    this.pose.hideAmount = 0;
    this.phaseTimer = 0;
    this.cooldown = 0;
    this.missStreak = 0;
    this.boredom = 0;
    this.peekTimer = 0;
  }

  update(dt: number, lure: LurePose): void {
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.phaseTimer = Math.max(0, this.phaseTimer - dt);

    const hunting =
      this.pose.state !== 'catchHold' &&
      !this.pose.state.startsWith('hide');

    if (!lure.active && hunting) {
      this.boredom += dt;
      this.setState('idle');
      this.idleDrift(dt);
      this.decayAnim(dt);
      if (this.boredom > BOREDOM_TIME) this.beginHide();
      return;
    }

    if (lure.active) this.boredom = Math.max(0, this.boredom - dt * 0.5);

    const cat = this.pose.position;
    const target = lure.position;
    const d = distXZ(cat, target);
    const desiredYaw = yawToward(cat, target);

    if (!this.pose.state.startsWith('hide') || this.pose.state === 'hidePeek') {
      this.pose.lookAt = { ...target };
    }

    switch (this.pose.state) {
      case 'idle':
        this.idleDrift(dt);
        this.decayAnim(dt);
        if (lure.active && d < INTEREST_RADIUS) this.setState('prepLock');
        break;

      case 'prepLock':
        this.pose.yaw = lerpAngle(this.pose.yaw, desiredYaw, 2.2 * dt);
        this.pose.arch = lerp(this.pose.arch, 0.35, 4 * dt);
        this.pose.splay = lerp(this.pose.splay, 0, 5 * dt);
        if (d < TRACK_RADIUS) this.setState('shuffleTrack');
        else if (d > INTEREST_RADIUS * 1.2) this.setState('idle');
        break;

      case 'shuffleTrack':
        this.follow(dt, target, desiredYaw, 1.55);
        this.pose.arch = lerp(this.pose.arch, 0.45, 5 * dt);
        this.pose.splay = lerp(this.pose.splay, 0.1, 4 * dt);
        if (this.cooldown <= 0 && this.shouldJump(lure, d)) {
          this.setState('crouchLoad');
          this.phaseTimer = CROUCH_TIME;
        } else if (this.cooldown <= 0 && target.y < SWIPE_HEIGHT && d < 0.9) {
          const left = target.x < cat.x;
          this.setState(left ? 'swipeOutL' : 'swipeOutR');
          this.pose.pawSide = left ? 'left' : 'right';
          this.phaseTimer = SWIPE_TIME;
        } else if (this.shouldHideFromFatigue()) {
          this.beginHide();
        }
        this.tryCatch(lure, CATCH_RADIUS);
        break;

      case 'swipeOutL':
      case 'swipeOutR': {
        this.follow(dt, target, desiredYaw, 0.85);
        const t = 1 - this.phaseTimer / SWIPE_TIME;
        this.pose.splay = Math.sin(Math.PI * clamp(t, 0, 1));
        this.pose.arch = 0.25;
        const hit = this.tryCatch(lure, CATCH_RADIUS * 1.05);
        if (hit) break;
        if (this.phaseTimer <= 0) {
          // Near miss → brief pin attempt if very close
          if (d < 0.55 && target.y < SWIPE_HEIGHT + 0.15) {
            this.setState('pinUnderPaw');
            this.phaseTimer = PIN_TIME;
          } else {
            this.missStreak += 1;
            this.cooldown = 0.35;
            this.pose.pawSide = 'none';
            this.setState('shuffleTrack');
            if (this.missStreak >= MISS_STREAK_TO_HIDE) this.beginHide();
          }
        }
        break;
      }

      case 'pinUnderPaw': {
        this.pose.yaw = lerpAngle(this.pose.yaw, desiredYaw, 4 * dt);
        this.pose.arch = 0.55;
        this.pose.splay = 0.85;
        const pinned = this.tryCatch(lure, CATCH_RADIUS * 1.15);
        if (!pinned && this.phaseTimer <= 0) {
          this.missStreak += 1;
          this.cooldown = 0.4;
          this.pose.pawSide = 'none';
          this.setState('shuffleTrack');
        }
        break;
      }

      case 'crouchLoad':
        this.pose.yaw = lerpAngle(this.pose.yaw, desiredYaw, 3.5 * dt);
        this.pose.arch = lerp(this.pose.arch, 1, 8 * dt);
        this.pose.splay = 0.15;
        this.pose.position.y = 0;
        if (this.phaseTimer <= 0) {
          this.setState('launchStretch');
          this.phaseTimer = LAUNCH_TIME;
        }
        break;

      case 'launchStretch': {
        const t = 1 - this.phaseTimer / LAUNCH_TIME;
        this.pose.position.y = Math.sin(Math.PI * 0.5 * clamp(t, 0, 1)) * 0.35;
        this.pose.arch = lerp(1, 0.2, t);
        this.pose.splay = lerp(0.2, 0.55, t);
        this.follow(dt, target, desiredYaw, 0.35);
        if (this.phaseTimer <= 0) {
          this.setState('reachSplay');
          this.phaseTimer = REACH_TIME;
        }
        break;
      }

      case 'reachSplay': {
        const t = 1 - this.phaseTimer / REACH_TIME;
        this.pose.position.y = 0.35 + Math.sin(Math.PI * clamp(t, 0, 1)) * 0.55;
        this.pose.splay = 1;
        this.pose.arch = 0.1;
        this.follow(dt, target, desiredYaw, 0.25);
        const hit = this.tryCatch(lure, SPLAT_CATCH_RADIUS);
        if (hit) break;
        if (this.phaseTimer <= 0) {
          this.setState('claspPull');
          this.phaseTimer = CLASP_TIME;
        }
        break;
      }

      case 'claspPull': {
        const t = 1 - this.phaseTimer / CLASP_TIME;
        this.pose.position.y = Math.max(0, 0.55 * (1 - t));
        this.pose.splay = lerp(1, 0.4, t);
        this.pose.arch = 0.35;
        const clasped = this.tryCatch(lure, SPLAT_CATCH_RADIUS);
        if (!clasped && this.phaseTimer <= 0) {
          this.pose.position.y = 0;
          this.missStreak += 1;
          this.cooldown = 0.55;
          this.setState('shuffleTrack');
          if (this.missStreak >= MISS_STREAK_TO_HIDE) this.beginHide();
        }
        break;
      }

      case 'catchHold':
        this.pose.holdTimer -= dt;
        this.pose.position.y = 0;
        this.pose.splay = 0.5;
        this.pose.arch = 0.2;
        this.missStreak = 0;
        if (this.pose.holdTimer <= 0) {
          this.cooldown = 0.75;
          this.pose.pawSide = 'none';
          this.setState(lure.active ? 'shuffleTrack' : 'idle');
        }
        break;

      case 'hideBreak':
        this.pose.lookAt = { ...HIDE_DEN, y: 0.4 };
        this.pose.arch = 0.6;
        this.phaseTimer = Math.max(this.phaseTimer, 0.35);
        if (this.phaseTimer <= 0.01) this.setState('hideCrawl');
        break;

      case 'hideCrawl': {
        const denYaw = yawToward(cat, HIDE_DEN);
        this.follow(dt, HIDE_DEN, denYaw, 1.1);
        this.pose.arch = 0.7;
        this.pose.lookAt = { x: HIDE_DEN.x, y: 0.35, z: HIDE_DEN.z };
        if (distXZ(cat, HIDE_DEN) < 0.35) {
          this.setState('hideEnter');
          this.phaseTimer = 0.7;
        }
        break;
      }

      case 'hideEnter':
        this.pose.hideAmount = lerp(this.pose.hideAmount, 1, 4 * dt);
        this.pose.arch = 0.8;
        if (this.phaseTimer <= 0) {
          this.setState('hidePeek');
          this.peekTimer = 2.2 + Math.random() * 1.5;
        }
        break;

      case 'hidePeek':
        this.pose.hideAmount = lerp(this.pose.hideAmount, 0.72, 3 * dt);
        this.peekTimer -= dt;
        if (lure.active) this.pose.lookAt = { ...target };
        if (lure.active && d < TRACK_RADIUS * 0.9 && this.peekTimer < 1.2) {
          this.setState('hideExit');
          this.phaseTimer = 0.55;
        } else if (this.peekTimer <= 0) {
          this.setState('hideExit');
          this.phaseTimer = 0.55;
        }
        break;

      case 'hideExit':
        this.pose.hideAmount = lerp(this.pose.hideAmount, 0, 5 * dt);
        if (this.phaseTimer <= 0 || this.pose.hideAmount < 0.05) {
          this.pose.hideAmount = 0;
          this.missStreak = 0;
          this.boredom = 0;
          this.setState(lure.active ? 'prepLock' : 'idle');
        }
        break;
    }
  }

  private shouldJump(lure: LurePose, d: number): boolean {
    return (
      lure.position.y > JUMP_HEIGHT &&
      (Math.abs(lure.velocity.y) > 0.55 || lure.position.y > JUMP_HEIGHT + 0.25) &&
      d < 1.35
    );
  }

  private shouldHideFromFatigue(): boolean {
    return this.missStreak >= MISS_STREAK_TO_HIDE || this.boredom > BOREDOM_TIME;
  }

  private beginHide(): void {
    this.setState('hideBreak');
    this.phaseTimer = 0.4;
    this.pose.pawSide = 'none';
    this.pose.splay = 0;
  }

  /** @returns true if transitioned to catchHold */
  private tryCatch(lure: LurePose, radius: number): boolean {
    if (!lure.active || this.pose.state === 'catchHold') return false;

    const jumping =
      this.pose.state === 'launchStretch' ||
      this.pose.state === 'reachSplay' ||
      this.pose.state === 'claspPull';
    const swiping = this.pose.state === 'swipeOutL' || this.pose.state === 'swipeOutR';
    const pinning = this.pose.state === 'pinUnderPaw';

    const reach = jumping ? 0.42 : swiping || pinning ? 0.38 : 0.3;
    const pawY = jumping
      ? this.pose.position.y + 0.45 + this.pose.splay * 0.15
      : swiping || pinning
        ? 0.28 + this.pose.splay * 0.12
        : 0.22;

    const side =
      this.pose.pawSide === 'left' ? -0.12 : this.pose.pawSide === 'right' ? 0.12 : 0;
    const paw: Vec3 = {
      x: this.pose.position.x + Math.sin(this.pose.yaw) * reach + Math.cos(this.pose.yaw) * side,
      y: pawY,
      z: this.pose.position.z + Math.cos(this.pose.yaw) * reach - Math.sin(this.pose.yaw) * side,
    };

    const dx = paw.x - lure.position.x;
    const dy = paw.y - lure.position.y;
    const dz = paw.z - lure.position.z;
    if (Math.hypot(dx, dy, dz) < radius) {
      this.setState('catchHold');
      this.pose.holdTimer = HOLD_DURATION;
      this.pose.position.y = 0;
      return true;
    }
    return false;
  }

  private follow(dt: number, target: Vec3, desiredYaw: number, speed: number): void {
    this.pose.yaw = lerpAngle(this.pose.yaw, desiredYaw, 3.4 * dt);
    const dx = target.x - this.pose.position.x;
    const dz = target.z - this.pose.position.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.32) {
      const step = Math.min(speed * dt, d - 0.28);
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

  private decayAnim(dt: number): void {
    this.pose.splay = lerp(this.pose.splay, 0, 4 * dt);
    this.pose.arch = lerp(this.pose.arch, 0, 3 * dt);
    this.pose.hideAmount = lerp(this.pose.hideAmount, 0, 4 * dt);
  }

  private setState(state: CatState): void {
    if (this.pose.state === state) return;
    this.pose.state = state;
  }
}

export { lerp };
