import {CombatForm, onCombatSettingsRender} from "./combat-form.js";
type Qualifier = { qualifies: boolean; free: boolean; stacks: boolean };
export interface EvasionHomebrew {
  reflex: Qualifier; coprocessor: Qualifier; solo: Qualifier;
  anyone?: Qualifier;
  rule: keyof typeof rules;
  luckCost: number;
}

declare global {
  interface SettingConfig {
    "pneuma-combattools.skipIneligibleEvasion": boolean;
    "pneuma-combattools.npcAutoEvasion": boolean;
    "pneuma-combattools.evasionEligibility": "raw" | "none" | "custom";
    "pneuma-combattools.evasionHomebrew": EvasionHomebrew | null;
  }
}
const MODULE = "pneuma-combattools";
const label = (key: string) => game.i18n!.localize("PNEUMA_COMBAT_TOOLS." + key);
const rows = ["reflex", "coprocessor", "solo", "anyone"] as const;
const rules = { flat: "EvasionRuleFlat", cumulative: "EvasionRuleCumulative", cumulative2: "EvasionRuleCumulative2",
  luckAfterFree: "EvasionRuleLuckAfterFree", noAdditional: "EvasionRuleNoAdditional" } as const;

export function homebrew(): EvasionHomebrew {
  const free={qualifies:true,free:true,stacks:false};
  const disabled={qualifies:false,free:false,stacks:false};
  return game.settings!.get(MODULE,"evasionHomebrew") ?? {reflex:free,coprocessor:{...free},solo:disabled,anyone:{...disabled},rule:"flat",luckCost:1};
}

class EvasionHomebrewForm extends CombatForm {
  constructor() { super({}); }
  static override get DEFAULT_OPTIONS() { return { id: "pneuma-evasion-homebrew", window: { title: label("EvasionConfigure") }, position: { width: 610 }, form: { closeOnSubmit: true } }; }
  static override PARTS = { content: { template: "modules/" + MODULE + "/templates/evasion-homebrew.hbs", scrollable: [".pneuma-form-body"] } };
  protected override async _prepareContext() {
    const data = homebrew();
    return { rows: rows.map(key => ({ key, homebrew: key === "solo", label: label("EvasionRow" + key), ...data[key] })),
      rules: Object.fromEntries(Object.entries(rules).map(([key, value]) => [key, label(value)])),
      rule: data.rule, luckCost: data.luckCost };
  }
  protected override bindForm(root: HTMLElement) {
    super.bindForm(root);
    for (const key of rows) {
      const qualifies = root.querySelector<HTMLInputElement>("[name=\x22" + key + ".qualifies\x22]")!;
      const free = root.querySelector<HTMLInputElement>("[name=\x22" + key + ".free\x22]")!;
      const stacks = root.querySelector<HTMLInputElement>("[name=\x22" + key + ".stacks\x22]")!;
      const syncRow = () => {
        if (!qualifies.checked) free.checked = false;
        free.disabled = !qualifies.checked;
        const canStack = qualifies.checked && free.checked;
        if (!canStack) stacks.checked = false;
        stacks.disabled = !canStack;
      };
      qualifies.addEventListener("change", syncRow);
      free.addEventListener("change", syncRow);
      syncRow();
    }
    const select = root.querySelector<HTMLSelectElement>('[name="rule"]')!;
    const luck = root.querySelector<HTMLInputElement>('[name="luckCost"]')!;
    const sync = () => { luck.disabled = select.value !== "luckAfterFree"; };
    select.addEventListener("change", sync);
    sync();
  }
  protected override async saveForm(_event: Event, data: Record<string, unknown>) {
    if (!game.user!.isGM) return;
    const rule = String(data.rule);
    if (!Object.hasOwn(rules, rule)) throw new Error("Invalid evasion rule");
    const luckCost = rule === "luckAfterFree" ? Number(data.luckCost) : homebrew().luckCost;
    if (!Number.isInteger(luckCost) || luckCost < 1) throw new Error(label("EvasionLuckInvalid"));
    const qualifiers = Object.fromEntries(rows.map(key => [key, {
      qualifies: !!data[key + ".qualifies"],
      free: !!data[key + ".qualifies"] && !!data[key + ".free"],
      stacks: !!data[key + ".qualifies"] && !!data[key + ".free"] && !!data[key + ".stacks"],
    }])) as Pick<EvasionHomebrew, typeof rows[number]>;
    await game.settings!.set(MODULE, "evasionHomebrew", {
      ...qualifiers, rule: rule as EvasionHomebrew["rule"], luckCost,
    });
  }
}

