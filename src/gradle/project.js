const fs = require('fs');
const path = require('path');
const { exec, spawn } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

function findAndroidModule(projectPath) {
  const candidates = [
    path.join(projectPath, 'app'),
    path.join(projectPath, 'android', 'app'),
    projectPath,
  ];
  for (const dir of candidates) {
    const gradle = path.join(dir, 'build.gradle');
    const gradleKts = path.join(dir, 'build.gradle.kts');
    if (fs.existsSync(gradle) || fs.existsSync(gradleKts)) {
      return dir;
    }
  }
  return null;
}

function readGradleFile(modulePath) {
  const gradle = path.join(modulePath, 'build.gradle');
  const gradleKts = path.join(modulePath, 'build.gradle.kts');
  if (fs.existsSync(gradle)) return fs.readFileSync(gradle, 'utf8');
  if (fs.existsSync(gradleKts)) return fs.readFileSync(gradleKts, 'utf8');
  return '';
}

function parseFlavorDimensions(content) {
  const match = content.match(/flavorDimensions\s*(?:\+=)?\s*(listOf\s*\([^\)]*\)|\[[^\]]+\]|[^{]+)/);
  if (!match) return ['default'];
  const raw = match[1];
  if (raw.startsWith('[') || raw.startsWith('listOf')) {
    return [...raw.matchAll(/["']([^"']+)["']/g)].map(m => m[1]);
  }
  const quoted = [...raw.matchAll(/["']([^"']+)["']/g)].map(m => m[1]);
  if (quoted.length) return quoted;
  return [raw.replace(/["']/g, '').trim()];
}

function parseProductFlavors(content) {
  const flavors = [];
  const startMatch = content.match(/productFlavors\s*\{/);
  if (!startMatch) return flavors;

  const startIdx = startMatch.index + startMatch[0].length;
  let depth = 1;
  let endIdx = startIdx;
  for (let i = startIdx; i < content.length && depth > 0; i++) {
    if (content[i] === '{') depth++;
    if (content[i] === '}') depth--;
    if (depth === 0) endIdx = i;
  }
  const block = content.substring(startIdx, endIdx);

  let flavorChunks = block.split(/\n\s*(?=create\s*\(\s*["'][^"']+["']\s*\)\s*\{)/);
  if (flavorChunks.length <= 1) {
    flavorChunks = block.split(/\n\s*(?=[a-zA-Z_][a-zA-Z0-9_]*\s*\{)/);
  }
  for (const chunk of flavorChunks) {
    const nameMatch = chunk.match(/^(?:create\s*\(\s*["'])?([a-zA-Z_][a-zA-Z0-9_]*)(?:["']\s*\)\s*\{|\s*\{)/);
    if (!nameMatch) continue;
    const name = nameMatch[1];
    const dimMatch = chunk.match(/dimension\s*=\s*["']([^"']+)["']/) || chunk.match(/dimension\s+["']([^"']+)["']/);
    flavors.push({ name, dimension: dimMatch ? dimMatch[1] : 'default' });
  }
  return flavors;
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function buildVariantName(flavorParts, buildType = 'release') {
  const flavorSegment = flavorParts.map(capitalize).join('');
  return `${flavorSegment}${capitalize(buildType)}`;
}

function getFlavorVariants(projectPath) {
  const modulePath = findAndroidModule(projectPath);
  if (!modulePath) {
    return { dimensions: [], variants: [], modulePath: null };
  }

  const content = readGradleFile(modulePath);
  const dimensions = parseFlavorDimensions(content);
  const flavors = parseProductFlavors(content);

  if (flavors.length === 0) {
    return {
      dimensions: ['default'],
      variants: [{ name: 'release', flavors: {}, label: 'Release' }],
      modulePath,
    };
  }

  const byDimension = {};
  for (const dim of dimensions) {
    byDimension[dim] = flavors.filter(f => f.dimension === dim);
  }

  const dimKeys = dimensions.filter(d => byDimension[d]?.length);
  const combos = [];

  function combine(idx, current) {
    if (idx >= dimKeys.length) {
      const parts = dimKeys.map(d => current[d]);
      const variantName = buildVariantName(parts, 'release');
      combos.push({
        name: variantName,
        flavors: { ...current },
        label: parts.join(' / ') + ' (Release)',
      });
      return;
    }
    const dim = dimKeys[idx];
    for (const flavor of byDimension[dim]) {
      combine(idx + 1, { ...current, [dim]: flavor.name });
    }
  }
  combine(0, {});

  return { dimensions, variants: combos, modulePath, flavors };
}

function getGradleRoot(projectPath) {
  if (fs.existsSync(path.join(projectPath, 'gradlew'))) return projectPath;
  const android = path.join(projectPath, 'android');
  if (fs.existsSync(path.join(android, 'gradlew'))) return android;
  return projectPath;
}

async function buildReleaseApk(projectPath, variantName, onLog) {
  const root = getGradleRoot(projectPath);
  const gradlew = path.join(root, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
  if (!fs.existsSync(gradlew)) {
    throw new Error('gradlew nao encontrado no projeto');
  }

  const task = `assemble${variantName.charAt(0).toUpperCase() + variantName.slice(1)}`;
  onLog?.(`Executando: ${task}`);

  await new Promise((resolve, reject) => {
    const child = spawn('./gradlew', [task], {
      cwd: root,
      shell: true,
      env: { ...process.env },
    });

    child.stdout.on('data', (data) => {
      const lines = data.toString().split('\n').filter(l => l.trim());
      for (const line of lines) onLog?.(line);
    });

    child.stderr.on('data', (data) => {
      const lines = data.toString().split('\n').filter(l => l.trim());
      for (const line of lines) onLog?.(line);
    });

    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Gradle falhou com codigo ${code}`));
    });

    child.on('error', (err) => {
      reject(new Error(`Erro ao executar gradlew: ${err.message}`));
    });
  });

  const apkPath = findBuiltApk(root, variantName);
  if (!apkPath) {
    throw new Error('APK nao encontrado apos build. Verifique o variant no Gradle.');
  }
  return apkPath;
}

function findBuiltApk(root, variantName) {
  const outputsDir = path.join(root, 'app', 'build', 'outputs', 'apk');
  const altOutputs = path.join(root, 'android', 'app', 'build', 'outputs', 'apk');

  for (const base of [outputsDir, altOutputs]) {
    if (!fs.existsSync(base)) continue;
    const found = searchApk(base, variantName);
    if (found) return found;
  }

  const moduleDirs = [
    path.join(root, 'app', 'build', 'outputs'),
    path.join(root, 'android', 'app', 'build', 'outputs'),
  ];
  for (const dir of moduleDirs) {
    if (!fs.existsSync(dir)) continue;
    const apk = findNewestApk(dir);
    if (apk) return apk;
  }
  return null;
}

function searchApk(dir, variantName) {
  const lower = variantName.toLowerCase();
  const isDebug = lower.includes('debug');
  const buildType = isDebug ? 'debug' : 'release';
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name.toLowerCase().includes(lower.replace(buildType, '')) || entry.name.toLowerCase() === buildType) {
        const apk = findNewestApk(full);
        if (apk) return apk;
      }
      const nested = searchApk(full, variantName);
      if (nested) return nested;
    } else if (entry.name.endsWith('.apk') && entry.name.toLowerCase().includes(buildType)) {
      return full;
    }
  }
  return null;
}

function findNewestApk(dir) {
  let newest = null;
  let newestTime = 0;
  function walk(d) {
    if (!fs.existsSync(d)) return;
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.apk')) {
        const stat = fs.statSync(full);
        if (stat.mtimeMs > newestTime) {
          newestTime = stat.mtimeMs;
          newest = full;
        }
      }
    }
  }
  walk(dir);
  return newest;
}

function getApplicationId(projectPath) {
  const modulePath = findAndroidModule(projectPath);
  if (!modulePath) return null;
  const content = readGradleFile(modulePath);
  const match = content.match(/applicationId\s*=\s*["']([^"']+)["']/) || content.match(/applicationId\s+["']([^"']+)["']/);
  if (match) return match[1];
  const ns = content.match(/namespace\s*=\s*["']([^"']+)["']/) || content.match(/namespace\s+["']([^"']+)["']/);
  return ns ? ns[1] : null;
}

module.exports = {
  findAndroidModule,
  getFlavorVariants,
  buildReleaseApk,
  getApplicationId,
  getGradleRoot,
  findBuiltApk,
};
