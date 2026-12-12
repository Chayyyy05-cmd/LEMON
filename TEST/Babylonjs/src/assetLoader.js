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
      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = 255;
    }
  }
  return buf;
}

export function setupProceduralStudioEnv(scene) {
  const size = 32;
  // Face order: +X, -X, +Y, -Y, +Z, -Z
  const faces = [
    fillFace(size, [246, 236, 218], [168, 152, 134]), // +X wall
    fillFace(size, [246, 236, 218], [168, 152, 134]), // -X wall
    fillFace(size, [255, 250, 238], [252, 242, 222]), // +Y bright sunlit ceiling
    fillFace(size, [182, 132, 96], [148, 102, 72]),   // -Y warm terracotta floor bounce
    fillFace(size, [234, 246, 255], [202, 218, 228]), // +Z sunny storefront window
    fillFace(size, [238, 226, 206], [156, 144, 128]), // -Z back bar wall
  ];

  const envTex = new RawCubeTexture(
    scene,
    faces,
    size,
    Constants.TEXTUREFORMAT_RGBA,
    Constants.TEXTURETYPE_UNSIGNED_BYTE,
    true,
    false,
    Texture.TRILINEAR_SAMPLINGMODE
  );
  envTex.gammaSpace = true;
  scene.environmentTexture = envTex;
  scene.environmentIntensity = 0.95;
  return envTex;
}

export async function loadGlbModel(scene, relUrl) {
  const embedded = typeof window !== 'undefined' && window.__EMBEDDED_MODELS__
    ? window.__EMBEDDED_MODELS__[relUrl]
    : null;
  const source = embedded || relUrl;

  const res = await ImportMeshAsync(source, scene, { pluginExtension: '.glb' });
  const root = res.meshes[0];

  res.meshes.forEach((m) => {
    if (m.material && 'environmentIntensity' in m.material) {
      m.material.environmentIntensity = 1.15;
    }
  });

  return { root, meshes: res.meshes };
}
