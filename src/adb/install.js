const { exec } = require('child_process');
const { promisify } = require('util');
const { connect } = require('./connection');
const { getPackageName, isDeviceConnected } = require('./devices');

const execAsync = promisify(exec);

async function installApkOnDevice(address, apkPath, options = {}) {
  const { downgrade = false, reinstall = false, uninstallFirst = false, packageName = null } = options;
  const logs = [];

  function log(msg) {
    logs.push({ address, message: msg, time: new Date() });
  }

  log(`Conectando em ${address}...`);
  const connResult = await connect(address);
  if (!connResult.success) {
    log(`Falha ao conectar: ${connResult.message}`);
    return { success: false, logs, address };
  }

  const connected = await isDeviceConnected(address);
  if (!connected) {
    log(`Dispositivo ${address} nao respondeu`);
    return { success: false, logs, address };
  }

  if (uninstallFirst && packageName) {
    log(`Desinstalando ${packageName}...`);
    try {
      await execAsync(`adb -s ${address} uninstall ${packageName}`);
      log(`Desinstalado com sucesso`);
    } catch (err) {
      log(`Aviso: desinstalacao falhou (pode nao existir): ${err.message.split('\n')[0]}`);
    }
  }

  let flags = '';
  if (reinstall) flags += ' -r';
  if (downgrade) flags += ' -d';

  log(`Instalando APK em ${address}${downgrade ? ' (downgrade permitido)' : ''}...`);
  try {
    const { stdout, stderr } = await execAsync(`adb -s ${address} install${flags} "${apkPath}"`, { timeout: 120000 });
    const output = (stdout + stderr).trim();
    if (output.includes('Success')) {
      log(`Instalacao concluida com sucesso!`);
      return { success: true, logs, address };
    } else {
      log(`Instalacao falhou: ${output.split('\n').pop()}`);
      return { success: false, logs, address };
    }
  } catch (err) {
    const errLines = (err.stdout || '') + (err.stderr || '');
    if (errLines.includes('INSTALL_FAILED_VERSION_DOWNGRADE')) {
      log(`Erro: Versao downgrade. Use opcao downgrade ou desinstalar primeiro.`);
    } else if (errLines.includes('INSTALL_PARSE_FAILED_NO_CERTIFICATES') || errLines.includes('INSTALL_FAILED_INVALID_APK')) {
      log(`Erro: Assinatura invalida. Tente desinstalar primeiro.`);
    } else if (errLines.includes('INSTALL_FAILED_UPDATE_INCOMPATIBLE')) {
      log(`Erro: Assinatura diferente. Desinstale o app primeiro.`);
    } else {
      log(`Erro: ${errLines.split('\n').pop() || err.message}`);
    }
    return { success: false, logs, address };
  }
}

async function installApkOnAll(addresses, apkPath, options = {}) {
  let pkgName = options.packageName;
  if (!pkgName && options.uninstallFirst) {
    pkgName = await getPackageName(apkPath);
  }
  if (pkgName) {
    options.packageName = pkgName;
  }

  const promises = addresses.map(address => installApkOnDevice(address, apkPath, options));
  const results = await Promise.allSettled(promises);
  return results.map(r => r.status === 'fulfilled' ? r.value : { success: false, logs: [{ address: 'unknown', message: r.reason?.message || 'Erro desconhecido', time: new Date() }] });
}

module.exports = { installApkOnDevice, installApkOnAll };