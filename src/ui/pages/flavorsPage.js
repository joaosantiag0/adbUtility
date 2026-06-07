const blessed = require('blessed');
const { createFooter } = require('../components/footer');
const { getActiveProject, loadSettings, setSelectedVariant } = require('../../config/store');
const { getFlavorVariants } = require('../../gradle/project');

class FlavorsPage {
  constructor(screen, app, router) {
    this.screen = screen;
    this.app = app;
    this.router = router;
    this.container = null;
    this.list = null;
    this.footer = null;
    this.variants = [];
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

      this.infoText = blessed.text({
        parent: this.container,
        top: 0,
        left: 2,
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
        label: ' Flavors / Variants ',
        style: { selected: { bg: 'blue' } },
        tags: true,
        scrollbar: { ch: '|' },
      });

      this.footer = createFooter(this.screen, 'Enter: selecionar flavor');

      this.list.on('select', (_, index) => this.onSelect(index));
      this.list.key(['escape'], () => this.router.pop());
    }

    this.container.show();
    this.footer.footer.show();
    this.refresh();
    this.list.focus();
  }

  refresh() {
    const project = getActiveProject();
    if (!project) {
      this.infoText.setContent('{yellow-fg}Nenhum projeto ativo. Cadastre um em Projetos.{/}');
      this.list.setItems([]);
      this.screen.render();
      return;
    }

    const { dimensions, variants } = getFlavorVariants(project.path);
    this.variants = variants;

    const dimText = dimensions.length
      ? dimensions.map(d => `{cyan-fg}${d}{/}`).join(', ')
      : 'default';

    this.infoText.setContent(
      `Projeto: {bold}${project.name}{/} | Dimensoes: ${dimText}`
    );

    const settings = loadSettings();
    const items = variants.map(v => {
      const mark = settings.selectedVariant === v.name ? '{green-fg}*{/} ' : '  ';
      const dims = Object.entries(v.flavors)
        .map(([dim, val]) => `${dim}=${val}`)
        .join(', ');
      const suffix = dims ? ` {gray-fg}(${dims}){/}` : '';
      return `${mark}${v.label || v.name}${suffix}`;
    });

    if (items.length === 0) {
      items.push('{gray-fg}Nenhum flavor encontrado no build.gradle{/}');
    }

    this.list.setItems(items);
    this.screen.render();
  }

  onSelect(index) {
    const variant = this.variants[index];
    if (!variant) return;
    setSelectedVariant(variant.name);
    this.footer.setMessage(`Flavor selecionado: ${variant.label || variant.name}`);
    this.refresh();
  }

  onResume() {
    this.refresh();
  }

  restoreFocus() {
    this.list?.focus();
  }

  destroy() {
    this.container?.hide();
    this.footer?.footer?.hide();
  }
}

module.exports = FlavorsPage;
