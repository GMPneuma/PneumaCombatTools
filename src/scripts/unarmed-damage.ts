import {CombatForm} from "./combat-form.js";
import {registerNativeWrapper} from "./native-wrappers.js";
import {allActors} from "./shared.js";

const MODULE = "pneuma-combattools";
const defaults = {two: 5, three: 7, four: 11};
type Thresholds = typeof defaults;
declare global { interface SettingConfig { "pneuma-combattools.unarmedDamage": Thresholds } }

function valid({two, three, four}: Thresholds): boolean {
  return [two, three, four].every(Number.isSafeInteger) && two > 0 && two < three && three < four;
}

class UnarmedDamageForm extends CombatForm {
  constructor() { super({}); }
  static override DEFAULT_OPTIONS = {
    id: "pneuma-unarmed-damage", window: {title: "Brawling & Martial Arts Damage (Pneuma Homebrew)"},
    position: {width: 420}, form: {closeOnSubmit: false},
  };
  static override PARTS = {content: {template: "modules/pneuma-combattools/templates/unarmed-damage.hbs", scrollable: [".pneuma-form-body"]}};
  protected override async _prepareContext() {
    return {...game.settings!.get(MODULE, "unarmedDamage")};
  }
  protected override async saveForm(_event: Event, data: Record<string, unknown>) {
    if (!game.user?.isGM) return;
    const next = {two: Number(data.two), three: Number(data.three), four: Number(data.four)};
    if (!valid(next)) {
      ui.notifications?.warn("Enter positive whole BODY values in increasing order for 2d6, 3d6 and 4d6.");
      return;
    }
    await game.settings!.set(MODULE, "unarmedDamage", next);
    await this.close();
  }
}

interface Weapon {
  system: {weaponType?: string; unarmedAutomaticCalculation?: boolean};
  actor?: {
    system: {stats?: {body?: {value: number}}};
    itemTypes: {cyberware: {system: {type: string; isInstalled: boolean; isFoundational: boolean}}[]};
  };
  getWeaponDamage?: () => string;
}

const installed = new WeakSet<Function>();
function attach(item: Weapon) {
  const native = item.getWeaponDamage;
  if (!native || installed.has(native)) return;
  function damage(this: Weapon) {
    const original = native!.call(this);
    const {weaponType, unarmedAutomaticCalculation} = this.system;
    if (!unarmedAutomaticCalculation || (weaponType !== "unarmed" && weaponType !== "martialArts")) return original;
    const body = this.actor?.system.stats?.body?.value;
    if (body === undefined || !Number.isFinite(body)) return original;
    const rules = game.settings!.get(MODULE, "unarmedDamage");
    if (!rules || !valid(rules)) return original;
    const {two, three, four} = rules;
    if (two === defaults.two && three === defaults.three && four === defaults.four) return original;
    if (body >= four) return "4d6";
    if (body >= three) return "3d6";
    if (body >= two) return "2d6";
    const cyberarm = weaponType === "unarmed" && this.actor?.itemTypes.cyberware.some(({system}) =>
      system.type === "cyberArm" && system.isInstalled && system.isFoundational);
    return cyberarm ? "2d6" : "1d6";
  }
  installed.add(damage);
  item.getWeaponDamage = damage;
}

export function registerUnarmedDamage() {
  const field = new foundry.data.fields.ObjectField({initial: defaults});
  game.settings!.register<typeof field, typeof MODULE, "unarmedDamage">(MODULE, "unarmedDamage", {
    scope: "world", config: false, type: field, default: defaults,
  });
  game.settings!.registerMenu(MODULE, "unarmedDamageMenu", {
    name: "Brawling & Martial Arts Damage", label: "Configure", restricted: true,
    hint: "Set the minimum BODY for each automatic damage tier.", icon: "fas fa-hand-fist", type: UnarmedDamageForm,
  });
  Hooks.once("ready", () => {
    // CPR replaces getWeaponDamage each time an item prepares its mixins.
    registerNativeWrapper(CONFIG.Item.documentClass.prototype, "loadMixins", function(wrapped, ...args) {
      const result = wrapped(...args);
      attach(this);
      return result;
    }, "WRAPPER");
    for (const actor of allActors()) for (const item of actor.items) attach(item as unknown as Weapon);
  });
}
