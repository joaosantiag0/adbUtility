const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

function connect(address) {
  return execAsync(`adb connect ${address}`)
    .then(({ stdout }) => {
      if (stdout.includes('connected') || stdout.includes('already connected')) {
        return { success: true, message: stdout.trim() };
      }
      return { success: false, message: stdout.trim() };
    })
    .catch(err => ({ success: false, message: err.message }));
}

function disconnect(address) {
  return execAsync(`adb disconnect ${address}`)
    .then(({ stdout }) => ({ success: true, message: stdout.trim() || 'disconnected' }))
    .catch(err => ({ success: false, message: err.message }));
}

function connectAll(addresses) {
  return Promise.allSettled(
    addresses.map(addr => connect(addr).then(r => ({ address: addr, ...r })))
  ).then(results =>
    results.map(r => r.status === 'fulfilled' ? r.value : { address: 'unknown', success: false, message: r.reason?.message || 'error' })
  );
}

function disconnectAll(addresses) {
  return Promise.allSettled(
    addresses.map(addr => disconnect(addr).then(r => ({ address: addr, ...r })))
  ).then(results =>
    results.map(r => r.status === 'fulfilled' ? r.value : { address: 'unknown', success: false, message: r.reason?.message || 'error' })
  );
}

module.exports = { connect, disconnect, connectAll, disconnectAll };