import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import esbuild from 'esbuild';

const rootDir = path.dirname(new URL(import.meta.url).pathname);
const distDir = path.join(rootDir, 'dist');
fs.mkdirSync(distDir, { recursive: true });

const args = process.argv.slice(2);
let artifactPath = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--artifact' && args[i + 1]) {
    artifactPath = args[i + 1];
    i++;
  }
}

function buildHtml({ jsCode, cssCode, includeManifest }) {
  const manifestLink = includeManifest ? '\n  <link rel="manifest" href="./manifest.json" />' : '';
  return `<!DOCTYPE html>
<!-- BUILD_STATUS: pending -->
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="theme-color" content="#241710" />${manifestLink}
  <title>Sunrise Cafe Simulator 3D — Mobile Landscape Simulator</title>
  <style>${cssCode}</style>
</head>
<body>
  <canvas id="game-canvas"></canvas>
  <div id="ui-root"></div>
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

  // Validate syntax of generated JS bundle
  execFileSync('node', ['--check', bundleOut], { stdio: 'inherit' });

  const jsCode = fs.readFileSync(bundleOut, 'utf8').replace(/<\/script/gi, '<\\/script');
  const cssCode = fs.readFileSync(path.join(rootDir, 'src', 'styles.css'), 'utf8');

  const manifest = {
    name: 'Sunrise Cafe Simulator 3D',
    short_name: 'Sunrise Cafe',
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
    const artifactContent = buildHtml({ jsCode, cssCode, includeManifest: false });
    fs.writeFileSync(artifactPath, artifactContent, 'utf8');
    console.log(`Wrote artifact ${artifactPath} (${(Buffer.byteLength(artifactContent, 'utf8') / 1024).toFixed(1)} KB)`);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
