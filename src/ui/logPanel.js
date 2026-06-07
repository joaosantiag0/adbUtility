const blessed = require('blessed');

function createLogPanel(screen) {
  const logBox = blessed.log({
    parent: screen,
    label: ' Logs ',
    left: '40%',
    top: 0,
    width: '60%',
    height: '75%',
    border: { type: 'line' },
    style: {
      border: { fg: 'green' },
    },
    tags: true,
    scrollable: true,
    alwaysScroll: true,
    scrollbar: { ch: '|', style: { fg: 'green' } },
    mouse: true,
    keys: true,
    vi: true,
  });

  function log(message, type = 'info') {
    const time = new Date().toLocaleTimeString('pt-BR');
    const colors = {
      info: 'white',
      success: 'green',
      error: 'red',
      warn: 'yellow',
      system: 'cyan',
    };
    const color = colors[type] || 'white';
    logBox.log(`{${color}-fg}[${time}]{/${color}-fg} ${message}`);
    screen.render();
  }

  function clear() {
    logBox.setContent('');
    screen.render();
  }

  return { logBox, log, clear };
}

module.exports = { createLogPanel };