import {CombatForm} from "./combat-form.js";
import {empBehavior,normalizeEmpBehavior} from "./emp-behavior.js";
const MODULE="pneuma-combattools";
export class EmpSettingsForm extends CombatForm {
  constructor(){super({});}
  static override get DEFAULT_OPTIONS() { return { id: "pneuma-emp-settings", window: { title: "EMP Effect behavior", resizable: false }, position: { width: 530, height: "auto" }, form: { closeOnSubmit: true } }; }
  static override PARTS = { content: { template: "modules/pneuma-combattools/templates/emp-settings.hbs", scrollable: [".pneuma-form-body"] } };
  protected override async _prepareContext(){
    const values=empBehavior();
    const immunity=String(game.settings!.get(MODULE,"empImmunity")??"");
    return {...values,frameConfigured:values.frameNoMove||values.frameReduceMove||values.frameActionPenalty,protectionConfigured:values.hardened!=="exclude"||!!immunity.trim(),foundationWeights:{equal:"Standard Weight","foundation-more":"2× Weight","foundation-less":"½ Weight"},hardenedMethods:{exclude:"Exclude from selection",consume:"Include; use pick with no effect"},profiles:(["gm","player"] as const).map(side=>({
      side,title:side==="gm"?"When GM picks":"When player picks",...values[side],
      methods:side==="gm"?{manual:"GM chooses",random:"Random"}:{manual:"Choose from all items",shortlist:"Choose from shortlist",random:"Random"},
    })),immunity};
  }
  protected override bindForm(root: HTMLElement) {
    super.bindForm(root);
    const update=()=>{
      const checked=(name:string)=>!!root.querySelector<HTMLInputElement>(`[name="${name}"]`)?.checked;
      for(const [selector,visible] of [["[data-frame-movement]",!checked("frameNoMove")],["[data-frame-reduction]",checked("frameReduceMove")],["[data-frame-penalty]",checked("frameActionPenalty")]] as const){
        const element=root.querySelector<HTMLElement>(selector);if(element)element.hidden=!visible;
      }
      const weights=root.querySelector<HTMLElement>("[data-foundation-weight]");
      if(weights)weights.hidden=!root.querySelector<HTMLInputElement>('[name="includeFoundational"]')?.checked;
      root.querySelectorAll<HTMLElement>("[data-emp-profile]").forEach(section=>{
      const method=section.querySelector<HTMLSelectElement>("[data-method]")?.value;
      section.querySelectorAll<HTMLElement>("[data-random-options]").forEach(el=>el.hidden=method==="manual");
      section.querySelectorAll<HTMLElement>("[data-shortlist-options]").forEach(el=>el.hidden=method!=="shortlist");
    });
    };
    root.addEventListener("change",update);update();
  }
  protected override async saveForm(_event:Event,data:Record<string,unknown>){
    if(!game.user?.isGM)throw Error("Only the GM can configure EMP behavior.");
    const expanded=foundry.utils.expandObject(data);
    await game.settings!.set(MODULE,"empBehavior",normalizeEmpBehavior(expanded));
    await game.settings!.set(MODULE,"empImmunity",String(data.immunity??""));
  }
}
export function registerEmpSettings(){
  const empBehaviorField = new foundry.data.fields.ObjectField();
  game.settings!.register<typeof empBehaviorField, typeof MODULE, "empBehavior">(MODULE,"empBehavior",{scope:"world",config:false,
    type:empBehaviorField,default:{...normalizeEmpBehavior({})}});
  game.settings!.registerMenu(MODULE,"empBehaviorMenu",{name:"EMP Effect behavior",label:"Configure",
    hint:"GM and player selection methods, random weighting, and limited player shortlists.",
    icon:"fas fa-beer-mug-empty pneuma-homebrew-rule-icon",type:EmpSettingsForm,restricted:true});
}
