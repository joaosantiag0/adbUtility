const blessed = require('blessed');
const { createFooter } = require('../components/footer');
const { showConfirm, showForm } = require('../components/popup');
const {
  loadProjects,
  addProject,
  removeProject,
  updateProject,
  setActiveProject,
  getActiveProject,
} = require('../../config/store');

class ProjectsPage {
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
        label: ' Projetos ',
        style: { selected: { bg: 'blue' } },
        tags: true,
        scrollbar: { ch: '|' },
      });

      this.footer = createFooter(this.screen, 'Enter: selecionar | e: editar | r: remover');

      this.list.on('select', (_, index) => this.onSelect(index));
      this.list.key(['e'], () => this.onEdit());
      this.list.key(['r'], () => this.onRemove());
      this.list.key(['escape'], () => this.router.pop());
    }

    this.container.show();
    this.footer.footer.show();
    this.refresh();
    this.list.focus();
  }

  getProjects() {
    return loadProjects();
  }

  isAddIndex(index) {
    return index === this.getProjects().length;
  }

  refresh() {
    const projects = this.getProjects();
    const active = getActiveProject();
    const items = projects.map((p, i) => {
      const mark = active?.id === p.id ? '{green-fg}*{/} ' : '  ';
      return `${mark}${i + 1}. ${p.name} {gray-fg}(${p.path}){/}`;
    });
    items.push('{cyan-fg}+ Cadastrar projeto...{/}');
    this.list.setItems(items);
    this.screen.render();
  }

  onSelect(index) {
    if (this.isAddIndex(index)) {
      this.showAddForm();
      return;
    }
    const project = this.getProjects()[index];
    if (!project) return;
    setActiveProject(project.id);
    this.footer.setMessage(`Projeto ativo: ${project.name}`);
    this.refresh();
  }

  onEdit() {
    const index = this.list.selected;
    if (this.isAddIndex(index)) {
      this.showAddForm();
      return;
    }
    const project = this.getProjects()[index];
    if (!project) return;

    showForm(this.screen, this.router, {
      title: 'Editar Projeto',
      fields: [
        { key: 'name', label: 'Nome:', value: project.name },
        { key: 'path', label: 'Caminho da pasta:', value: project.path },
      ],
      onSubmit: (values) => {
        updateProject(project.id, { name: values.name, path: values.path });
        this.footer.setMessage('Projeto atualizado');
        this.refresh();
      },
    });
  }

  showAddForm() {
    showForm(this.screen, this.router, {
      title: 'Cadastrar Projeto',
      fields: [
        { key: 'name', label: 'Nome:', value: '' },
        { key: 'path', label: 'Caminho da pasta:', value: '' },
      ],
      onSubmit: (values) => {
        if (!values.name || !values.path) {
          this.footer.setMessage('Nome e caminho sao obrigatorios');
          return;
        }
        const resolved = values.path.replace(/^~/, process.env.HOME || '');
        const id = addProject(values.name, resolved);
        setActiveProject(id);
        this.footer.setMessage('Projeto cadastrado');
        this.refresh();
      },
    });
  }

  onRemove() {
    const index = this.list.selected;
    if (this.isAddIndex(index)) return;
    const project = this.getProjects()[index];
    if (!project) return;

    showConfirm(this.screen, this.router, {
      title: 'Remover Projeto',
      message: `Remover "${project.name}"?`,
      onConfirm: () => {
        removeProject(project.id);
        this.footer.setMessage('Projeto removido');
        this.refresh();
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

module.exports = ProjectsPage;
