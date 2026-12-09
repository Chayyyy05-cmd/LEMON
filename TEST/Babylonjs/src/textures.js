import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';

function makeTex(scene, name, width, height, drawFn, { uScale = 1, vScale = 1, hasAlpha = false } = {}) {
  const tex = new DynamicTexture(name, { width, height }, scene, true);
  const ctx = tex.getContext();
  drawFn(ctx, width, height);
  tex.update();
  tex.hasAlpha = hasAlpha;
  if (uScale !== 1 || vScale !== 1) {
    tex.wrapU = Texture.WRAP_ADDRESSMODE;
    tex.wrapV = Texture.WRAP_ADDRESSMODE;
    tex.uScale = uScale;
    tex.vScale = vScale;
  }
  tex.anisotropicFilteringLevel = 4;
  return tex;
}

export function createFloorTexture(scene) {
  return makeTex(
    scene,
    'floorTex',
    512,
    512,
    (g) => {
      const size = 128;
      const cols = ['#f6ebd8', '#d79067'];
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          g.fillStyle = cols[(x + y) % 2];
          g.fillRect(x * size, y * size, size, size);
          for (let i = 0; i < 45; i++) {
            g.fillStyle = (x + y) % 2 === 0 ? 'rgba(180,140,100,0.08)' : 'rgba(255,245,230,0.09)';
            g.fillRect(x * size + Math.random() * size, y * size + Math.random() * size, 3, 3);
          }
        }
      }
      g.strokeStyle = 'rgba(120, 92, 70, 0.35)';
      g.lineWidth = 5;
      for (let i = 0; i <= 4; i++) {
        g.beginPath();
        g.moveTo(i * size, 0);
        g.lineTo(i * size, 512);
        g.stroke();
        g.beginPath();
        g.moveTo(0, i * size);
        g.lineTo(512, i * size);
        g.stroke();
      }
    },
    { uScale: 5, vScale: 5 }
  );
}

export function createWoodTexture(scene, name = 'woodTex', base = '#c4874b', dark = '#9a6130', uScale = 1, vScale = 1) {
  return makeTex(
    scene,
    name,
    256,
    256,
    (g) => {
      g.fillStyle = base;
      g.fillRect(0, 0, 256, 256);
      const planks = 4;
      const ph = 256 / planks;
      for (let p = 0; p < planks; p++) {
        const py = p * ph;
        g.fillStyle = p % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
        g.fillRect(0, py, 256, ph);

        g.strokeStyle = dark;
        g.globalAlpha = 0.35;
        for (let i = 0; i < 16; i++) {
          const y = py + Math.random() * ph;
          g.lineWidth = 1 + Math.random() * 2;
          g.beginPath();
          g.moveTo(0, y);
          g.bezierCurveTo(85, y + (Math.random() - 0.5) * 6, 170, y + (Math.random() - 0.5) * 6, 256, y);
          g.stroke();
        }
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(60,32,12,0.28)';
        g.fillRect(0, py, 256, 2);
      }
    },
    { uScale, vScale }
  );
}

export function createWallTexture(scene) {
  return makeTex(
    scene,
    'wallTex',
    256,
    256,
    (g) => {
      g.fillStyle = '#fbf3e4';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 600; i++) {
        g.fillStyle = i % 2 === 0 ? 'rgba(180,150,115,0.05)' : 'rgba(255,255,255,0.18)';
        g.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
      }
    },
    { uScale: 4, vScale: 2 }
  );
}

export function createChalkboardTexture(scene) {
  return makeTex(scene, 'chalkboardTex', 640, 384, (g) => {
    const grad = g.createLinearGradient(0, 0, 640, 384);
    grad.addColorStop(0, '#27352e');
    grad.addColorStop(1, '#1d2722');
    g.fillStyle = grad;
    g.fillRect(0, 0, 640, 384);

    for (let i = 0; i < 120; i++) {
      g.fillStyle = 'rgba(255,255,255,0.015)';
      g.beginPath();
      g.arc(Math.random() * 640, Math.random() * 384, 15 + Math.random() * 35, 0, Math.PI * 2);
      g.fill();
    }

    g.strokeStyle = 'rgba(250, 232, 198, 0.55)';
    g.lineWidth = 4;
    g.strokeRect(18, 18, 604, 348);

    g.fillStyle = '#fde68a';
    g.font = 'bold 34px sans-serif';
    g.textAlign = 'center';
    g.fillText('☕ SUNRISE MENU ☕', 320, 66);

    g.strokeStyle = 'rgba(253, 230, 138, 0.45)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(90, 84);
    g.lineTo(550, 84);
    g.stroke();

    const items = [
      ['Espresso (ร้อน)', '฿55', 'Cup -> Espresso'],
      ['Latte (ลาเต้ร้อน)', '฿75', 'Espresso -> Milk'],
      ['Iced Espresso', '฿65', 'Espresso -> Ice'],
      ['Iced Latte (เย็น)', '฿85', 'Latte -> Ice'],
      ['Warm Croissant', '฿65', 'Pastry -> Oven'],
      ['Matcha Donut', '฿55', 'Ready to Serve!'],
    ];

    g.textAlign = 'left';
    items.forEach(([name, price, hint], idx) => {
      const col = idx < 3 ? 0 : 1;
      const row = idx % 3;
      const x = col === 0 ? 44 : 334;
      const y = 132 + row * 74;

      g.fillStyle = '#f8fafc';
      g.font = 'bold 21px sans-serif';
      g.fillText(name, x, y);

      g.fillStyle = '#fcd34d';
      g.font = 'bold 21px sans-serif';
      g.fillText(price, x + 210, y);

      g.fillStyle = '#a7f3d0';
      g.font = '15px sans-serif';
      g.fillText(hint, x, y + 24);
    });

    g.fillStyle = 'rgba(248, 250, 252, 0.75)';
    g.font = '16px sans-serif';
    g.textAlign = 'center';
    g.fillText('Babylon.js Edition • Fast service = bigger tips!', 320, 344);
  });
}

