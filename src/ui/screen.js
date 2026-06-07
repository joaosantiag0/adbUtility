const blessed = require('blessed');

function createScreen() {
  const screen = blessed.screen({
    smartCSR: true,
    title: 'ADB Utility',
    fullUnicode: true,
  });

  screen.key(['q', 'C-c'], () => {
    process.exit(0);
  });

  return screen;
}

module.exports = { createScreen };