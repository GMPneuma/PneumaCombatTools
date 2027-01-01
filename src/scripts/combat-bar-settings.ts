import {CombatForm} from "./combat-form.js";
import {nativeSettingRows,positionNotice} from "./display-settings.js";
import {combatBarPositionControls, COMBAT_BAR_SETTING_KEYS} from "./settings-layout.js";

const MODULE = "pneuma-combattools";
type BarSetting = typeof COMBAT_BAR_SETTING_KEYS[number];
export async function saveCombatBarSetting(id:string,value:unknown):Promise<void> {
  const key = id.slice(MODULE.length + 1) as BarSetting;
  if (!id.startsWith(MODULE + ".") || !COMBAT_BAR_SETTING_KEYS.includes(key)) throw Error("Unknown Combat Bar setting.");
  const setting = game.settings!.settings.get(id as keyof SettingConfig);
  if (!setting || setting.scope === "world" && !game.user?.can("SETTINGS_MODIFY")) throw Error("You cannot change this setting.");
  if (key === "combatBarTurnGlow" && (typeof value !== "string" || !/^#[0-9a-f]{6}$/i.test(value))) throw Error("Invalid turn glow color.");
  if (setting.type === Boolean) {
    if (typeof value !== "boolean") throw Error("Invalid checkbox value.");
  } else if (setting.choices && !Object.hasOwn(setting.choices,String(value))) throw Error("Invalid setting choice.");
  if (game.settings!.get(MODULE,key) !== value) await game.settings!.set(MODULE,key,value as never);
}

export class CombatBarSettings extends CombatForm {
  constructor(){super({});}
  static override get DEFAULT_OPTIONS() { return { id: "pneuma-combat-bar-settings", window: { title: "Combat Bar", resizable: false }, position: { width: 460, height: "auto" }, classes: ["pneuma-combat-bar-settings"] }; }
  static override PARTS = { content: { template: "modules/pneuma-combattools/templates/combat-bar-settings.hbs", scrollable: [".pneuma-form-body"] } };
  protected override async _prepareContext() {return {settings:nativeSettingRows(document.documentElement.hasAttribute("data-pvt-dock-available") ? COMBAT_BAR_SETTING_KEYS.filter(key => key !== "combatBarFullWidth" && key !== "combatBarResizeMacros") : COMBAT_BAR_SETTING_KEYS),rootId:this.id};}
  protected override bindForm(root: HTMLElement) {
    super.bindForm(root);
    combatBarPositionControls(root);positionNotice(root);
    const artwork = root.querySelector<HTMLSelectElement>('select[name="pneuma-combattools.combatBarArtwork"]');
    const unlinked = root.querySelector('[name="pneuma-combattools.combatBarUnlinkedTokenArt"]')?.closest<HTMLElement>(".form-group");
    if (artwork && unlinked) {
      const sync = () => { unlinked.hidden = artwork.value !== "actor"; };
      artwork.addEventListener("change", sync);
      sync();
    }
    root.querySelectorAll<HTMLInputElement|HTMLSelectElement>("input[name], select[name]").forEach(input => {
      input.addEventListener("change",()=>{
        const value=input instanceof HTMLInputElement && input.type==="checkbox"?input.checked:input.value;
        input.disabled=true;
        void saveCombatBarSetting(input.name,value).catch(error=>{
          ui.notifications!.error(String(error));
          void this.render();
        }).finally(()=>{input.disabled=false;});
      });
    });
    root.querySelector("[data-close]")?.addEventListener("click",()=>{void this.close();});
  }
  protected override async saveForm(_event:Event,_data:Record<string,unknown>) {}
}
let editor:CombatBarSettings|undefined;
export function openCombatBarSettings():void {
  editor??=new CombatBarSettings();
  // Foundry focuses after the asynchronous render has created the window element.
  void editor.render({force:true}).then(app => app.bringToFront());
}

export function registerCombatBarSettings():void{
 for(const key of COMBAT_BAR_SETTING_KEYS){if(key==="combatBarDefaultMovement")continue;const setting=game.settings!.settings.get(MODULE+"."+key as keyof SettingConfig);if(setting)setting.config=false;}
 game.settings!.registerMenu(MODULE,"combatBarSettings",{name:"Combat Bar",label:"Configure",hint:"Position, portrait artwork, size, current turn glow and tooltip instructions.",icon:"fas fa-users",type:CombatBarSettings,restricted:false});
}
