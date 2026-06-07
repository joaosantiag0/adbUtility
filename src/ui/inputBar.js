const blessed = require('blessed');

function createInputBar(screen) {
  const container = blessed.box({
    parent: screen,
    bottom: 0,
    left: 0,
    width: '100%',
    height: 5,
  });

  const helpBar = blessed.text({
    parent: container,
    top: 0,
    left: 0,
    width: '100%',
    height: 1,
    content: '{cyan-fg}Comandos:{/} add <ip[:porta]> | remove <num|ip> | install <apk> | reinstall <apk> | detect | connect | disconnect | clear | help | quit',
    tags: true,
  });

  const input = blessed.textbox({
    parent: container,
    bottom: 0,
    left: 0,
    width: '100%',
    height: 3,
    keys: true,
    mouse: true,
    inputOnFocus: true,
    style: {
      fg: 'white',
      bg: 'blue',
      focus: { bg: 'blue' },
    },
    border: { type: 'line' },
  });

  function focus() {
    input.focus();
    screen.render();
  }

  return { container, helpBar, input, focus };
}

module.exports = { createInputBar };