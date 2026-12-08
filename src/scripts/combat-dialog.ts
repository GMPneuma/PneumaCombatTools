interface CombatDialogButton {
  label: string;
  callback?: (root: HTMLElement) => unknown;
  type?: "button" | "submit";
}

interface CombatDialogOptions {
  title: string;
  content: string;
  buttons?: Record<string, CombatDialogButton>;
  default?: string;
  render?: (root: HTMLElement) => void;
  close?: () => void;
}

interface DialogPosition {
  width?: number;
  height?: number | "auto";
  classes?: string[];
}

function styleRollDialog(element: HTMLElement) {
  if (element.classList.contains("pneuma-roll-dialog")) {
    element.querySelector(".dialog-form")?.classList.add("dialog-sheet");
    element.querySelectorAll("button").forEach(button => button.classList.add("cpr-dialog-button"));
  }
}

export function combatDialog(config: CombatDialogOptions, position: DialogPosition = {}) {
  const {DialogV2} = foundry.applications.api;
  const buttons = config.buttons && Object.keys(config.buttons).length
    ? config.buttons : {close: {label: "Close", type: "button"} as CombatDialogButton};
  const app = new DialogV2({
    window: {title: config.title},
    position: {width: position.width ?? 400, height: position.height ?? "auto"},
    classes: ["pneuma-combat-dialog", ...(position.classes ?? [])],
    form: {closeOnSubmit: false},
    content: config.content,
    buttons: Object.entries(buttons).map(([action, button]) => ({
      action, label: button.label, type: button.type ?? "submit",
      default: config.default === action,
      async callback() {
        try {
          const form = app.element.querySelector<HTMLFormElement>(".dialog-form");
          if (action !== "cancel" && action !== "close" && form && !form.reportValidity()) return;
          if (await button.callback?.(app.element) !== false) await app.close();
        } catch (error) {
          ui.notifications?.error(error instanceof Error ? error.message : String(error));
        }
      },
    })),
  });
  app.addEventListener("render", () => {
    styleRollDialog(app.element);
    config.render?.(app.element);
  });
  if (config.close) app.addEventListener("close", config.close, {once: true});
  return app;
}

export async function promptCombatDialog<T>(config: Pick<CombatDialogOptions, "title" | "content" | "render"> & {
  label: string;
  callback: (root: HTMLElement) => T | Promise<T>;
  options?: DialogPosition;
}): Promise<T | null> {
  let submitted: HTMLElement | undefined;
  const options = {
    window: {title: config.title}, content: config.content, rejectClose: false,
    position: {width: config.options?.width ?? 400, height: config.options?.height ?? "auto"},
    classes: ["pneuma-combat-dialog", ...(config.options?.classes ?? [])],
    render: (_event, dialog) => {
      styleRollDialog(dialog.element);
      config.render?.(dialog.element);
    },
    ok: {label: config.label, callback: (_event, _button, dialog) => { submitted = dialog.element; }},
  } satisfies foundry.applications.api.DialogV2.PromptConfig;
  await foundry.applications.api.DialogV2.prompt(options);
  return submitted ? await config.callback(submitted) : null;
}

export function refreshCombatDialog(app: ReturnType<typeof combatDialog>, content: string): void {
  Object.assign(app.options, {content: (foundry.utils as typeof foundry.utils & {cleanHTML(html: string): string}).cleanHTML(content)});
  void app.render();
}

export async function confirmCombatDialog(title: string, content: string): Promise<boolean> {
  const result = await foundry.applications.api.DialogV2.confirm({
    window: {title}, content, classes: ["pneuma-combat-dialog"],
    yes: {default: false}, no: {default: true}, rejectClose: false,
  });
  return result === true;
}
