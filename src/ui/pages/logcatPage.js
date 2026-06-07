const blessed = require('blessed');
const { createFooter } = require('../components/footer');
const {
  getSelectedDevices,
  getConnectedSelectedDevices,
  getActiveProject,
} = require('../../config/store');
const { getApplicationId } = require('../../gradle/project');
const { startLogcatSimple } = require('../../adb/logcat');
const { connect } = require('../../adb/connection');

class LogcatPage {
  constructor(screen, app, router) {
    this.screen = screen;
    this.app = app;
    this.router = router;
    this.container = null;
    this.logBox = null;
    this.footer = null;
    this.proc = null;
    this.deviceSelect = null;
  }

  mount() {
    if (!this.container) {
      this.container = blessed.box({
        parent: this.screen,
        top: 0,
        left: 0,
        width: '100%',
        height: '100%-1',
        tags: true,
      });

      this.header = blessed.text({
        parent: this.container,
        top: 0,
        left: 2,
        tags: true,
      });

      this.deviceSelect = blessed.list({
        parent: this.container,
        top: 2,
        left: 2,
        width: '100%-4',
        height: 8,
        keys: true,
        vi: true,
        mouse: true,
        border: { type: 'line' },
        label: ' Dispositivo ',
        style: { selected: { bg: 'blue' } },
        tags: true,
        hidden: true,
      });

      this.logBox = blessed.log({
        parent: this.container,
        top: 2,
        left: 2,
        width: '100%-4',
        height: '100%-4',
        border: { type: 'line' },
        label: ' Logcat ',
        tags: true,
        scrollable: true,
        alwaysScroll: true,
        scrollbar: { ch: '|', style: { fg: 'green' } },
        keys: true,
        vi: true,
        mouse: true,
        hidden: true,
      });

      this.footer = createFooter(this.screen, 's: iniciar | p: pausar | c: limpar');

      this.deviceSelect.on('select', (_, index) => this.onDeviceSelect(index));
      this.deviceSelect.key(['escape'], () => this.router.pop());
      this.logBox.key(['escape'], () => this.stopAndBack());
      this.logBox.key(['p'], () => this.stopLogcat());
      this.logBox.key(['c'], () => {
        this.logBox.setContent('');
        this.screen.render();
      });
    }

    this.container.show();
    this.footer.footer.show();
    this.showDevicePicker();
  }

  showDevicePicker() {
    this.stopLogcat();
    const connected = getConnectedSelectedDevices();
    const selected = getSelectedDevices();
    const devices = connected.length ? connected : selected;

    const project = getActiveProject();
    const pkg = project ? getApplicationId(project.path) : null;

    this.header.setContent(
      `Projeto: ${project?.name || 'nenhum'} | Pacote: ${pkg || 'todos'}\n` +
      `{gray-fg}Selecione um dispositivo e pressione Enter para iniciar o logcat{/}`
    );

    if (devices.length === 0) {
      this.deviceSelect.setItems(['{red-fg}Nenhum dispositivo selecionado/conectado{/}', '{gray-fg}Voltar{/}']);
      this._emptyPicker = true;
    } else {
      const items = devices.map(d => `${d.name} (${d.address})`);
      items.push('{gray-fg}Voltar{/}');
      this.deviceSelect.setItems(items);
      this._emptyPicker = false;
    }

    this.deviceSelect.show();
    this.logBox.hide();
    this.deviceSelect.focus();
    this.screen.render();
  }

  onDeviceSelect(index) {
    if (this._emptyPicker || index >= (getConnectedSelectedDevices().length || getSelectedDevices().length)) {
      this.router.pop();
      return;
    }
    this.startOnDevice(index);
  }

  async startOnDevice(index) {
    const connected = getConnectedSelectedDevices();
    const selected = getSelectedDevices();
    const devices = connected.length ? connected : selected;

    if (index >= devices.length) {
      this.router.pop();
      return;
    }

    const device = devices[index];
    const project = getActiveProject();
    const pkg = project ? getApplicationId(project.path) : null;

    await connect(device.address);

    this.deviceSelect.hide();
    this.logBox.show();
    this.header.setContent(
      `Logcat: {bold}${device.name}{/} (${device.address}) | Filtro: ${pkg || 'nenhum'} | {gray-fg}p: pausar | Esc: voltar{/}`
    );
    this.logBox.setContent('');
    this.logBox.focus();

    this.stopLogcat();
    this.proc = startLogcatSimple(device.address, pkg, (line) => {
      if (this.logBox) {
        this.logBox.log(line);
      }
    });

    this.screen.render();
  }

  stopLogcat() {
    if (this.proc) {
      this.proc.kill();
      this.proc = null;
    }
  }

  stopAndBack() {
    this.stopLogcat();
    this.router.pop();
  }

  restoreFocus() {
    if (this.logBox && !this.logBox.hidden) {
      this.logBox.focus();
    } else {
      this.deviceSelect?.focus();
    }
  }

  destroy() {
    this.stopLogcat();
    this.container?.hide();
    this.footer?.footer?.hide();
  }
}

module.exports = LogcatPage;
