const blessed = require('blessed');

function createDeviceList(screen) {
  const list = blessed.list({
    parent: screen,
    label: ' Dispositivos ',
    left: 0,
    top: 0,
    width: '40%',
    height: '75%',
    border: { type: 'line' },
    style: {
      selected: { bg: 'blue', fg: 'white' },
      focus: { border: { fg: 'cyan' } },
      item: { fg: 'white' },
    },
    keys: true,
    vi: true,
    mouse: true,
    scrollbar: { ch: '|', style: { fg: 'cyan' } },
    tags: true,
  });

  function refresh(devices) {
    const items = devices.map((d, i) => {
      const icon = d.connected ? '{green-fg}*{/}' : '{red-fg}o{/}';
      const status = d.status || 'offline';
      return `${icon} ${i + 1}. ${d.address} [${status}]`;
    });
    list.setItems(items);
    screen.render();
  }

  return { list, refresh };
}

module.exports = { createDeviceList };