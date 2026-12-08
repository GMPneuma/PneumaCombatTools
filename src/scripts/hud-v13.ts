export interface HUDContext extends foundry.applications.hud.TokenHUD.RenderContext, Record<string, unknown> {
  standalone?: boolean;
  selfCTH?: boolean;
  attackTitle?: string;
  quickhackStatus?: string;
}

// Foundry 13.351 supplies these two methods, which the pinned TokenHUD types omit.
export declare abstract class NativeTokenHUD extends foundry.applications.hud.TokenHUD<HUDContext> {
  bind(token: Token): Promise<void>;
  protected _getStatusEffectChoices(): Record<string, {isActive: boolean; isOverlay: boolean; cssClass: string}>;
}

export type CombatHUD = Pick<NativeTokenHUD, "element" | "rendered" | "bind" | "close" | "render" | "setPosition"> & {object?: Token};

export const tokenHUD = () => canvas?.tokens?.hud as CombatHUD | undefined;

export function updateTokenHUDHealthVisibility(root: HTMLElement, token: TokenDocument): void {
  const isHealth = (attribute?: string | null) =>
    attribute?.replace(/^system\./, "").replace(/\.value$/, "") === "derivedStats.hp";
  const fields = root.querySelectorAll<HTMLInputElement>(
    '.attribute input, input.attribute, input[data-bar], input.bar1, input.bar2, input[name^="bar1"], input[name^="bar2"], input[name*="derivedStats.hp"]',
  );
  fields.forEach(input => {
    const field = input.closest(".attribute") ?? input;
    const key = input.dataset.bar ?? field.getAttribute("data-bar")
      ?? (field.classList.contains("bar1") ? "bar1" : field.classList.contains("bar2") ? "bar2" : input.name);
    const bar = key?.split(".")[0];
    const attribute = bar === "bar1" || bar === "bar2" ? token[bar]?.attribute : undefined;
    field.classList.toggle("pneuma-token-health-field", isHealth(input.name) || isHealth(attribute));
  });
}

export function bindHUDControls<T extends HTMLElement>(
  root: HTMLElement, selector: string,
  action: (control: T, event: MouseEvent) => unknown,
): void {
  root.querySelectorAll<T>(selector).forEach(control => {
    control.addEventListener("click", event => { void action(control, event); });
  });
}
