export class ApplicationV2Fixture extends EventTarget {
  async render() { this.rendered = true; return this; }
  async close() { this.rendered = false; this.dispatchEvent(new Event("close")); }
  _attachPartListeners() {}
}

export class DialogV2Fixture extends ApplicationV2Fixture {
  constructor(options) {
    super();
    this.options = options;
  }

  async click(action, element) {
    this.element = {...element, querySelector: selector => selector === ".dialog-form" ? null : element.querySelector(selector)};
    await this.options.buttons.find(button => button.action === action).callback();
  }
}

export function mockFoundry(overrides = {}) {
  const {applications, ...rest} = overrides;
  return {
    ...rest,
    utils: {getRoute: path => '/' + path, ...rest.utils},
    applications: {
      instances: new Map(),
      handlebars: {renderTemplate: (...args) => globalThis.renderTemplate(...args)},
      ...applications,
      api: {
        ApplicationV2: ApplicationV2Fixture,
        HandlebarsApplicationMixin: Base => Base,
        DialogV2: DialogV2Fixture,
        ...applications?.api,
      },
    },
  };
}

globalThis.foundry ??= mockFoundry();
