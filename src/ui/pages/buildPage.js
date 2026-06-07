const blessed = require('blessed');
const { createFooter } = require('../components/footer');
const { showProgressLog } = require('../components/popup');
const { getActiveProject, loadSettings } = require('../../config/store');
const { buildReleaseApk } = require('../../gradle/project');

class BuildPage {
  constructor(screen, app, router) {
    this.screen = screen;
    this.app = app;
    this.router = router;
    this.container = null;
    this.list = null;
    this.footer = null;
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

      this.summary = blessed.text({
        parent: this.container,
        top: 1,
        left: 2,
        tags: true,
      });

      this.list = blessed.list({
        parent: this.container,
        top: 5,
        left: 2,
        width: '100%-4',
        height: '100%-7',
        keys: true,
        vi: true,
        mouse: true,
        border: { type: 'line' },
        label: ' Gerar APK Release ',
        style: { selected: { bg: 'blue' } },
        tags: true,
      });

      this.footer = createFooter(this.screen);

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
    const settings = loadSettings();

    this.summary.setContent(
      `Projeto: ${project?.name || '{red-fg}nenhum{/}'}\n` +
      `Variant: ${settings.selectedVariant || 'release'}`
    );

    this.list.setItems([
      '{green-fg}Gerar APK Release{/}',
      '{gray-fg}Voltar{/}',
    ]);
    this.screen.render();
  }

  async onSelect(index) {
    if (index === 1) {
      this.router.pop();
      return;
    }

    const project = getActiveProject();
    const settings = loadSettings();
    if (!project) {
      this.footer.setMessage('Cadastre um projeto primeiro');
      return;
    }

    const variant = settings.selectedVariant || 'release';
    const progress = showProgressLog(this.screen, this.router, {
      title: 'Gerando APK',
    });

    try {
      progress.append(`Projeto: ${project.name}`, 'cyan');
      progress.append(`Variant: ${variant}`, 'cyan');
      const apkPath = await buildReleaseApk(project.path, variant, (line) => {
        progress.append(line, 'gray');
      });
      progress.append(`APK gerado com sucesso!`, 'green');
      progress.append(apkPath, 'green');
    } catch (err) {
      progress.append(`Erro: ${err.message}`, 'red');
    }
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

module.exports = BuildPage;
