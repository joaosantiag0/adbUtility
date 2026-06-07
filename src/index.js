const { createScreen } = require('./ui/screen');
const { Router } = require('./ui/router');
const HomePage = require('./ui/pages/homePage');
const DevicesPage = require('./ui/pages/devicesPage');
const FlavorsPage = require('./ui/pages/flavorsPage');
const ProjectsPage = require('./ui/pages/projectsPage');
const InstallPage = require('./ui/pages/installPage');
const ReinstallPage = require('./ui/pages/reinstallPage');
const BuildPage = require('./ui/pages/buildPage');
const LogcatPage = require('./ui/pages/logcatPage');
const LanguagePage = require('./ui/pages/languagePage');
const { loadDevices, saveDevices, loadSettings } = require('./config/store');
const { setLocale } = require('./i18n');

class App {
  constructor() {
    const settings = loadSettings();
    setLocale(settings.locale || 'en');
    this.migrateLegacyDevices();
    this.screen = createScreen();
    this.router = new Router(this.screen, this);
    this.router.push(HomePage);
  }

  migrateLegacyDevices() {
    const devices = loadDevices();
    let changed = false;
    for (const d of devices) {
      if (!d.name) {
        d.name = d.address;
        changed = true;
      }
      if (d.selected === undefined) {
        d.selected = true;
        changed = true;
      }
    }
    if (changed) saveDevices(devices);
  }

  getPages() {
    return [
      DevicesPage,
      FlavorsPage,
      ProjectsPage,
      InstallPage,
      ReinstallPage,
      BuildPage,
      LogcatPage,
    ];
  }

  run() {
    this.screen.render();
  }
}

module.exports = App;

if (require.main === module) {
  const app = new App();
  app.run();
}
