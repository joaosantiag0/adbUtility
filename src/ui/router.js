class Router {
  constructor(screen, app) {
    this.screen = screen;
    this.app = app;
    this.stack = [];
    this.overlay = null;
  }

  push(PageClass, props = {}) {
    this.destroyCurrent();
    const page = new PageClass(this.screen, this.app, this, props);
    this.stack.push(page);
    page.mount();
    this.screen.render();
    return page;
  }

  pop() {
    if (this.stack.length <= 1) return;
    this.destroyCurrent();
    this.stack.pop();
    const page = this.stack[this.stack.length - 1];
    page.onResume?.();
    page.mount();
    this.screen.render();
  }

  replace(PageClass, props = {}) {
    this.destroyCurrent();
    this.stack.pop();
    return this.push(PageClass, props);
  }

  goHome() {
    while (this.stack.length > 1) {
      this.destroyCurrent();
      this.stack.pop();
    }
    const page = this.stack[0];
    page.onResume?.();
    page.mount();
    this.screen.render();
  }

  destroyCurrent() {
    const page = this.stack[this.stack.length - 1];
    page?.destroy?.();
  }

  setOverlay(widget) {
    this.clearOverlay();
    this.overlay = widget;
  }

  clearOverlay() {
    if (this.overlay) {
      this.overlay.destroy();
      this.overlay = null;
    }
  }

  restorePageFocus() {
    const page = this.current;
    page?.onResume?.();
    page?.restoreFocus?.();
    this.screen.render();
  }

  get current() {
    return this.stack[this.stack.length - 1];
  }
}

module.exports = { Router };
