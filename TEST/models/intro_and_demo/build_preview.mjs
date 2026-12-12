import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const esbuild = require('../../Babylonjs/node_modules/esbuild/lib/main.js');

const here = path.dirname(new URL(import.meta.url).pathname);
const babylonNodeModules = path.resolve(here, '../../Babylonjs/node_modules');
const glbPath = path.join(here, 'espresso_machine_pro.glb');

const args = process.argv.slice(2);
let artifactPath = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--artifact' && args[i + 1]) {
    artifactPath = args[i + 1];
    i++;
  }
}

const viewerSrc = `
import '@babylonjs/core/Culling/ray';
import '@babylonjs/core/Layers/effectLayerSceneComponent';
import '@babylonjs/loaders/glTF';

import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { GlowLayer } from '@babylonjs/core/Layers/glowLayer';
import { RawCubeTexture } from '@babylonjs/core/Materials/Textures/rawCubeTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Constants } from '@babylonjs/core/Engines/constants';
import { ImportMeshAsync } from '@babylonjs/core/Loading/sceneLoader';

function fillFace(size, topRGB, botRGB) {
  const buf = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const t = y / (size - 1);
    const r = Math.round(topRGB[0] + (botRGB[0] - topRGB[0]) * t);
    const g = Math.round(topRGB[1] + (botRGB[1] - topRGB[1]) * t);
    const b = Math.round(topRGB[2] + (botRGB[2] - topRGB[2]) * t);
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      buf[idx] = r; buf[idx + 1] = g; buf[idx + 2] = b; buf[idx + 3] = 255;
    }
  }
  return buf;
}

async function boot() {
  const canvas = document.getElementById('viewer-canvas');
  const engine = new Engine(canvas, true, { antialias: true, powerPreference: 'high-performance' });
  engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, 1.75));

  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.95, 0.93, 0.9, 1);

  const size = 32;
  const envTex = new RawCubeTexture(
    scene,
    [
      fillFace(size, [246, 236, 218], [168, 152, 134]),
      fillFace(size, [246, 236, 218], [168, 152, 134]),
      fillFace(size, [255, 250, 238], [252, 242, 222]),
      fillFace(size, [182, 132, 96], [148, 102, 72]),
      fillFace(size, [234, 246, 255], [202, 218, 228]),
      fillFace(size, [238, 226, 206], [156, 144, 128]),
    ],
    size, Constants.TEXTUREFORMAT_RGBA, Constants.TEXTURETYPE_UNSIGNED_BYTE, true, false, Texture.TRILINEAR_SAMPLINGMODE
  );
  envTex.gammaSpace = true;
  scene.environmentTexture = envTex;
  scene.environmentIntensity = 1.05;

  const camera = new ArcRotateCamera('orbitCam', Math.PI * 0.68, 1.12, 1.28, new Vector3(0, 0.34, 0.04), scene);
  camera.minZ = 0.05;
  camera.wheelDeltaPercentage = 0.02;
  camera.lowerRadiusLimit = 0.65;
  camera.upperRadiusLimit = 2.8;
  camera.upperBetaLimit = Math.PI * 0.49;
  camera.attachControl(canvas, true);

  const hemi = new HemisphericLight('hemi', new Vector3(0, 1, 0), scene);
  hemi.intensity = 0.85;
  const key = new DirectionalLight('key', new Vector3(-0.4, -0.8, -0.7), scene);
  key.position = new Vector3(2, 4, 3);
  key.intensity = 1.3;

  const glow = new GlowLayer('glow', scene, { blurKernelSize: 24 });
  glow.intensity = 0.45;

  const disc = MeshBuilder.CreateDisc('stage', { radius: 0.65, tessellation: 48 }, scene);
  disc.rotation.x = Math.PI / 2;
  const discMat = new StandardMaterial('stageMat', scene);
  discMat.diffuseColor = Color3.FromHexString('#e7dfd3');
  discMat.specularColor = new Color3(0.08, 0.08, 0.08);
  disc.material = discMat;

  const res = await ImportMeshAsync(window.__GLB_DATA_URI__, scene, { pluginExtension: '.glb' });
  let totalTris = 0;
  let meshCount = 0;
  let ledMat = null;
  const allMats = [];

  res.meshes.forEach((m) => {
    const v = m.getTotalIndices();
    if (v > 0) {
      totalTris += Math.round(v / 3);
      meshCount += 1;
    }
    if (m.material) {
      if ('environmentIntensity' in m.material) m.material.environmentIntensity = 1.15;
      allMats.push(m.material);
    }
    if (m.name === 'led_status' || m.name.endsWith('led_status')) {
      ledMat = m.material;
    }
  });

  document.getElementById('stat-tris').textContent = totalTris.toLocaleString() + ' tris';
  document.getElementById('stat-meshes').textContent = meshCount + ' meshes';

  let autoRotate = true;
  let wireframe = false;

  const btnRotate = document.getElementById('btn-rotate');
  const btnWire = document.getElementById('btn-wire');

  btnRotate.addEventListener('click', () => {
    autoRotate = !autoRotate;
    btnRotate.classList.toggle('active', autoRotate);
  });

  btnWire.addEventListener('click', () => {
    wireframe = !wireframe;
    btnWire.classList.toggle('active', wireframe);
    allMats.forEach((mat) => { mat.wireframe = wireframe; });
  });

  document.querySelectorAll('[data-led]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-led]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      if (!ledMat) return;
      const col = Color3.FromHexString(btn.dataset.led);
      if ('albedoColor' in ledMat) ledMat.albedoColor = col;
      else ledMat.diffuseColor = col;
      ledMat.emissiveColor = col;
    });
  });

  window.addEventListener('resize', () => engine.resize());

  engine.runRenderLoop(() => {
    if (autoRotate) camera.alpha += 0.005;
    scene.render();
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
`;

