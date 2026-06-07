const blessed = require('blessed');
const { createFooter } = require('../components/footer');
const { showConfirm, showForm } = require('../components/popup');
const {
  loadDevices,
  addDevice,
  removeDevice,
  updateDevice,
  toggleDeviceSelection,
} = require('../../config/store');
const { connect } = require('../../adb/connection');
const { isDeviceConnected, getConnectedDevices } = require('../../adb/devices');

class DevicesPage {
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

      this.list = blessed.list({
        parent: this.container,
        top: 1,
        left: 2,
        width: '100%-4',
        height: '100%-3',
        keys: true,
        vi: true,
        mouse: true,
        border: { type: 'line' },
        label: ' Dispositivos ',
        style: { selected: { bg: 'blue' } },
        tags: true,
        scrollbar: { ch: '|' },
      });

      this.footer = createFooter(this.screen, 'Enter: conectar | Espaco: selecionar | e: editar | r: remover');

      this.list.on('select', (_, index) => this.onSelect(index));
      this.list.key(['e'], () => this.onEdit());
      this.list.key(['r'], () => this.onRemove());
      this.list.key(['space'], () => this.onToggleSelect());
      this.list.key(['escape'], () => this.router.pop());
    }

    this.container.show();
    this.footer.footer.show();
    this.refresh();
    this.list.focus();
  }

  getDeviceAtIndex(index) {
    const devices = loadDevices();
    if (index < devices.length) return devices[index];
    return null;
  }

  isAddIndex(index) {
    return index === loadDevices().length;
  }

  getAdbDeviceAtIndex(index) {
    if (!this._adbDevices || this._adbDevices.length === 0) return null;
    const devices = loadDevices();
    const adbStart = devices.length + 3;
    const adbIndex = index - adbStart;
    if (adbIndex < 0 || adbIndex >= this._adbDevices.length) return null;
    return this._adbDevices[adbIndex];
  }

  async refresh() {
    const devices = loadDevices();
    const items = devices.map((d, i) => {
      const sel = d.selected ? '{green-fg}[x]{/}' : '{gray-fg}[ ]{/}';
      const conn = d.connected ? '{green-fg}*{/}' : '{red-fg}o{/}';
      const status = d.status || 'offline';
      return `${sel} ${conn} ${i + 1}. ${d.name} ({gray-fg}${d.address}{/}) [${status}]`;
    });
    items.push('{cyan-fg}+ Adicionar dispositivo...{/}');

    this._adbDevices = [];
    try {
      const adbDevices = await getConnectedDevices();
      const storeAddresses = new Set(devices.map(d => d.address));
      this._adbDevices = adbDevices.filter(d => !storeAddresses.has(d.address));
      if (this._adbDevices.length > 0) {
        items.push('');
        items.push('{yellow-fg}── Dispositivos ADB conectados ──{/}');
        for (const d of this._adbDevices) {
          items.push(`  {green-fg}*{/} ${d.address} ({gray-fg}${d.status}{/})`);
        }
      }
    } catch {}

    this.list.setItems(items);
    this.screen.render();
  }

  async onSelect(index) {
    if (this.isAddIndex(index)) {
      this.showAddForm();
      return;
    }

    const adbDevice = this.getAdbDeviceAtIndex(index);
    if (adbDevice) {
      const parts = adbDevice.address.split(':');
      const ip = parts[0];
      const port = parseInt(parts[1]) || 5555;
      addDevice(ip, port, adbDevice.address);
      this.footer.setMessage(`${adbDevice.address} adicionado`);
      this.refresh();
      return;
    }

    const device = this.getDeviceAtIndex(index);
    if (!device) return;

    this.footer.setMessage(`Conectando em ${device.address}...`);
    const result = await connect(device.address);
    const connected = await isDeviceConnected(device.address);

    updateDevice(device.address, {
      connected,
      status: connected ? 'device' : 'offline',
    });

    const type = result.success && connected ? 'success' : 'error';
    const msg = result.success && connected
      ? `${device.name} conectado`
      : `${device.name}: ${result.message}`;
    this.footer.setMessage(msg);
    this.refresh();
  }

  onToggleSelect() {
    const index = this.list.selected;
    const device = this.getDeviceAtIndex(index);
    if (!device) return;
    toggleDeviceSelection(device.address);
    this.refresh();
  }

  onEdit() {
    const index = this.list.selected;
    if (this.isAddIndex(index)) {
      this.showAddForm();
      return;
    }
    const device = this.getDeviceAtIndex(index);
    if (!device) return;

    const parts = device.address.includes(':')
      ? device.address.split(':')
      : [device.address, '5555'];

    showForm(this.screen, this.router, {
      title: 'Editar Dispositivo',
      fields: [
        { key: 'name', label: 'Nome:', value: device.name },
        { key: 'ip', label: 'IP:', value: parts[0] },
        { key: 'port', label: 'Porta:', value: parts[1] || '5555' },
      ],
      onSubmit: (values) => {
        const port = parseInt(values.port) || 5555;
        const newAddress = port === 5555 ? values.ip : `${values.ip}:${port}`;
        if (newAddress !== device.address) {
          removeDevice(device.address);
          addDevice(values.ip, port, values.name);
        } else {
          updateDevice(device.address, { name: values.name });
        }
        this.refresh();
      },
    });
  }

  showAddForm() {
    showForm(this.screen, this.router, {
      title: 'Adicionar Dispositivo',
      fields: [
        { key: 'name', label: 'Nome:', value: '' },
        { key: 'ip', label: 'IP:', value: '' },
        { key: 'port', label: 'Porta:', value: '5555' },
      ],
      onSubmit: (values) => {
        if (!values.ip) {
          this.footer.setMessage('IP obrigatorio');
          return;
        }
        const port = parseInt(values.port) || 5555;
        const ok = addDevice(values.ip, port, values.name || values.ip);
        this.footer.setMessage(ok ? 'Dispositivo adicionado' : 'Dispositivo ja existe');
        this.refresh();
      },
    });
  }

  onRemove() {
    const index = this.list.selected;
    if (this.isAddIndex(index)) return;
    const device = this.getDeviceAtIndex(index);
    if (!device) return;

    showConfirm(this.screen, this.router, {
      title: 'Remover',
      message: `Remover "${device.name}" (${device.address})?`,
      onConfirm: () => {
        removeDevice(device.address);
        this.footer.setMessage('Dispositivo removido');
        this.refresh();
        this.restoreFocus();
      },
    });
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

module.exports = DevicesPage;