/** Shared settings for Combat Tools ranged-evasion resolution. */
export function automaticNPCEvasion(actor:Actor):boolean {
  if (!game.settings!.get(MODULE,"npcAutoEvasion") || actor.hasPlayerOwner) return false;
  const mode=game.settings!.get(MODULE,"evasionEligibility");
  return mode==="raw" || mode==="custom";
}
export function registerEvasionSettings() {
  game.settings!.register<boolean, typeof MODULE, "skipIneligibleEvasion">(MODULE,"skipIneligibleEvasion",{name:"Skip ineligible evasion",hint:"Resolve targets with no evasion or alternate area defense against the attack DV.",scope:"world",config:true,type:Boolean,default:true});
  game.settings!.register<boolean, typeof MODULE, "npcAutoEvasion">(MODULE,"npcAutoEvasion",{name:"Automatic NPC evasion",hint:"Eligible NPCs automatically roll under RAW or Homebrew, including penalties. The GM decides when evasion costs LUCK or area rules use MOVE, borrowing or Cover Up. Player-owned actors always choose.",scope:"world",config:true,type:Boolean,default:false});
  game.settings!.register<"raw" | "none" | "custom", typeof MODULE, "evasionEligibility">(MODULE, "evasionEligibility", {
    scope: "world", config: true, name: "PNEUMA_COMBAT_TOOLS.EvasionEligibilityName",
    hint: "PNEUMA_COMBAT_TOOLS.EvasionEligibilityHint", type: String, default: "raw",
    choices: { raw: "PNEUMA_COMBAT_TOOLS.EvasionEligibilityRAW", none: "PNEUMA_COMBAT_TOOLS.EvasionEligibilityNone", custom: "PNEUMA_COMBAT_TOOLS.EvasionHomebrewLabel" },
  });
  const homebrewField = new foundry.data.fields.ObjectField({nullable: true, initial: null});
  game.settings!.register<typeof homebrewField, typeof MODULE, "evasionHomebrew">(MODULE, "evasionHomebrew", {
    scope: "world", config: false, default: null, type: homebrewField,
  });
  game.settings!.registerMenu(MODULE, "configureEvasion", {
    name: "PNEUMA_COMBAT_TOOLS.EvasionConfigure", label: "PNEUMA_COMBAT_TOOLS.EvasionHomebrewLabel",
    hint: "", icon: "fas fa-beer-mug-empty pneuma-homebrew-rule-icon", type: EvasionHomebrewForm, restricted: true,
  });
  onCombatSettingsRender(root => {
    const select = root.querySelector<HTMLSelectElement>('[name="pneuma-combattools.evasionEligibility"]');
    const button = root.querySelector<HTMLButtonElement>('button[data-key="pneuma-combattools.configureEvasion"]');
    if (!select || !button || select.dataset.pneumaEvasionBound) return;
    select.dataset.pneumaEvasionBound = "true";
    const menuRow = button.closest(".form-group");
    const fields = select.closest(".form-fields");
    if (fields) {
      fields.classList.add("pneuma-evasion-controls");
      fields.append(button);
      if (menuRow !== select.closest(".form-group")) menuRow?.remove();
    }
    const npc = root.querySelector<HTMLInputElement>('[name="pneuma-combattools.npcAutoEvasion"]');
    const sync = () => {
      button.disabled = select.value !== "custom" || !game.user!.isGM;
      if (npc) npc.disabled = select.value === "none" || !game.user!.isGM;
    };
    select.addEventListener("change", sync);
    sync();
  });
}
