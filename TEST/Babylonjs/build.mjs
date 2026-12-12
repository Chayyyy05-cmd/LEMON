import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import esbuild from 'esbuild';
import { syncModels } from './sync-models.mjs';

const rootDir = path.dirname(new URL(import.meta.url).pathname);
const distDir = path.join(rootDir, 'dist');
const assetsDir = path.join(rootDir, 'assets');
fs.mkdirSync(distDir, { recursive: true });

const args = process.argv.slice(2);
let artifactPath = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--artifact' && args[i + 1]) {
    artifactPath = args[i + 1];
    i++;
  }
}

function collectEmbeddedModels(dir, baseDir, map = {}) {
  if (!fs.existsSync(dir)) return map;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectEmbeddedModels(full, baseDir, map);
    } else if (entry.name.toLowerCase().endsWith('.glb')) {
      const rel = './' + path.relative(baseDir, full).replace(/\\/g, '/');
      const b64 = fs.readFileSync(full).toString('base64');
      map[rel] = `data:model/gltf-binary;base64,${b64}`;
    }
  }
  return map;
}

function copyAssetsToDist() {
  if (!fs.existsSync(assetsDir)) return;
  const destAssets = path.join(distDir, 'assets');
  fs.rmSync(destAssets, { recursive: true, force: true });
  fs.cpSync(assetsDir, destAssets, { recursive: true });
}

function buildHtml({ jsCode, cssCode, includeManifest, embeddedModelsJson = null }) {
  const manifestLink = includeManifest ? '\n  <link rel="manifest" href="./manifest.json" />' : '';
  const embedScript = embeddedModelsJson
    ? `\n  <script>window.__EMBEDDED_MODELS__=${embeddedModelsJson};</script>`
    : '';
  return `<!DOCTYPE html>
<!-- BUILD_STATUS: pending -->
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="theme-color" content="#241710" />${manifestLink}
  <title>Sunrise Cafe Simulator 3D — Babylon.js Mobile Landscape</title>
  <style>${cssCode}</style>
</head>
<body>
  <canvas id="game-canvas"></canvas>
  <div id="ui-root"></div>${embedScript}
  <script>${jsCode}</script>
</body>
</html>
`;
}

async function run() {
  const bundleOut = path.join(distDir, 'bundle.js');
  await esbuild.build({
    entryPoints: [path.join(rootDir, 'src', 'main.js')],
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'es2020',
    outfile: bundleOut,
  });

  execFileSync('node', ['--check', bundleOut], { stdio: 'inherit' });

  copyAssetsToDist();
  await syncModels({ rootDir, destDir: distDir });

  const jsCode = fs.readFileSync(bundleOut, 'utf8').replace(/<\/script/gi, '<\\/script');
  const cssCode = fs.readFileSync(path.join(rootDir, 'src', 'styles.css'), 'utf8');

  const manifest = {
    name: 'Sunrise Cafe Simulator 3D (Babylon.js)',
    short_name: 'Sunrise Cafe BJS',
    start_url: './index.html',
    display: 'fullscreen',
    orientation: 'landscape',
    background_color: '#241710',
    theme_color: '#241710',
  };
  fs.writeFileSync(path.join(distDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  const distHtml = path.join(distDir, 'index.html');
  const distContent = buildHtml({ jsCode, cssCode, includeManifest: true });
  fs.writeFileSync(distHtml, distContent, 'utf8');
  const kb = (Buffer.byteLength(distContent, 'utf8') / 1024).toFixed(1);
  console.log(`Built ${distHtml} (${kb} KB)`);

  if (artifactPath) {
    fs.mkdirSync(path.dirname(artifactPath), { recursive: true });
    const embeddedMap = collectEmbeddedModels(path.join(distDir, 'assets'), distDir);
    const embeddedModelsJson = JSON.stringify(embeddedMap).replace(/<\/script/gi, '<\\/script');
    const artifactContent = buildHtml({ jsCode, cssCode, includeManifest: false, embeddedModelsJson });
    fs.writeFileSync(artifactPath, artifactContent, 'utf8');
    console.log(`Wrote artifact ${artifactPath} (${(Buffer.byteLength(artifactContent, 'utf8') / 1024).toFixed(1)} KB)`);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