async function run() {
  const glbBytes = fs.readFileSync(glbPath);
  const glbKb = (glbBytes.length / 1024).toFixed(1);
  const glbDataUri = `data:model/gltf-binary;base64,${glbBytes.toString('base64')}`;

  const tmpEntry = path.join(here, '.tmp_preview_entry.mjs');
  const tmpOut = path.join(here, '.tmp_preview_bundle.js');
  fs.writeFileSync(tmpEntry, viewerSrc, 'utf8');

  try {
    await esbuild.build({
      entryPoints: [tmpEntry],
      bundle: true,
      minify: true,
      format: 'iife',
      target: 'es2020',
      nodePaths: [babylonNodeModules],
      outfile: tmpOut,
    });
    execFileSync('node', ['--check', tmpOut], { stdio: 'inherit' });
    const jsCode = fs.readFileSync(tmpOut, 'utf8').replace(/<\/script/gi, '<\\/script');

    const html = `<!DOCTYPE html>
<!-- BUILD_STATUS: pending -->
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>3D Model Viewer — espresso_machine_pro.glb (Babylon.js)</title>
  <style>
    * { box-sizing: border-box; user-select: none; }
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; font-family: system-ui, -apple-system, 'Noto Sans Thai', sans-serif; background: #f2ede6; color: #241710; }
    #viewer-canvas { width: 100%; height: 100%; display: block; touch-action: none; cursor: grab; }
    #viewer-canvas:active { cursor: grabbing; }
    .topbar {
      position: fixed; top: 12px; left: 12px; right: 12px;
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px;
      pointer-events: none;
    }
    .title-card, .stats-bar, .toolbar {
      pointer-events: auto; background: rgba(255, 250, 242, 0.92); backdrop-filter: blur(8px);
      border: 1px solid #d8c3a5; border-radius: 14px; padding: 8px 14px;
      box-shadow: 0 8px 20px rgba(36, 23, 16, 0.12);
    }
    .title-card b { font-size: 14px; display: block; }
    .title-card small { font-size: 11px; color: #6b4e38; }
    .stats-bar { display: flex; gap: 10px; flex-wrap: wrap; font-size: 12px; font-weight: 700; color: #4a3525; }
    .toolbar {
      position: fixed; bottom: 14px; left: 50%; transform: translateX(-50%);
      display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; padding: 8px 10px;
      max-width: 94vw;
    }
    button {
      border: 1px solid #d6bfa2; background: #fff; color: #241710;
      padding: 6px 11px; border-radius: 10px; font-size: 12px; font-weight: 700; cursor: pointer;
    }
    button.active { background: #2b5944; color: #fff; border-color: #2b5944; }
  </style>
</head>
<body>
  <canvas id="viewer-canvas"></canvas>
  <div class="topbar">
    <div class="title-card">
      <b>☕ espresso_machine_pro.glb</b>
      <small>หมุนดู 360° • ซูมเข้า-ออก • พรีวิวบน Babylon.js 9 PBR</small>
    </div>
    <div class="stats-bar">
      <span id="stat-tris">...</span>
      <span>•</span>
      <span id="stat-meshes">...</span>
      <span>•</span>
      <span>${glbKb} KB</span>
      <span>•</span>
      <span>0.74 × 0.69 × 0.58 m</span>
    </div>
  </div>
  <div class="toolbar">
    <button id="btn-rotate" class="active">↻ หมุนอัตโนมัติ</button>
    <button id="btn-wire">🕸️ Wireframe</button>
    <button data-led="#22c55e" class="active">🟢 Idle</button>
    <button data-led="#f59e0b">🟠 Brewing</button>
    <button data-led="#38bdf8">🔵 Ready</button>
  </div>
  <script>window.__GLB_DATA_URI__=${JSON.stringify(glbDataUri)};</script>
  <script>${jsCode}</script>
</body>
</html>
`;

    if (artifactPath) {
      fs.mkdirSync(path.dirname(artifactPath), { recursive: true });
      fs.writeFileSync(artifactPath, html, 'utf8');
      console.log(`Built preview artifact ${artifactPath} (${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)} KB)`);
    } else {
      const localOut = path.join(here, 'demo_espresso_preview.html');
      fs.writeFileSync(localOut, html, 'utf8');
      console.log(`Built ${localOut}`);
    }
  } finally {
    if (fs.existsSync(tmpEntry)) fs.unlinkSync(tmpEntry);
    if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
