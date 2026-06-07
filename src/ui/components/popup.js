const blessed = require('blessed');

function showConfirm(screen, router, { title, message, onConfirm, onCancel }) {
  const box = blessed.box({
    parent: screen,
    top: 'center',
    left: 'center',
    width: 'shrink',
    height: 'shrink',
    border: { type: 'line' },
    label: ` ${title} `,
    tags: true,
    style: { border: { fg: 'yellow' } },
    padding: { left: 1, right: 1, top: 0, bottom: 0 },
  });

  blessed.text({
    parent: box,
    top: 0,
    left: 0,
    content: message,
    tags: true,
  });

  const list = blessed.list({
    parent: box,
    top: 2,
    left: 0,
    width: 30,
    height: 4,
    keys: true,
    vi: true,
    mouse: true,
    border: { type: 'line' },
    style: { selected: { bg: 'blue' } },
    items: ['Sim', 'Nao'],
  });

  function close(afterClose) {
    router.clearOverlay();
    router.restorePageFocus();
    afterClose?.();
  }

  list.on('select', (item, index) => {
    close(() => {
      if (index === 0) onConfirm?.();
      else onCancel?.();
    });
  });

  list.key(['escape'], () => {
    close(onCancel);
  });

  router.setOverlay(box);
  list.focus();
  screen.render();
  return box;
}

function showForm(screen, router, { title, fields, onSubmit, onCancel }) {
  const box = blessed.box({
    parent: screen,
    top: 'center',
    left: 'center',
    width: 50,
    height: fields.length * 2 + 6,
    border: { type: 'line' },
    label: ` ${title} `,
    tags: true,
    style: { border: { fg: 'cyan' } },
    padding: { left: 1, right: 1 },
  });

  const inputs = [];
  let row = 0;

  for (const field of fields) {
    blessed.text({
      parent: box,
      top: row,
      left: 0,
      content: field.label,
    });
    const input = blessed.textbox({
      parent: box,
      top: row + 1,
      left: 0,
      width: '100%-2',
      height: 1,
      inputOnFocus: true,
      keys: true,
      mouse: true,
      style: { fg: 'white', bg: 'blue', focus: { bg: 'blue' } },
    });
    if (field.value) input.setValue(field.value);
    inputs.push({ key: field.key, input });
    row += 2;
  }

  const btnRow = blessed.list({
    parent: box,
    bottom: 1,
    left: 0,
    width: '100%-2',
    height: 3,
    keys: true,
    vi: true,
    mouse: true,
    border: { type: 'line' },
    style: { selected: { bg: 'green' } },
    items: ['Salvar', 'Cancelar'],
  });

  function close(afterClose) {
    router.clearOverlay();
    router.restorePageFocus();
    afterClose?.();
  }

  btnRow.on('select', (item, index) => {
    if (index === 1) {
      close(onCancel);
      return;
    }
    const values = {};
    for (const { key, input } of inputs) {
      values[key] = input.getValue().trim();
    }
    close(() => onSubmit?.(values));
  });

  btnRow.key(['escape'], () => {
    close(onCancel);
  });

  function finishReading(input) {
    if (input._reading) {
      input._reading = false;
      if (input.__listener) {
        input.removeListener('keypress', input.__listener);
        delete input.__listener;
      }
      if (input.__done) {
        input.removeListener('blur', input.__done);
        delete input.__done;
      }
      input.screen.program.hideCursor();
      input.screen.grabKeys = false;
      delete input._done;
      delete input._callback;
    }
  }

  for (let i = 0; i < inputs.length; i++) {
    const { input } = inputs[i];
    input.key(['escape'], () => {
      finishReading(input);
      btnRow.focus();
    });
    input.key(['down'], () => {
      finishReading(input);
      const next = i + 1 < inputs.length ? inputs[i + 1].input : btnRow;
      next.focus();
    });
    input.key(['up'], () => {
      finishReading(input);
      const next = i - 1 >= 0 ? inputs[i - 1].input : btnRow;
      next.focus();
    });
    input.on('keypress', function(ch, key) {
      if (key.name !== 'enter') return;
      finishReading(input);
      const next = i + 1 < inputs.length ? inputs[i + 1].input : btnRow;
      next.focus();
    });
  }

  router.setOverlay(box);
  inputs[0]?.input.focus();
  screen.render();
  return box;
}

function showProgressLog(screen, router, { title, lines = [] }) {
  const box = blessed.box({
    parent: screen,
    top: 'center',
    left: 'center',
    width: '80%',
    height: '70%',
    border: { type: 'line' },
    label: ` ${title} `,
    tags: true,
    style: { border: { fg: 'green' } },
  });

  const log = blessed.log({
    parent: box,
    top: 0,
    left: 0,
    width: '100%-2',
    height: '100%-4',
    tags: true,
    scrollable: true,
    alwaysScroll: true,
    scrollbar: { ch: '|' },
    keys: true,
    vi: true,
    mouse: true,
    border: { type: 'line' },
  });

  for (const line of lines) {
    log.log(line);
  }

  const closeBtn = blessed.button({
    parent: box,
    bottom: 0,
    left: 'center',
    width: 12,
    height: 1,
    content: ' Fechar ',
    style: { focus: { bg: 'blue' } },
  });

  function append(line, color = 'white') {
    log.log(`{${color}-fg}${line}{/${color}-fg}`);
    screen.render();
  }

  function close() {
    router.clearOverlay();
    router.restorePageFocus();
  }

  closeBtn.on('press', close);
  closeBtn.key(['escape', 'enter'], close);

  router.setOverlay(box);
  closeBtn.focus();
  screen.render();

  return { append, close, log };
}

module.exports = { showConfirm, showForm, showProgressLog };
