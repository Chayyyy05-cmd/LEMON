import * as THREE from 'three';

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, repeat = false } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat || repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');

  const size = 128;
  const cols = ['#f6ebd8', '#d79067'];
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const base = cols[(x + y) % 2];
      g.fillStyle = base;
      g.fillRect(x * size, y * size, size, size);

      // Subtle ceramic speckle
      for (let i = 0; i < 45; i++) {
        g.fillStyle = (x + y) % 2 === 0 ? 'rgba(180,140,100,0.08)' : 'rgba(255,245,230,0.09)';
        const rx = x * size + Math.random() * size;
        const ry = y * size + Math.random() * size;
        g.fillRect(rx, ry, 3, 3);
      }
    }
  }

  // Grout lines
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

  return finalizeTexture(c, { repeatX: 5, repeatY: 5, repeat: true });
}

export function createWoodTexture(base = '#c4874b', dark = '#9a6130', repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');

  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);

  // Plank stripes + wood grain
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

  return finalizeTexture(c, { repeatX, repeatY, repeat: true });
}

export function createWallTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');

  g.fillStyle = '#fbf3e4';
  g.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 600; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(180,150,115,0.05)' : 'rgba(255,255,255,0.18)';
    g.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
  }

  return finalizeTexture(c, { repeatX: 4, repeatY: 2, repeat: true });
}

export function createChalkboardTexture() {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 384;
  const g = c.getContext('2d');

  // Slate chalkboard background
  const grad = g.createLinearGradient(0, 0, 640, 384);
  grad.addColorStop(0, '#27352e');
  grad.addColorStop(1, '#1d2722');
  g.fillStyle = grad;
  g.fillRect(0, 0, 640, 384);

  // Subtle chalk smudge
  for (let i = 0; i < 120; i++) {
    g.fillStyle = 'rgba(255,255,255,0.015)';
    g.beginPath();
    g.arc(Math.random() * 640, Math.random() * 384, 15 + Math.random() * 35, 0, Math.PI * 2);
    g.fill();
  }

  // Chalk border
  g.strokeStyle = 'rgba(250, 232, 198, 0.55)';
  g.lineWidth = 4;
  g.strokeRect(18, 18, 604, 348);

  // Title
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

  g.fillStyle = 'rgba(248, 250, 252, 0.7)';
  g.font = '16px sans-serif';
  g.textAlign = 'center';
  g.fillText('Tip: Fast service = bigger tips!  •  [R] Recipe Guide', 320, 344);

  return finalizeTexture(c);
}

export function createCardboardTexture(label, stripeColor = '#b45309') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');

  g.fillStyle = '#d2a679';
  g.fillRect(0, 0, 256, 256);

  // Corrugated lines
  g.strokeStyle = 'rgba(110, 72, 38, 0.14)';
  g.lineWidth = 2;
  for (let y = 0; y < 256; y += 8) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(256, y);
    g.stroke();
  }

  // Packing tape top strip
  g.fillStyle = 'rgba(235, 206, 152, 0.85)';
  g.fillRect(102, 0, 52, 256);

  // Colored badge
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

  return finalizeTexture(c);
}

export function createAwningTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');

  const stripes = 12;
  const sw = 512 / stripes;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 === 0 ? '#2b5944' : '#fdf6e7';
    g.fillRect(i * sw, 0, sw + 1, 128);
  }
  // Subtle shadow fold at bottom
  const grad = g.createLinearGradient(0, 80, 0, 128);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.22)');
  g.fillStyle = grad;
  g.fillRect(0, 80, 512, 48);

  return finalizeTexture(c);
}

export function createSignTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');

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

  return finalizeTexture(c);
}

export function createTabletTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const g = c.getContext('2d');

  const grad = g.createLinearGradient(0, 0, 256, 192);
  grad.addColorStop(0, '#1e3a2f');
  grad.addColorStop(1, '#2d5a47');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 192);

  g.fillStyle = '#fef3c7';
  g.font = 'bold 22px sans-serif';
  g.textAlign = 'center';
  g.fillText('CAFE OS', 128, 46);

  // Cards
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
  g.fillText('CLICK OR PRESS [TAB]', 128, 152);

  return finalizeTexture(c);
}
