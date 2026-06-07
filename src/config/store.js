const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.ADB_UTILITY_DATA || path.join(__dirname, '..', '..', 'data');
const DEVICES_FILE = path.join(DATA_DIR, 'devices.json');
const PROJECTS_FILE = path.join(DATA_DIR, 'projects.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJson(file, fallback) {
  ensureDataDir();
  if (!fs.existsSync(file)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  ensureDataDir();
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function migrateDevice(device) {
  return {
    address: device.address,
    name: device.name || device.address,
    connected: !!device.connected,
    status: device.status || 'offline',
    selected: device.selected !== false,
  };
}

function loadDevices() {
  return readJson(DEVICES_FILE, []).map(migrateDevice);
}

function saveDevices(devices) {
  writeJson(DEVICES_FILE, devices);
}

function addDevice(ip, port = 5555, name = '') {
  const devices = loadDevices();
  const address = port === 5555 ? ip : `${ip}:${port}`;
  if (devices.some(d => d.address === address)) return false;
  devices.push({
    address,
    name: name || address,
    connected: false,
    status: 'offline',
    selected: true,
  });
  saveDevices(devices);
  return true;
}

function removeDevice(address) {
  const devices = loadDevices();
  const filtered = devices.filter(d => d.address !== address);
  if (filtered.length === devices.length) return false;
  saveDevices(filtered);
  return true;
}

function updateDevice(address, updates) {
  const devices = loadDevices();
  const device = devices.find(d => d.address === address);
  if (!device) return false;
  Object.assign(device, updates);
  saveDevices(devices);
  return true;
}

function toggleDeviceSelection(address) {
  const devices = loadDevices();
  const device = devices.find(d => d.address === address);
  if (!device) return null;
  device.selected = !device.selected;
  saveDevices(devices);
  return device.selected;
}

function getSelectedDevices() {
  return loadDevices().filter(d => d.selected);
}

function getConnectedSelectedDevices() {
  return loadDevices().filter(d => d.selected && d.connected);
}

function loadProjects() {
  return readJson(PROJECTS_FILE, []);
}

function saveProjects(projects) {
  writeJson(PROJECTS_FILE, projects);
}

function addProject(name, folderPath) {
  const projects = loadProjects();
  const id = Date.now().toString(36);
  projects.push({ id, name, path: folderPath });
  saveProjects(projects);
  return id;
}

function removeProject(id) {
  const projects = loadProjects();
  const filtered = projects.filter(p => p.id !== id);
  if (filtered.length === projects.length) return false;
  saveProjects(filtered);
  const settings = loadSettings();
  if (settings.activeProjectId === id) {
    settings.activeProjectId = filtered[0]?.id || null;
    saveSettings(settings);
  }
  return true;
}

function updateProject(id, updates) {
  const projects = loadProjects();
  const project = projects.find(p => p.id === id);
  if (!project) return false;
  Object.assign(project, updates);
  saveProjects(projects);
  return true;
}

function getActiveProject() {
  const settings = loadSettings();
  const projects = loadProjects();
  if (!settings.activeProjectId) return projects[0] || null;
  return projects.find(p => p.id === settings.activeProjectId) || projects[0] || null;
}

function loadSettings() {
  return readJson(SETTINGS_FILE, {
    activeProjectId: null,
    selectedFlavor: null,
    selectedVariant: null,
    locale: 'en',
  });
}

function saveSettings(settings) {
  writeJson(SETTINGS_FILE, settings);
}

function setActiveProject(id) {
  const settings = loadSettings();
  settings.activeProjectId = id;
  saveSettings(settings);
}

function setSelectedVariant(variant) {
  const settings = loadSettings();
  settings.selectedVariant = variant;
  settings.selectedFlavor = variant;
  saveSettings(settings);
}

function setLocale(locale) {
  const settings = loadSettings();
  settings.locale = locale;
  saveSettings(settings);
}

module.exports = {
  loadDevices,
  saveDevices,
  addDevice,
  removeDevice,
  updateDevice,
  toggleDeviceSelection,
  getSelectedDevices,
  getConnectedSelectedDevices,
  loadProjects,
  saveProjects,
  addProject,
  removeProject,
  updateProject,
  getActiveProject,
  loadSettings,
  saveSettings,
  setActiveProject,
  setSelectedVariant,
  setLocale,
};
