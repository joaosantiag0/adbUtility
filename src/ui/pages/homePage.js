const blessed = require('blessed');
const { createFooter } = require('../components/footer');
const { getConnectedSelectedDevices, getActiveProject, loadSettings } = require('../../config/store');

class HomePage {
  constructor(screen, app, router) {
    this.screen = screen;
    this.app = app;
    this.router = router;
    this.container = null;
    this.list = null;
    this.footer = null;
  }

  mount() {
    if (this.container) {
      this.container.show();
      this.footer?.footer?.show();
      this.refresh();
      this.list.focus();
      return;
    }

    this.container = blessed.box({
      parent: this.screen,
      top: 0,
      left: 0,
      width: '100%',
      height: '100%-1',
      tags: true,
    });

    blessed.text({
      parent: this.container,
      top: 0,
      left: 'center',
      content: '{bold}{cyan-fg}ADB Utility{/}{/}',
      tags: true,
    });

    this.list = blessed.list({
      parent: this.container,
      top: 2,
      left: 2,
      width: '100%-4',
      height: '100%-4',
      keys: true,
      vi: true,
      mouse: true,
      border: { type: 'line' },
      label: ' Menu Principal ',
      style: {
        selected: { bg: 'blue', fg: 'white' },
        item: { fg: 'white' },
      },
      tags: true,
      scrollbar: { ch: '|' },
    });

    this.footer = createFooter(this.screen);
    this.refresh();

    this.list.on('select', (_, index) => {
      const pages = this.app.getPages();
      if (index >= pages.length) {
        process.exit(0);
        return;
      }
      this.router.push(pages[index]);
    });

    this.list.key(['escape'], () => process.exit(0));
    this.list.focus();
  }

  refresh() {
    const connected = getConnectedSelectedDevices();
    const names = connected.length
      ? connected.map(d => d.name).join(', ')
      : 'nenhum';

    const project = getActiveProject();
    const projectLabel = project ? project.name : 'nenhum';

    const settings = loadSettings();
    const flavorLabel = settings.selectedVariant || 'padrao';

    const items = [
      `Dispositivos {gray-fg}(conectados: ${names}){/}`,
      `Flavors {gray-fg}(atual: ${flavorLabel}){/}`,
      `Projetos {gray-fg}(ativo: ${projectLabel}){/}`,
      'Instalar app nos dispositivos selecionados',
      'Instalar apagando dados da instalacao anterior',
      'Gerar APK em Release',
      'Ver Logcat do app',
      '{gray-fg}Sair{/}',
    ];

    this.list.setItems(items);
    this.screen.render();
  }

  onResume() {
    this.refresh();
  }

  restoreFocus() {
    this.list?.focus();
  }

  destroy() {
    if (this.container) {
      this.container.hide();
    }
    if (this.footer?.footer) {
      this.footer.footer.hide();
    }
  }
}

module.exports = HomePage;
