import {reloadCombatSettings} from "./combat-form.js";
import {CombatForm} from "./combat-form.js";
import { criticalMethods, type CriticalMethod } from "./critical-injury.js";

const MODULE = "pneuma-combattools";
class CriticalInjurySettings extends CombatForm {
  constructor() { super({}); }
  static override get DEFAULT_OPTIONS() { return { id: "pneuma-critical-injury-settings", window: { title: "Critical injuries" }, position: { width: 420 }, form: { closeOnSubmit: true } }; }
  static override PARTS = { content: { template: "modules/pneuma-combattools/templates/critical-injury-settings.hbs", scrollable: [".pneuma-form-body"] } };
  protected override async _prepareContext() {
    return { rows: Object.entries(criticalMethods).map(([method, label]) => ({
      key: "critical" + method, label,
      enabled: game.settings!.get(MODULE, `critical${method as CriticalMethod}`),
    })) };
  }
  protected override async saveForm(_event: Event, data: Record<string, unknown>) {
    if (!game.user!.isGM) return;
    let changed = false;
    for (const method of Object.keys(criticalMethods) as CriticalMethod[]) {
      const key = `critical${method}` as const;
      const value = data[key] === true;
      if (game.settings!.get(MODULE, key) === value) continue;
      await game.settings!.set(MODULE, key, value);
      changed = true;
    }
    if (changed) await reloadCombatSettings();
  }
}
export function registerCriticalSettings(): void {
  for (const [method, label] of Object.entries(criticalMethods)) {
    game.settings!.register<boolean, typeof MODULE, `critical${CriticalMethod}`>(MODULE, `critical${method as CriticalMethod}`, {
      name: "Critical injuries: " + label,
      scope: "world", config: false, type: Boolean, default: method !== "Quickhack", requiresReload: true,
    });
  }
  game.settings!.registerMenu(MODULE, "criticalInjuries", {
    name: "Critical injuries", label: "Configure damage types",
    hint: "Choose which damage types allow critical injuries.",
    icon: "fas fa-beer-mug-empty pneuma-homebrew-rule-icon", type: CriticalInjurySettings, restricted: true,
  });
}
