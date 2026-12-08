import {CombatForm} from "../combat-form.js";
import { MODULE, type QuickhackMode } from "./availability.js";
import { DEFAULT_ROUTING_CONFIG, normalizeRoutingConfig, type RoutingConfig } from "./routing-config.js";

declare global {
  interface SettingConfig {
    "pneuma-combattools.quickhackEnabled": boolean;
    "pneuma-combattools.quickhackRequireNeuroport": boolean;
    "pneuma-combattools.quickhackMode": QuickhackMode;
    "pneuma-combattools.quickhackRouting": RoutingConfig;
  }
}
export const label = (key: string, data: Record<string, string | number> = {}) =>
  game.i18n!.format("PNEUMA_COMBAT_TOOLS.Quickhack." + key, Object.fromEntries(Object.entries(data).map(([name, value]) => [name, String(value)])));
export const enabled = () => game.system?.id === "cyberpunk-red-core"
  && game.settings!.get(MODULE, "quickhackEnabled");
export const mode = () => game.settings!.get(MODULE, "quickhackMode");
export const routing = () => normalizeRoutingConfig(game.settings!.get(MODULE, "quickhackRouting"));

import {CustomQuickhackSettings} from "./custom-settings.js";

class QuickhackSettings extends CombatForm {
  constructor() { super({}); }
  static override get DEFAULT_OPTIONS() { return { id: "pneuma-quickhack-settings", window: { title: "QuickHack settings", resizable: true }, position: { width: 610 }, form: { closeOnSubmit: true } }; }
  static override PARTS = { content: { template: `modules/${MODULE}/templates/quickhack-settings.hbs`, scrollable: [".pneuma-form-body"] } };
  protected override async _prepareContext() {
    const config = routing();
    const rows = [
      { key: "npcToPlayerJackInAudience", title: "Who sees a detected Jack-In?", choices: { targetOwners: "Only the Target and GM", public: "Everyone" } },
      { key: "npcToPlayerJackInShowTotals", title: "Roll totals", choices: { true: "Show totals", false: "Hide totals" } },
      { key: "npcToPlayerJackInRevealAttacker", title: "Attacker identity", choices: { true: "Show NPC name", false: "Unknown Netrunner" } },
      { key: "npcToPlayerQuickhackAudience", title: "Who sees the QuickHack?", choices: { targetOwners: "Only the Target and GM", public: "Everyone" } },
      { key: "npcToPlayerQuickhackRevealAttacker", title: "Attacker identity", choices: { true: "Show NPC name", false: "Unknown Netrunner" } },
      { key: "playerToNpcJackInAudience", title: "Who sees NPC awareness?", choices: { sourceOwners: "Only the Attacker and GM", public: "Everyone", gm: "Only GM" } },
    ].map(row => ({ ...row, value: String(config[row.key as keyof RoutingConfig]) }));
    return {requireNeuroport:game.settings!.get(MODULE,"quickhackRequireNeuroport"),mode:mode(),modes:{raw:"RAW",owned:"Must Buy QuickHack",loaded:"Must Be Loaded in Equipped Cyberdeck"}, groups: [
      {title:"NPC → Player: Jack-In", rows:rows.slice(0,3)},
      {title:"NPC → Player: QuickHack", rows:rows.slice(3,5)},
      {title:"Player → NPC: Jack-In", rows:rows.slice(5)},
    ] };
  }
  protected override async saveForm(_event: Event, data: Record<string, unknown>) {
    if (!game.user!.isGM) return;
    await game.settings!.set(MODULE,"quickhackRequireNeuroport",data.requireNeuroport === true);
    if(["raw","owned","loaded"].includes(String(data.mode)))await game.settings!.set(MODULE,"quickhackMode",data.mode as QuickhackMode);
    await game.settings!.set(MODULE, "quickhackRouting", normalizeRoutingConfig({
      npcToPlayerJackInAudience: String(data.npcToPlayerJackInAudience),
      npcToPlayerJackInShowTotals: data.npcToPlayerJackInShowTotals === "true",
      npcToPlayerJackInRevealAttacker: data.npcToPlayerJackInRevealAttacker === "true",
      npcToPlayerQuickhackAudience: String(data.npcToPlayerQuickhackAudience),
      npcToPlayerQuickhackRevealAttacker: data.npcToPlayerQuickhackRevealAttacker === "true",
      playerToNpcJackInAudience: String(data.playerToNpcJackInAudience),
    }));
  }
}
export function registerQuickhackSettings(refresh: () => void) {
  game.settings!.register<SettingConfig["pneuma-combattools.customQuickhacks"], typeof MODULE, "customQuickhacks">(MODULE,"customQuickhacks",{scope:"world",config:false,type:Array,default:[],onChange:refresh});
  game.settings!.register<boolean, typeof MODULE, "quickhackRequireNeuroport">(MODULE, "quickhackRequireNeuroport", { name: "Hide QuickHack menu without installed Neuroport",
    scope: "world", config: false, type: Boolean, default: false, onChange: refresh });
  game.settings!.register<boolean, typeof MODULE, "quickhackEnabled">(MODULE, "quickhackEnabled", { name: "Enable QuickHack", hint: "Enable QuickHack controls, rolls, effects and macros.",
    scope: "world", config: true, type: Boolean, default: true, onChange: refresh });
  game.settings!.register<string, typeof MODULE, "quickhackMode">(MODULE, "quickhackMode", { name: "QuickHack rules mode", scope: "world", config: false,
    type: String, default: "raw", choices: { raw: "RAW", owned: "Must Buy QuickHack", loaded: "Must Be Loaded in Equipped Cyberdeck" }, onChange: refresh });
  const quickhackRoutingField = new foundry.data.fields.ObjectField();
  game.settings!.register<typeof quickhackRoutingField, typeof MODULE, "quickhackRouting">(MODULE, "quickhackRouting", { scope: "world", config: false,
    type: quickhackRoutingField, default: DEFAULT_ROUTING_CONFIG });
  game.settings!.registerMenu(MODULE, "quickhackMessages", { name: "QuickHack settings", label: "Configure", hint: "Rules mode, message visibility, totals and attacker identity.", icon: "fas fa-comments", type: QuickhackSettings, restricted: true });
  game.settings!.registerMenu(MODULE,"customQuickhackMenu",{name:"Custom Quickhacks",label:"Manage Custom Quickhacks",hint:"Add, edit or delete custom quickhacks for this world.",icon:"fas fa-list",type:CustomQuickhackSettings,restricted:true});
}
