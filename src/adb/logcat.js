const { spawn } = require('child_process');

function startLogcat(address, packageName, onLine, onError) {
  const args = ['-s', address, 'logcat', '-v', 'brief'];
  if (packageName) {
    args.push(`--pid=$(adb -s ${address} shell pidof -s ${packageName} 2>/dev/null)`);
  }

  const proc = spawn('sh', ['-c', packageName
    ? `adb -s ${address} logcat -v brief | grep -E "${packageName}|AndroidRuntime"`
    : `adb -s ${address} logcat -v brief`
  ]);

  proc.stdout.on('data', (data) => {
    const lines = data.toString().split('\n').filter(Boolean);
    for (const line of lines) onLine(line);
  });

  proc.stderr.on('data', (data) => {
    onError?.(data.toString());
  });

  return proc;
}

function startLogcatSimple(address, filter, onLine) {
  const args = ['-s', address, 'logcat', '-v', 'time'];
  const proc = spawn('adb', args);

  proc.stdout.on('data', (data) => {
    const lines = data.toString().split('\n').filter(Boolean);
    for (const line of lines) {
      if (!filter || line.includes(filter)) onLine(line);
    }
  });

  return proc;
}

module.exports = { startLogcat, startLogcatSimple };
