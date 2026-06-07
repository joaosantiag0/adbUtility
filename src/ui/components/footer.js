const blessed = require('blessed');

function createFooter(screen, message = '') {
  const footer = blessed.box({
    parent: screen,
    bottom: 0,
    left: 0,
    width: '100%',
    height: 1,
    tags: true,
    content: formatFooter(message),
  });

  function setMessage(msg) {
    footer.setContent(formatFooter(msg));
    screen.render();
  }

  return { footer, setMessage };
}

function formatFooter(message) {
  const hint = '{gray-fg}Enter: selecionar | Espaco: marcar | Esc: voltar | q: sair{/}';
  if (message) {
    return `{cyan-fg}${message}{/}  ${hint}`;
  }
  return hint;
}

module.exports = { createFooter, formatFooter };
