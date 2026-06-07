const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

async function getConnectedDevices() {
  try {
    const { stdout } = await execAsync('adb devices');
    const lines = stdout.trim().split('\n').slice(1);
    const devices = [];
    for (const line of lines) {
      const match = line.trim().match(/^(\S+)\s+(\S+)/);
      if (match) {
        devices.push({ address: match[1], status: match[2] });
      }
    }
    return devices;
  } catch {
    return [];
  }
}

async function getPackageName(apkPath) {
  try {
    const { stdout } = await execAsync(`aapt dump badging "${apkPath}" 2>/dev/null || true`);
    const match = stdout.match(/package:\s*name='([^']+)'/);
    if (match) return match[1];
    return null;
  } catch {
    return null;
  }
}

async function isDeviceConnected(address) {
  const devices = await getConnectedDevices();
  return devices.some(d => d.address === address && d.status === 'device');
}

module.exports = { getConnectedDevices, getPackageName, isDeviceConnected };