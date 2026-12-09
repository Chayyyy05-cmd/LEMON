import * as THREE from 'three';
import { createItemMesh } from './models.js';

export class FirstPersonController {
  constructor(camera, canvas, colliders, spawnPoint, { onInteract, onFirstInteraction } = {}) {
    this.camera = camera;
    this.canvas = canvas;
    this.colliders = colliders;
    this.onInteract = onInteract;
    this.onFirstInteraction = onFirstInteraction;

    this.radius = 0.36;
    this.eyeHeight = 1.62;
    this.moveSpeed = 3.6;

    this.position = new THREE.Vector3(spawnPoint.x, this.eyeHeight, spawnPoint.z);
    // Start facing +Z (towards front counter & sunlit storefront)
    this.yaw = Math.PI;
    this.pitch = -0.08;

    this.camera.rotation.order = 'YXZ';
    this.syncCamera();

    // Input state
    this.keys = new Set();
    this.touchMove = { x: 0, y: 0 };
    this.enabled = false;
    this.isPointerLocked = false;
    this.pointerLockBlocked = false;

    // Drag-look state (fallback when pointer lock isn't active)
    this.dragging = false;
    this.activePointerId = null;
    this.lastPtr = { x: 0, y: 0 };
    this.dragDist = 0;
    this.quickTurnRemaining = 0;

    // Viewmodel for held item
    this.heldAnchor = new THREE.Group();
    this.heldAnchor.position.set(0.34, -0.28, -0.56);
    this.camera.add(this.heldAnchor);
    this.heldMesh = null;
    this.heldType = null;
    this.walkBobTime = 0;
    this.pickupPop = 0;

    this._bindEvents();
  }

  _bindEvents() {
    this._onKeyDown = (e) => {
      this.keys.add(e.code);
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onPointerLockChange = () => {
      this.isPointerLocked = document.pointerLockElement === this.canvas;
    };

    this._onPointerLockError = () => {
      this.isPointerLocked = false;
      this.pointerLockBlocked = true;
    };

    this._onMouseMove = (e) => {
      if (!this.enabled || !this.isPointerLocked) return;
      const sens = 0.0022;
      this.yaw -= e.movementX * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * sens, -1.25, 1.25);
    };

    this._onPointerDown = (e) => {
      if (!this.enabled) return;
      if (this.onFirstInteraction) this.onFirstInteraction();

      if (this.isPointerLocked) {
        if (e.button === 0 && this.onInteract) {
          this.onInteract();
        }
        return;
      }

      if (this.dragging) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      this.dragging = true;
      this.activePointerId = e.pointerId;
      this.lastPtr = { x: e.clientX, y: e.clientY };
      this.dragDist = 0;
    };

    this._onPointerMove = (e) => {
      if (!this.enabled || this.isPointerLocked || !this.dragging) return;
      if (e.pointerId !== this.activePointerId) return;

      const dx = e.clientX - this.lastPtr.x;
      const dy = e.clientY - this.lastPtr.y;
      this.lastPtr = { x: e.clientX, y: e.clientY };
      this.dragDist += Math.hypot(dx, dy);

      const sens = e.pointerType === 'touch' ? 0.0058 : 0.0034;
      this.yaw -= dx * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens, -1.25, 1.25);
    };

    this._onPointerUp = (e) => {
      if (!this.enabled) return;
      if (this.isPointerLocked) return;
      if (!this.dragging || e.pointerId !== this.activePointerId) return;

      this.dragging = false;
      this.activePointerId = null;

      // Short tap/click acts as Interact
      if (this.dragDist < 10 && this.onInteract) {
        this.onInteract();
      }
      // On desktop mouse click (non-touch), gently try pointer lock if not blocked
      const isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      if (e.pointerType === 'mouse' && !isCoarse && !this.pointerLockBlocked && !this.isPointerLocked) {
        this.tryPointerLock();
      }
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
    document.addEventListener('pointerlockerror', this._onPointerLockError);
    document.addEventListener('mousemove', this._onMouseMove);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
  }

  tryPointerLock() {
    if (this.pointerLockBlocked || !this.canvas.requestPointerLock) return;
    try {
      const res = this.canvas.requestPointerLock();
      if (res && typeof res.catch === 'function') {
        res.catch(() => {
          this.pointerLockBlocked = true;
        });
      }
    } catch {
      this.pointerLockBlocked = true;
    }
  }

