const fs = require('fs');
const path = require('path');
const os = require('os');

describe('store', () => {
  let tmpDir;
  let store;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'storetest-'));
    process.env.ADB_UTILITY_DATA = tmpDir;
    jest.resetModules();
    store = require('../src/config/store');
  });

  afterEach(() => {
    delete process.env.ADB_UTILITY_DATA;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  describe('loadDevices / addDevice / removeDevice', () => {
    test('starts with empty devices', () => {
      expect(store.loadDevices()).toEqual([]);
    });

    test('adds a device', () => {
      const ok = store.addDevice('192.168.1.1', 5555, 'My Phone');
      expect(ok).toBe(true);
      const devices = store.loadDevices();
      expect(devices).toHaveLength(1);
      expect(devices[0].address).toBe('192.168.1.1');
      expect(devices[0].name).toBe('My Phone');
      expect(devices[0].selected).toBe(true);
    });

    test('adds device with custom port', () => {
      store.addDevice('192.168.1.1', 5556, 'Device');
      const devices = store.loadDevices();
      expect(devices[0].address).toBe('192.168.1.1:5556');
    });

    test('rejects duplicate device', () => {
      store.addDevice('192.168.1.1', 5555, 'Phone');
      const ok = store.addDevice('192.168.1.1', 5555, 'Phone 2');
      expect(ok).toBe(false);
      expect(store.loadDevices()).toHaveLength(1);
    });

    test('removes a device', () => {
      store.addDevice('192.168.1.1', 5555, 'Phone');
      store.addDevice('192.168.1.2', 5555, 'Tablet');
      store.removeDevice('192.168.1.1');
      const devices = store.loadDevices();
      expect(devices).toHaveLength(1);
      expect(devices[0].address).toBe('192.168.1.2');
    });
  });

  describe('updateDevice', () => {
    test('updates device fields', () => {
      store.addDevice('192.168.1.1', 5555, 'Phone');
      store.updateDevice('192.168.1.1', { connected: true, status: 'device' });
      const devices = store.loadDevices();
      expect(devices[0].connected).toBe(true);
      expect(devices[0].status).toBe('device');
    });
  });

  describe('toggleDeviceSelection', () => {
    test('toggles selected flag', () => {
      store.addDevice('192.168.1.1', 5555, 'Phone');
      expect(store.loadDevices()[0].selected).toBe(true);
      store.toggleDeviceSelection('192.168.1.1');
      expect(store.loadDevices()[0].selected).toBe(false);
      store.toggleDeviceSelection('192.168.1.1');
      expect(store.loadDevices()[0].selected).toBe(true);
    });
  });

  describe('getSelectedDevices', () => {
    test('returns only selected devices', () => {
      store.addDevice('192.168.1.1', 5555, 'Phone');
      store.addDevice('192.168.1.2', 5555, 'Tablet');
      store.toggleDeviceSelection('192.168.1.2');
      const selected = store.getSelectedDevices();
      expect(selected).toHaveLength(1);
      expect(selected[0].name).toBe('Phone');
    });
  });

  describe('projects', () => {
    test('adds a project', () => {
      const id = store.addProject('MyApp', '/path/to/app');
      expect(typeof id).toBe('string');
      const projects = store.loadProjects();
      expect(projects).toHaveLength(1);
      expect(projects[0].name).toBe('MyApp');
      expect(projects[0].path).toBe('/path/to/app');
    });

    test('removes a project', () => {
      const id1 = store.addProject('App1', '/path1');
      const id2 = store.addProject('App2', '/path2');
      store.removeProject(id1);
      const remaining = store.loadProjects();
      expect(remaining).toHaveLength(1);
      expect(remaining[0].name).toBe('App2');
    });
  });

  describe('settings', () => {
    test('loads default settings', () => {
      const settings = store.loadSettings();
      expect(settings.activeProjectId).toBeNull();
      expect(settings.selectedVariant).toBeNull();
      expect(settings.locale).toBe('en');
    });

    test('saves and loads locale', () => {
      store.setLocale('pt');
      expect(store.loadSettings().locale).toBe('pt');
    });

    test('saves and loads selected variant', () => {
      store.setSelectedVariant('neoRedMacAddressTvRelease');
      expect(store.loadSettings().selectedVariant).toBe('neoRedMacAddressTvRelease');
    });
  });
});
