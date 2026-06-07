const InstallPage = require('./installPage');

class ReinstallPage extends InstallPage {
  constructor(screen, app, router, props) {
    super(screen, app, router, { ...props, wipeData: true });
  }
}

module.exports = ReinstallPage;