  releasePointerLock() {
    if (document.pointerLockElement === this.canvas && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch {
        // ignore
      }
    }
    this.dragging = false;
    this.activePointerId = null;
    this.keys.clear();
  }

  setEnabled(flag) {
    this.enabled = flag;
    if (!flag) {
      this.releasePointerLock();
      this.touchMove = { x: 0, y: 0 };
    }
  }

  setTouchMove(x, y) {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  triggerQuickTurn() {
    this.quickTurnRemaining += Math.PI;
  }

  setHeldItem(itemType) {
    if (this.heldType === itemType) return;
    this.heldType = itemType;
    while (this.heldAnchor.children.length > 0) {
      this.heldAnchor.remove(this.heldAnchor.children[0]);
    }
    this.heldMesh = null;

    if (itemType) {
      const mesh = createItemMesh(itemType);
      if (itemType.startsWith('box_')) {
        mesh.scale.setScalar(0.85);
        this.heldAnchor.position.set(0.32, -0.35, -0.68);
      } else {
        mesh.scale.setScalar(1.35);
        this.heldAnchor.position.set(0.32, -0.27, -0.54);
      }
      mesh.rotation.y = -0.35;
      this.heldAnchor.add(mesh);
      this.heldMesh = mesh;
      this.pickupPop = 1.0;
    }
  }

  _collides(x, z) {
    const r = this.radius;
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) {
        return true;
      }
    }
    return false;
  }

  update(dt) {
    if (!this.enabled) return;

    // Smooth 180-degree quick-turn (~0.18s)
    if (this.quickTurnRemaining > 0.0001) {
      const step = Math.min(this.quickTurnRemaining, (Math.PI / 0.18) * dt);
      this.yaw += step;
      this.quickTurnRemaining -= step;
    }

    // ArrowLeft / ArrowRight yaw turn fallback
    const turnSpeed = 2.0;
    if (this.keys.has('ArrowLeft')) this.yaw += turnSpeed * dt;
    if (this.keys.has('ArrowRight')) this.yaw -= turnSpeed * dt;

    // Movement input
    let forwardInput = 0;
    let strafeInput = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forwardInput += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forwardInput -= 1;
    if (this.keys.has('KeyD')) strafeInput += 1;
    if (this.keys.has('KeyA')) strafeInput -= 1;

    forwardInput += this.touchMove.y;
    strafeInput += this.touchMove.x;

    const len = Math.hypot(forwardInput, strafeInput);
    let moving = false;
    if (len > 0.05) {
      moving = true;
      const scale = len > 1 ? 1 / len : 1;
      const f = forwardInput * scale;
      const s = strafeInput * scale;

      const sinY = Math.sin(this.yaw);
      const cosY = Math.cos(this.yaw);
      // Forward = (-sinY, -cosY), Right = (cosY, -sinY)
      const vx = (-sinY * f + cosY * s) * this.moveSpeed * dt;
      const vz = (-cosY * f - sinY * s) * this.moveSpeed * dt;

      const nx = this.position.x + vx;
      if (!this._collides(nx, this.position.z)) {
        this.position.x = nx;
      }
      const nz = this.position.z + vz;
      if (!this._collides(this.position.x, nz)) {
        this.position.z = nz;
      }
    }

    // Walk bobbing & pickup spring
    if (moving) {
      this.walkBobTime += dt * 9.5;
    } else {
      this.walkBobTime += dt * 1.5;
    }
    const bobAmp = moving ? 0.022 : 0.003;
    const headBob = Math.sin(this.walkBobTime) * bobAmp;

    if (this.heldMesh) {
      if (this.pickupPop > 0) {
        this.pickupPop = Math.max(0, this.pickupPop - dt * 5.0);
      }
      const popY = Math.sin(this.pickupPop * Math.PI) * 0.06;
      this.heldMesh.position.y = Math.sin(this.walkBobTime * 2) * (moving ? 0.012 : 0.004) + popY;
      this.heldMesh.position.x = Math.cos(this.walkBobTime) * (moving ? 0.01 : 0);
    }

    this.syncCamera(headBob);
  }

  syncCamera(headBob = 0) {
    this.camera.position.set(this.position.x, this.position.y + headBob, this.position.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }
}
