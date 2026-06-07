const fs = require('fs');
const path = require('path');
const os = require('os');
const { getFlavorVariants, findAndroidModule, getGradleRoot, getApplicationId } = require('../src/gradle/project');

function createTempProject(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'adbtest-'));
  for (const [rel, content] of Object.entries(files)) {
    const fullPath = path.join(dir, rel);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, content);
  }
  return dir;
}

describe('gradle/project', () => {
  describe('findAndroidModule', () => {
    test('finds app/build.gradle', () => {
      const dir = createTempProject({ 'app/build.gradle': '' });
      expect(findAndroidModule(dir)).toBe(path.join(dir, 'app'));
    });

    test('finds app/build.gradle.kts', () => {
      const dir = createTempProject({ 'app/build.gradle.kts': '' });
      expect(findAndroidModule(dir)).toBe(path.join(dir, 'app'));
    });

    test('finds build.gradle at root', () => {
      const dir = createTempProject({ 'build.gradle': '' });
      expect(findAndroidModule(dir)).toBe(dir);
    });

    test('returns null if no gradle file found', () => {
      const dir = createTempProject({ 'readme.txt': '' });
      expect(findAndroidModule(dir)).toBeNull();
    });
  });

  describe('getFlavorVariants - Groovy DSL', () => {
    test('parses single dimension flavors', () => {
      const dir = createTempProject({
        'app/build.gradle': `
android {
    flavorDimensions 'tier'
    productFlavors {
        free {
            dimension 'tier'
        }
        pro {
            dimension 'tier'
        }
    }
}
`,
      });
      const result = getFlavorVariants(dir);
      expect(result.dimensions).toEqual(['tier']);
      expect(result.flavors).toHaveLength(2);
      expect(result.flavors[0]).toEqual({ name: 'free', dimension: 'tier' });
      expect(result.flavors[1]).toEqual({ name: 'pro', dimension: 'tier' });
    });

    test('parses multiple dimensions', () => {
      const dir = createTempProject({
        'app/build.gradle': `
android {
    flavorDimensions 'tier', 'env'
    productFlavors {
        free { dimension 'tier' }
        pro { dimension 'tier' }
        staging { dimension 'env' }
        production { dimension 'env' }
    }
}
`,
      });
      const result = getFlavorVariants(dir);
      expect(result.dimensions).toEqual(['tier', 'env']);
      expect(result.flavors).toHaveLength(4);
      expect(result.variants).toHaveLength(4);
    });

    test('computes cartesian product of dimensions', () => {
      const dir = createTempProject({
        'app/build.gradle': `
android {
    flavorDimensions 'tier', 'env'
    productFlavors {
        free { dimension 'tier' }
        pro { dimension 'tier' }
        staging { dimension 'env' }
        production { dimension 'env' }
    }
}
`,
      });
      const result = getFlavorVariants(dir);
      const labels = result.variants.map(v => v.label);
      expect(labels).toContain('free / staging (Release)');
      expect(labels).toContain('free / production (Release)');
      expect(labels).toContain('pro / staging (Release)');
      expect(labels).toContain('pro / production (Release)');
    });

    test('returns default release variant when no flavors', () => {
      const dir = createTempProject({
        'app/build.gradle': `android { }`,
      });
      const result = getFlavorVariants(dir);
      expect(result.dimensions).toEqual(['default']);
      expect(result.variants).toHaveLength(1);
      expect(result.variants[0].name).toBe('release');
    });
  });

  describe('getFlavorVariants - Kotlin DSL', () => {
    test('parses create() syntax with dimension =', () => {
      const dir = createTempProject({
        'app/build.gradle.kts': `
android {
    flavorDimensions += listOf("version", "device")
    productFlavors {
        create("neoRed") {
            dimension = "version"
        }
        create("bnii") {
            dimension = "version"
        }
        create("tv") {
            dimension = "device"
        }
        create("mobile") {
            dimension = "device"
        }
    }
}
`,
      });
      const result = getFlavorVariants(dir);
      expect(result.dimensions).toEqual(['version', 'device']);
      expect(result.flavors).toHaveLength(4);
      expect(result.variants).toHaveLength(4);
      const labels = result.variants.map(v => v.label);
      expect(labels).toContain('neoRed / tv (Release)');
      expect(labels).toContain('neoRed / mobile (Release)');
      expect(labels).toContain('bnii / tv (Release)');
      expect(labels).toContain('bnii / mobile (Release)');
    });

    test('parses flavorDimensions with array syntax', () => {
      const dir = createTempProject({
        'app/build.gradle.kts': `
android {
    flavorDimensions += listOf("auth")
    productFlavors {
        create("mac") { dimension = "auth" }
        create("code") { dimension = "auth" }
    }
}
`,
      });
      const result = getFlavorVariants(dir);
      expect(result.dimensions).toEqual(['auth']);
      expect(result.flavors).toHaveLength(2);
    });
  });

  describe('getGradleRoot', () => {
    test('returns project path if gradlew exists', () => {
      const dir = createTempProject({ 'gradlew': '' });
      expect(getGradleRoot(dir)).toBe(dir);
    });

    test('returns android subfolder if gradlew exists there', () => {
      const dir = createTempProject({ 'android/gradlew': '' });
      expect(getGradleRoot(dir)).toBe(path.join(dir, 'android'));
    });

    test('returns project path as fallback', () => {
      const dir = createTempProject({ 'readme.txt': '' });
      expect(getGradleRoot(dir)).toBe(dir);
    });
  });

  describe('getApplicationId', () => {
    test('extracts applicationId from Groovy', () => {
      const dir = createTempProject({
        'app/build.gradle': `android { applicationId "com.example.app" }`,
      });
      expect(getApplicationId(dir)).toBe('com.example.app');
    });

    test('extracts applicationId from Kotlin', () => {
      const dir = createTempProject({
        'app/build.gradle.kts': `android { applicationId = "com.example.app" }`,
      });
      expect(getApplicationId(dir)).toBe('com.example.app');
    });

    test('falls back to namespace', () => {
      const dir = createTempProject({
        'app/build.gradle.kts': `android { namespace = "com.example.app" }`,
      });
      expect(getApplicationId(dir)).toBe('com.example.app');
    });

    test('returns null if no gradle file', () => {
      const dir = createTempProject({ 'readme.txt': '' });
      expect(getApplicationId(dir)).toBeNull();
    });
  });
});
