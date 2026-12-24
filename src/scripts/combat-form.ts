const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export abstract class CombatForm extends HandlebarsApplicationMixin(ApplicationV2)<Record<string, unknown>> {
  static override DEFAULT_OPTIONS: Record<string, unknown> = {
    tag: "form",
    window: {contentClasses: ["standard-form"]},
    classes: ["pneuma-combat-form"],
    form: {
      closeOnSubmit: false,
      async handler(this: CombatForm, event: Event, _form: HTMLFormElement, data: {object: Record<string, unknown>}) {
        await this.#submit(event, data.object);
      },
    },
  };

  #submission?: Promise<void>;

  #submit(event: Event, data: Record<string, unknown>): Promise<void> {
    this.#submission ??= this.saveForm(event, data).finally(() => { this.#submission = undefined; });
    return this.#submission;
  }

  protected override _attachPartListeners(partId: string, content: HTMLElement, options: object): void {
    super._attachPartListeners(partId, content, options);
    if (partId !== "content") return;
    this.bindForm(content);
    // Custom Quickhacks reads its own draft. Cleanup actions are not settings saves.
    const save = content.querySelector<HTMLButtonElement>('.pneuma-combat-save-footer button[type="submit"]');
    if (save?.closest(".pneuma-quickhack-manager")) return;
    save?.addEventListener("click", event => {
      event.preventDefault();
      if (this.#submission) return;
      if (!save.form) return ui.notifications?.error("The settings form is unavailable. Reopen this window.");
      const invalid = save.form.querySelector<HTMLInputElement>("input:invalid, select:invalid, textarea:invalid");
      if (invalid && !invalid.getClientRects().length) {
        const tab = invalid.closest<HTMLElement>(".tab")?.dataset.tab;
        if (tab) content.querySelector<HTMLButtonElement>(`button[data-tab="${tab}"]`)?.click();
        ui.notifications?.error((invalid.getAttribute("aria-label") || invalid.name || "Setting") + ": " + invalid.validationMessage);
      }
      save.form.requestSubmit(save);
    });
  }

  protected bindForm(_root: HTMLElement): void {}
  protected async saveForm(_event: Event, _data: Record<string, unknown>): Promise<void> {}
}

export function reloadCombatSettings(): Promise<void> {
  const settings = (foundry.applications as typeof foundry.applications & {
    settings: {SettingsConfig: {reloadConfirm(options: {world: boolean}): Promise<void>}};
  }).settings;
  return settings.SettingsConfig.reloadConfirm({world: true});
}

/** SettingsConfig renders a native HTMLElement in v13. */
export function onCombatSettingsRender(callback: (root: HTMLElement) => void): void {
  Hooks.on("renderSettingsConfig", (_app: unknown, element: unknown) => {
    if (element instanceof HTMLElement) callback(element);
  });
}
