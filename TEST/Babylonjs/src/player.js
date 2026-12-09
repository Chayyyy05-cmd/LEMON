import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Axis } from '@babylonjs/core/Maths/math.axis';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { createItemMesh } from './models.js';

export class FirstPersonController {
  constructor(scene, camera, canvas, spawnPoint, { onInteract, onFirstInteraction } = {}) {
    this.scene = scene;
    this.camera = camera;
    this.canvas = canvas;
    this.onInteract = onInteract;
    this.onFirstInteraction = onFirstInteraction;

    this.eyeHeight = 1.62;
    this.moveSpeed = 3.6;

    // Invisible collision body driven by Babylon native moveWithCollisions
    this.playerBody = MeshBuilder.CreateBox('playerBody', { width: 0.7, height: 1.64, depth: 0.7 }, scene);
    this.playerBody.isVisible = false;
    this.playerBody.isPickable = false;
    this.playerBody.checkCollisions = true;
    this.playerBody.ellipsoid = new Vector3(0.36, 0.82, 0.36);
    this.playerBody.position.set(spawnPoint.x, 0.85, spawnPoint.z);

    // Start facing +Z (towards front counter & sunlit storefront)
    this.yaw = 0;
    this.pitch = 0.08;
    this.syncCamera();

    // Input state
    this.keys = new Set();
    this.touchMove = { x: 0, y: 0 };
    this.enabled = false;
    this.isPointerLocked = false;
    this.pointerLockBlocked = false;

    // Multi-touch drag-look state
    this.dragging = false;
    this.activePointerId = null;
    this.lastPtr = { x: 0, y: 0 };
    this.dragDist = 0;
    this.quickTurnRemaining = 0;

    // First-person held viewmodel (+Z forward in Babylon left-handed space)
    this.heldAnchor = new TransformNode('heldAnchor', scene);
    this.heldAnchor.parent = this.camera;
    this.heldAnchor.position.set(0.32, -0.27, 0.54);
    this.heldMesh = null;
    this.heldType = null;
    this.walkBobTime = 0;
    this.pickupPop = 0;

    this._fwdVec = new Vector3();
    this._rightVec = new Vector3();
    this._moveVec = new Vector3();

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
      this.yaw += e.movementX * sens;
      this.pitch = Math.max(-1.2, Math.min(1.2, this.pitch + e.movementY * sens));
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
      this.yaw += dx * sens;
      this.pitch = Math.max(-1.2, Math.min(1.2, this.pitch + dy * sens));
    };

    this._onPointerUp = (e) => {
      if (!this.enabled) return;
      if (this.isPointerLocked) return;
      if (!this.dragging || e.pointerId !== this.activePointerId) return;

      this.dragging = false;
      this.activePointerId = null;

      if (this.dragDist < 10 && this.onInteract) {
        this.onInteract();
      }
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
    if (this.heldMesh) {
      this.heldMesh.dispose(false, true);
      this.heldMesh = null;
    }

    if (itemType) {
      const mesh = createItemMesh(this.scene, itemType, { pickable: false });
      if (itemType.startsWith('box_')) {
        mesh.scaling.setAll(0.85);
        this.heldAnchor.position.set(0.32, -0.35, 0.68);
      } else {
        mesh.scaling.setAll(1.35);
        this.heldAnchor.position.set(0.32, -0.27, 0.54);
      }
      mesh.rotation.y = 0.35;
      mesh.parent = this.heldAnchor;
      this.heldMesh = mesh;
      this.pickupPop = 1.0;
    }
  }

  update(dt) {
    if (!this.enabled) return;

    if (this.quickTurnRemaining > 0.0001) {
      const step = Math.min(this.quickTurnRemaining, (Math.PI / 0.18) * dt);
      this.yaw += step;
      this.quickTurnRemaining -= step;
    }

    const turnSpeed = 2.0;
    if (this.keys.has('ArrowLeft')) this.yaw -= turnSpeed * dt;
    if (this.keys.has('ArrowRight')) this.yaw += turnSpeed * dt;

    let forwardInput = 0;
    let strafeInput = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forwardInput += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forwardInput -= 1;
    if (this.keys.has('KeyD')) strafeInput += 1;
    if (this.keys.has('KeyA')) strafeInput -= 1;

    forwardInput += this.touchMove.y;
    strafeInput += this.touchMove.x;

    // Sync rotation before reading camera basis directions
    this.camera.rotation.set(this.pitch, this.yaw, 0);

    const len = Math.hypot(forwardInput, strafeInput);
    let moving = false;
    if (len > 0.05) {
      moving = true;
      const scale = len > 1 ? 1 / len : 1;
      const f = forwardInput * scale;
      const s = strafeInput * scale;

      this.camera.getDirectionToRef(Axis.Z, this._fwdVec);
      this._fwdVec.y = 0;
      this._fwdVec.normalize();

      this.camera.getDirectionToRef(Axis.X, this._rightVec);
      this._rightVec.y = 0;
      this._rightVec.normalize();

      this._moveVec.set(
        (this._fwdVec.x * f + this._rightVec.x * s) * this.moveSpeed * dt,
        0,
        (this._fwdVec.z * f + this._rightVec.z * s) * this.moveSpeed * dt
      );
      this.playerBody.moveWithCollisions(this._moveVec);
      this.playerBody.position.y = 0.85;
    }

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
    this.camera.position.set(
      this.playerBody.position.x,
      this.eyeHeight + headBob,
      this.playerBody.position.z
    );
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }
}
