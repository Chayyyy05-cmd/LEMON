import '@babylonjs/core/Collisions/collisionCoordinator';
import '@babylonjs/core/Culling/ray';
import '@babylonjs/core/Layers/effectLayerSceneComponent';
import '@babylonjs/core/Particles/particleSystemComponent';
import '@babylonjs/loaders/glTF';

import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { UniversalCamera } from '@babylonjs/core/Cameras/universalCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';

import { CafeGame } from './game.js';
import { FirstPersonController } from './player.js';
import { GameUI } from './ui.js';
import * as audio from './audio.js';

function boot() {
  const canvas = document.getElementById('game-canvas');
  const uiRoot = document.getElementById('ui-root');

  const engine = new Engine(canvas, true, {
    stencil: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, 1.75));

  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.78, 0.9, 1.0, 1.0);
  scene.fogMode = Scene.FOGMODE_LINEAR;
  scene.fogStart = 14;
  scene.fogEnd = 38;
  scene.fogColor = new Color3(0.78, 0.9, 1.0);

  const computeFovRad = (w, h) => {
    const aspect = w / Math.max(1, h);
    const deg = aspect > 1.6 && h <= 540 ? 68 : 64;
    return (deg * Math.PI) / 180;
  };

  const camera = new UniversalCamera('playerCam', new Vector3(0, 1.62, -1.4), scene);
  camera.minZ = 0.08;
  camera.maxZ = 60;
  camera.fov = computeFovRad(window.innerWidth, window.innerHeight);

  let game = null;
  let player = null;

  const enterLandscapeFullscreen = async (forceEnter = false) => {
    try {
      if (!document.fullscreenElement) {
        const el = document.documentElement;
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        }
      } else if (!forceEnter && document.exitFullscreen) {
        await document.exitFullscreen();
        return;
      }
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock('landscape').catch(() => {});
      }
    } catch {
      // ignore if unsupported (e.g. iOS Safari)
    }
  };

  const ui = new GameUI(uiRoot, {
    onPlay: () => {
      audio.initAudio();
      game.startPlay();
      player.setEnabled(true);
      player.syncCamera();
      const isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      if (isCoarse || window.innerHeight <= 540 || window.innerWidth < 960) {
        if (screen.orientation && screen.orientation.lock) {
          screen.orientation.lock('landscape').catch(() => {});
        }
      } else {
        player.tryPointerLock();
      }
    },
    onToggleTablet: () => {
      if (game.mode === 'playing') {
        game.openTablet();
      } else if (game.mode === 'tablet') {
        game.closeTablet();
      }
    },
    onCloseTablet: () => {
      game.closeTablet();
    },
    onOrderSupply: (packId) => {
      game.orderSupply(packId);
    },
    onBuyUpgrade: (upgradeId) => {
      game.buyUpgrade(upgradeId);
    },
    onNextDay: () => {
      game.startNextDay();
      player.setEnabled(true);
    },
    onToggleMute: () => audio.toggleMute(),
    onInteract: () => {
      audio.initAudio();
      game.interact();
    },
    onQuickTurn: () => {
      if (player) player.triggerQuickTurn();
    },
    onToggleFullscreen: (forceEnter = false) => {
      enterLandscapeFullscreen(forceEnter);
    },
    onTouchMove: (x, y) => {
      player.setTouchMove(x, y);
    },
  });

  game = new CafeGame(scene, camera, ui);
  player = new FirstPersonController(scene, camera, canvas, game.spawnPoint, {
    onInteract: () => game.interact(),
    onFirstInteraction: () => audio.initAudio(),
  });
  game.attachPlayer(player);

  window.addEventListener(
    'keydown',
    (e) => {
      if (game.mode === 'menu') return;

      if (e.code === 'Tab' || e.code === 'KeyB') {
        e.preventDefault();
        if (game.mode === 'playing') {
          game.openTablet();
        } else if (game.mode === 'tablet') {
          game.closeTablet();
        }
        return;
      }

      if (e.code === 'Escape' && game.mode === 'tablet') {
        game.closeTablet();
        return;
      }

      if (e.code === 'KeyE' && game.mode === 'playing') {
        audio.initAudio();
        game.interact();
      } else if (e.code === 'KeyR' && game.mode === 'playing') {
        ui.toggleRecipeCard();
      } else if (e.code === 'KeyM') {
        const muted = audio.toggleMute();
        ui.setMuteIcon(muted);
      }
    },
    { capture: true }
  );

  const handleResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    engine.resize();
    camera.fov = computeFovRad(w, h);
    ui.updateTouchVisibility();
  };
  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', () => {
    setTimeout(handleResize, 80);
  });

  let lastTime = performance.now();
  let menuAngle = 0;

  engine.runRenderLoop(() => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (game.mode === 'menu') {
      menuAngle += dt * 0.22;
      camera.position.set(
        Math.sin(menuAngle) * 1.9,
        1.78,
        -1.2 + Math.cos(menuAngle) * 0.65
      );
      camera.setTarget(new Vector3(0, 1.15, 1.4));
    } else {
      player.update(dt);
    }

    game.update(dt);
    scene.render();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
