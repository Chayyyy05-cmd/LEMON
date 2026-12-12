import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const defaultRootDir = path.dirname(new URL(import.meta.url).pathname);

function assertValidGlb(buf, label) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) {
    throw new Error(`Invalid GLB buffer from ${label}: too small (${buf?.length || 0} bytes)`);
  }
  const magic = buf.subarray(0, 4).toString('utf8');
  if (magic !== 'glTF') {
    throw new Error(`Invalid GLB magic header from ${label}: expected "glTF", got ${JSON.stringify(magic)}`);
  }
}

async function fetchViaRawHttp(repo, ref, sourcePath) {
  const url = `https://raw.githubusercontent.com/${repo}/${ref}/${sourcePath}`;
  const headers = { 'User-Agent': 'LEMON-sync-models/1.0' };
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const resp = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} for ${url}`);
  }
  const buf = Buffer.from(await resp.arrayBuffer());
  assertValidGlb(buf, url);
  return { buf, method: 'raw.githubusercontent.com' };
}

function fetchViaGhApi(repo, ref, sourcePath) {
  const encodedRef = encodeURIComponent(ref);
  const rawMeta = execFileSync(
    'gh',
    ['api', `repos/${repo}/contents/${sourcePath}?ref=${encodedRef}`],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }
  );
  const meta = JSON.parse(rawMeta);
  let b64 = meta.content;
  if (!b64 && meta.sha) {
    b64 = execFileSync(
      'gh',
      ['api', `repos/${repo}/git/blobs/${meta.sha}`, '--jq', '.content'],
      { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }
    );
  }
  if (!b64) {
    throw new Error(`gh api returned empty content for ${repo}:${sourcePath}@${ref}`);
  }
  const buf = Buffer.from(b64.replace(/\s+/g, ''), 'base64');
  assertValidGlb(buf, `gh-api:${repo}/${sourcePath}@${ref}`);
  return { buf, method: 'gh-api' };
}

function fetchViaLocalFallback(rootDir, sourcePath, targetPath) {
  const candidates = [
    { file: path.resolve('/home/antigravity/models', sourcePath), method: 'local-models-repo' },
    { file: path.resolve(rootDir, targetPath), method: 'local-backup' },
  ];
  for (const c of candidates) {
    if (fs.existsSync(c.file)) {
      const buf = fs.readFileSync(c.file);
      assertValidGlb(buf, c.file);
      return { buf, method: c.method, sourceFile: c.file };
    }
  }
  throw new Error(`No local fallback found for ${sourcePath}`);
}

export async function syncModels({ rootDir = defaultRootDir, destDir = null } = {}) {
  const manifestPath = path.join(rootDir, 'models.json');
  if (!fs.existsSync(manifestPath)) {
    console.log('[sync-models] No models.json found, skipping remote model sync.');
    return [];
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const repo = manifest.repository || 'Chayyyy05-cmd/models';
  const ref = manifest.ref || 'main';
  const assets = manifest.assets || [];

  const results = [];
  for (const asset of assets) {
    let fetched = null;
    const errors = [];

    try {
      fetched = await fetchViaRawHttp(repo, ref, asset.source);
    } catch (err) {
      errors.push(`raw: ${err.message}`);
    }

    if (!fetched) {
      try {
        fetched = fetchViaGhApi(repo, ref, asset.source);
      } catch (err) {
        errors.push(`gh-api: ${err.message}`);
      }
    }

    if (!fetched) {
      try {
        fetched = fetchViaLocalFallback(rootDir, asset.source, asset.target);
      } catch (err) {
        errors.push(`fallback: ${err.message}`);
      }
    }

    if (!fetched) {
      throw new Error(`Failed to sync model "${asset.id}" (${asset.source}): ${errors.join(' | ')}`);
    }

    const repoOutPath = path.join(rootDir, asset.target);
    if (!fetched.sourceFile || path.resolve(fetched.sourceFile) !== path.resolve(repoOutPath)) {
      fs.mkdirSync(path.dirname(repoOutPath), { recursive: true });
      fs.writeFileSync(repoOutPath, fetched.buf);
    }

    if (destDir && path.resolve(destDir) !== path.resolve(rootDir)) {
      const extraOutPath = path.join(destDir, asset.target);
      fs.mkdirSync(path.dirname(extraOutPath), { recursive: true });
      fs.writeFileSync(extraOutPath, fetched.buf);
    }

    const kb = (fetched.buf.length / 1024).toFixed(1);
    console.log(`[sync-models] ${asset.id}: copied via ${fetched.method} (${repo}@${ref}) -> ${asset.target} (${kb} KB, magic=glTF)`);
    results.push({ id: asset.id, target: asset.target, method: fetched.method, bytes: fetched.buf.length });
  }

  return results;
}

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isCli) {
  const args = process.argv.slice(2);
  let destDir = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--dest' && args[i + 1]) {
      destDir = path.resolve(defaultRootDir, args[i + 1]);
      i++;
    }
  }
  syncModels({ rootDir: defaultRootDir, destDir }).catch((err) => {
    console.error('[sync-models] ERROR:', err.message);
    process.exit(1);
  });
}
