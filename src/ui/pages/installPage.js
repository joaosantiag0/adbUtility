const blessed = require('blessed');
const { createFooter } = require('../components/footer');
const { showProgressLog } = require('../components/popup');
const {
  getSelectedDevices,
  getActiveProject,
  loadSettings,
} = require('../../config/store');
const { buildReleaseApk, findBuiltApk, getGradleRoot, getApplicationId } = require('../../gradle/project');
const { installApkOnAll } = require('../../adb/install');
const { getPackageName } = require('../../adb/devices');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

class InstallPage {
  constructor(screen, app, router, { wipeData = false } = {}) {
    this.screen = screen;
    this.app = app;
    this.router = router;
    this.wipeData = wipeData;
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
        label: this.wipeData ? ' Instalar (limpar dados) ' : ' Instalar ',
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
    const devices = getSelectedDevices();
    const mode = this.wipeData ? 'Desinstalar + Instalar' : 'Instalar';

    this.summary.setContent(
      `{bold}${mode}{/}\n` +
      `Projeto: ${project?.name || '{red-fg}nenhum{/}'}\n` +
      `Flavor: ${settings.selectedVariant || 'release'}\n` +
      `Dispositivos selecionados: ${devices.length}`
    );

    const items = [
      '{cyan-fg}Buildar e instalar (debug){/}',
      '{cyan-fg}Buildar e instalar (release){/}',
      '{green-fg}Instalar (debug){/}',
      '{green-fg}Instalar (release){/}',
      '{gray-fg}Voltar{/}',
    ];
    this.list.setItems(items);
    this.screen.render();
  }

  async onSelect(index) {
    if (index === 4) {
      this.router.pop();
      return;
    }

    const project = getActiveProject();
    const settings = loadSettings();
    const devices = getSelectedDevices();

    if (!project) {
      this.footer.setMessage('Cadastre um projeto primeiro');
      return;
    }
    if (devices.length === 0) {
      this.footer.setMessage('Selecione dispositivos na pagina Dispositivos');
      return;
    }

    const forceBuild = index <= 1;
    const buildType = (index === 0 || index === 2) ? 'debug' : 'release';

    const progress = showProgressLog(this.screen, this.router, {
      title: this.wipeData ? 'Instalando (limpar dados)' : 'Instalando',
    });

    try {
      const flavor = settings.selectedVariant || 'release';
      const flavorBase = flavor.replace(/(release|debug)$/i, '');
      const variant = flavorBase ? `${flavorBase}${capitalize(buildType)}` : buildType;
      let apkPath;

      if (!forceBuild) {
        progress.append(`Buscando APK (${variant})...`, 'cyan');
        apkPath = findBuiltApk(getGradleRoot(project.path), variant);
        if (apkPath) {
          progress.append(`APK existente encontrado`, 'green');
        }
      }

      if (!apkPath) {
        progress.append(`Compilando (${buildType})...`, 'cyan');
        apkPath = await buildReleaseApk(project.path, variant, (line) => progress.append(line, 'gray'));
      }

      progress.append(`APK: ${apkPath}`, 'cyan');
      progress.append(`Instalando em ${devices.length} dispositivo(s)...`, 'cyan');

      const addresses = devices.map(d => d.address);
      const options = {
        reinstall: true,
        downgrade: true,
        uninstallFirst: this.wipeData,
      };

      const results = await installApkOnAll(addresses, apkPath, options);
      let ok = 0;
      let fail = 0;
      const installed = [];
      for (const r of results) {
        for (const log of r.logs) {
          progress.append(`[${log.address}] ${log.message}`, r.success ? 'green' : 'red');
        }
        if (r.success) {
          ok++;
          installed.push(r.address || addresses[results.indexOf(r)]);
        } else {
          fail++;
        }
      }
      progress.append(`Concluido: ${ok} ok, ${fail} falha(s)`, 'cyan');

      if (installed.length > 0) {
        const pkg = await getPackageName(apkPath) || getApplicationId(project.path);
        if (pkg) {
          progress.append(`Abrindo app (${pkg})...`, 'cyan');
          for (const addr of installed) {
            try {
              await execAsync(`adb -s ${addr} shell monkey -p ${pkg} -c android.intent.category.LAUNCHER 1`, { timeout: 10000 });
              progress.append(`[${addr}] App aberto`, 'green');
            } catch (e) {
              progress.append(`[${addr}] Falha ao abrir: ${e.message.split('\n')[0]}`, 'yellow');
            }
          }
        }
      }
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

module.exports = InstallPage;
