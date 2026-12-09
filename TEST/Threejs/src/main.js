import * as THREE from 'three';
import { CafeGame } from './game.js';
import { FirstPersonController } from './player.js';
import { GameUI } from './ui.js';
import * as audio from './audio.js';

function boot() {
  const canvas = document.getElementById('game-canvas');
  const uiRoot = document.getElementById('ui-root');

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xc8e7ff);
  scene.fog = new THREE.Fog(0xc8e7ff, 14, 38);

  const computeFov = (w, h) => {
    const aspect = w / Math.max(1, h);
    return aspect > 1.6 && h <= 540 ? 68 : 64;
  };

  const camera = new THREE.PerspectiveCamera(
    computeFov(window.innerWidth, window.innerHeight),
    window.innerWidth / Math.max(1, window.innerHeight),
    0.08,
    60
  );
  scene.add(camera);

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
  player = new FirstPersonController(camera, canvas, game.colliders, game.spawnPoint, {
    onInteract: () => game.interact(),
    onFirstInteraction: () => audio.initAudio(),
  });
  game.attachPlayer(player);

  window.addEventListener('keydown', (e) => {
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
  }, { capture: true });

  const handleResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.fov = computeFov(w, h);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    ui.updateTouchVisibility();
  };
  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', () => {
    setTimeout(handleResize, 80);
  });

  let lastTime = performance.now();
  let menuAngle = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (game.mode === 'menu') {
      menuAngle += dt * 0.22;
      camera.position.set(
        Math.sin(menuAngle) * 1.9,
        1.78,
        -1.2 + Math.cos(menuAngle) * 0.65
      );
      camera.lookAt(0, 1.15, 1.4);
    } else {
      player.update(dt);
    }

    game.update(dt);
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