export function createCardboardTexture(scene, label, stripeColor = '#b45309') {
  return makeTex(scene, `boxTex_${label}`, 256, 256, (g) => {
    g.fillStyle = '#d2a679';
    g.fillRect(0, 0, 256, 256);

    g.strokeStyle = 'rgba(110, 72, 38, 0.14)';
    g.lineWidth = 2;
    for (let y = 0; y < 256; y += 8) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(256, y);
      g.stroke();
    }

    g.fillStyle = 'rgba(235, 206, 152, 0.85)';
    g.fillRect(102, 0, 52, 256);

    g.fillStyle = '#fffaf0';
    g.fillRect(28, 78, 200, 100);
    g.strokeStyle = stripeColor;
    g.lineWidth = 6;
    g.strokeRect(28, 78, 200, 100);

    g.fillStyle = stripeColor;
    g.font = 'bold 28px sans-serif';
    g.textAlign = 'center';
    g.fillText(label, 128, 134);

    g.fillStyle = '#574232';
    g.font = 'bold 14px sans-serif';
    g.fillText('FRESH SUPPLY', 128, 162);
  });
}

export function createAwningTexture(scene) {
  return makeTex(scene, 'awningTex', 512, 128, (g) => {
    const stripes = 12;
    const sw = 512 / stripes;
    for (let i = 0; i < stripes; i++) {
      g.fillStyle = i % 2 === 0 ? '#2b5944' : '#fdf6e7';
      g.fillRect(i * sw, 0, sw + 1, 128);
    }
    const grad = g.createLinearGradient(0, 80, 0, 128);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.22)');
    g.fillStyle = grad;
    g.fillRect(0, 80, 512, 48);
  });
}

export function createSignTexture(scene) {
  return makeTex(scene, 'signTex', 512, 128, (g) => {
    g.fillStyle = '#4a2e1d';
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#f59e0b';
    g.lineWidth = 6;
    g.strokeRect(8, 8, 496, 112);

    g.fillStyle = '#fef3c7';
    g.font = 'bold 42px sans-serif';
    g.textAlign = 'center';
    g.fillText('SUNRISE CAFE', 256, 70);

    g.fillStyle = '#fcd34d';
    g.font = 'bold 18px sans-serif';
    g.fillText('ARTISAN COFFEE & BAKERY', 256, 102);
  });
}

export function createTabletTexture(scene) {
  return makeTex(scene, 'tabletTex', 256, 192, (g) => {
    const grad = g.createLinearGradient(0, 0, 256, 192);
    grad.addColorStop(0, '#1e3a2f');
    grad.addColorStop(1, '#2d5a47');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 192);

    g.fillStyle = '#fef3c7';
    g.font = 'bold 20px sans-serif';
    g.textAlign = 'center';
    g.fillText('CAFE OS • BABYLON', 128, 46);

    g.fillStyle = '#fbbf24';
    g.fillRect(24, 70, 96, 46);
    g.fillStyle = '#34d399';
    g.fillRect(136, 70, 96, 46);
    g.fillStyle = '#f8fafc';
    g.fillRect(24, 128, 208, 38);

    g.fillStyle = '#1f2937';
    g.font = 'bold 14px sans-serif';
    g.fillText('RESTOCK', 72, 98);
    g.fillText('UPGRADE', 184, 98);
    g.fillText('TAP OR PRESS [B]', 128, 152);
  });
}

export function createParticleDotTexture(scene) {
  return makeTex(
    scene,
    'particleDotTex',
    64,
    64,
    (g) => {
      g.clearRect(0, 0, 64, 64);
      const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.45, 'rgba(255,255,255,0.85)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
    },
    { hasAlpha: true }
  );
}
