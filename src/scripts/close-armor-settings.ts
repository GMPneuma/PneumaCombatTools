import {CombatForm} from "./combat-form.js";
import {closeArmorRules,closeTypes} from "./close-armor.js";
const MODULE="pneuma-combattools";
class CloseArmorForm extends CombatForm {
  constructor(){super({});}
  static override get DEFAULT_OPTIONS() { return { id: "pneuma-close-armor-settings", window: { title: "Close Combat Armor Rules (Pneuma Homebrew)" }, position: { width: 420 }, form: { closeOnSubmit: true } }; }
  static override PARTS = { content: { template: "modules/pneuma-combattools/templates/close-armor.hbs", scrollable: [".pneuma-form-body"] } };
  protected override async _prepareContext(){
    const rules=closeArmorRules();
    return {rows:Object.entries(closeTypes).map(([key,label])=>({key,label,...rules[key as keyof typeof rules]}))};
  }
  protected override async saveForm(_event:Event,data:Record<string,unknown>){
    if(!game.user?.isGM)return;
    const rules=closeArmorRules();
    const next={...rules};
    for(const key of Object.keys(closeTypes) as (keyof typeof rules)[])next[key]={half:!!data[key+"Half"],ablate:!!data[key+"Ablate"]};
    await game.settings!.set(MODULE,"closeArmor",next);
  }
}
export function registerCloseArmor(){
  const closeArmorField = new foundry.data.fields.ObjectField({nullable:true,initial:null});
  game.settings!.register<typeof closeArmorField, typeof MODULE, "closeArmor">(MODULE,"closeArmor",{scope:"world",config:false,default:null,
    type:closeArmorField});
  game.settings!.registerMenu(MODULE,"closeArmorMenu",{name:"Close Combat Armor Rules",label:"Configure",hint:"Set half armor and armor ablation by attack type.",icon:"fas fa-shield-halved",type:CloseArmorForm,restricted:true});
}
