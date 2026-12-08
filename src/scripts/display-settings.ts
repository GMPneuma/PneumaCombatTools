import {CombatForm} from "./combat-form.js";
import {validMode} from "./combat-bar-state.js";
const MODULE="pneuma-combattools";
export const BIOMONITOR_KEYS=["eyeHUDDock","crewHUDIntegration","biomonitorShowHP","forcePlayerHUDAnimations","eyeHUDAnimateMessages","biomonitorFlashSeconds","messageAlertSound","messageAlertVolume"];
export const TOKEN_HUD_KEYS=["targetedRightClick","tightHUD","hudScale","iconColor","statusIconScale"];
/** Use native fields for the settings offered in more than one window. */
export function nativeSettingRows(keys: readonly string[]) {
  const fields = foundry.data.fields;
  return keys.flatMap(key => {
    const id = (MODULE + "." + key) as keyof SettingConfig;
    const setting = game.settings!.settings.get(id);
    if (!setting || (setting.scope === "world" && !game.user?.can("SETTINGS_MODIFY"))) return [];
    if (key === "crewHUDIntegration" && !game.modules?.get("pneuma-crewtools")?.active) return [];
    if (key === "eyeHUDAnimateMessages" && !game.user?.isGM && game.settings!.get(MODULE, "forcePlayerHUDAnimations")) return [];
    if ((key === "yourTurnSound" || key === "yourTurnVolume") && !game.user?.isGM) return [];
    const field = (key === "messageAlertSound" || key === "yourTurnSound") ? new fields.FilePathField({categories: ["AUDIO"], blank: true})
      : setting.type instanceof fields.DataField ? setting.type
      : setting.type === Boolean ? new fields.BooleanField()
      : setting.type === Number ? new fields.NumberField({...(setting.range as {min?: number; max?: number; step?: number} | undefined), choices: setting.choices as Record<number, string> | undefined})
      : new fields.StringField({choices: setting.choices});
    field.name = id;
    field.label ||= game.i18n!.localize(String(setting.name ?? ""));
    field.hint ||= game.i18n!.localize(String(setting.hint ?? ""));
    const value = game.settings!.get(MODULE, key as never);
    return [{field, value: key === "combatBarDefaultMovement" ? validMode(value) : value}];
  });
}
export function positionNotice(root:HTMLElement):void{
 const note=document.createElement("p");note.className="notes";note.dataset.positionConflict="";
 note.textContent="The combat bar at top right moves Biomonitor to top left. Changing the bar position restores your saved Biomonitor position.";
 const update=()=>{const dock=root.querySelector<HTMLSelectElement>('[name="pneuma-combattools.combatBarDock"]')?.value??game.settings!.get(MODULE,"combatBarDock");const biomonitor=root.querySelector<HTMLSelectElement>('[name="pneuma-combattools.eyeHUDDock"]')?.value??game.settings!.get(MODULE,"eyeHUDDock");note.hidden=dock!=="top-right"||biomonitor!=="right";};
 root.querySelector('[data-position-conflict]')?.remove();root.querySelector(".pneuma-form-body")?.append(note);root.addEventListener("change",update);update();
}
class DisplaySettings extends CombatForm{
 protected keys:readonly string[]=[];
 constructor(){super({});}
 static override get DEFAULT_OPTIONS() { return { position: { width: 480, height: "auto" } }; }
  static override PARTS = { content: { template: `modules/${MODULE}/templates/combat-bar-settings.hbs`, scrollable: [".pneuma-form-body"] } };
 protected override async _prepareContext(){return {settings:nativeSettingRows(this.keys),rootId:this.id};}
 protected override bindForm(root: HTMLElement) {
    super.bindForm(root);if(this.keys.includes("eyeHUDDock"))positionNotice(root);let writes=Promise.resolve();root.querySelectorAll<HTMLElement & {name:string;value:unknown}>("input[name], select[name], range-picker[name], color-picker[name], file-picker[name]").forEach(input=>input.addEventListener("change",()=>{
 const key=input.name.slice(MODULE.length+1);if(!this.keys.includes(key))return;
 const setting=game.settings!.settings.get(input.name as keyof SettingConfig);if(!setting||(setting.scope === "world"&&!game.user?.can("SETTINGS_MODIFY")))return;
 const value=setting.type===Boolean?(input as HTMLInputElement).checked:setting.type===Number?Number(input.value):input.value;
 writes=writes.then(async()=>{await game.settings!.set(MODULE,key as never,value as never);}).catch(error=>{ui.notifications!.error(String(error));void this.render();});
 }));root.querySelector('[data-close]')?.addEventListener("click",()=>{void this.close();});}
 protected override async saveForm(_event:Event,_data:Record<string,unknown>){}
}
function addSoundPreview(root: HTMLElement, soundKey: string, volumeKey: string): void {
  if (!game.user?.isGM) return;
  const path=root?.querySelector<HTMLElement & {value: string}>(`file-picker[name="${MODULE}.${soundKey}"]`),volume=root?.querySelector<HTMLInputElement>(`[name="${MODULE}.${volumeKey}"]`);
  if(!path||!volume)return;
  const play=document.createElement("button");play.type="button";play.innerHTML='<i class="fas fa-play" aria-hidden="true"></i> Play';
  play.addEventListener("click",async()=>{const src=path.value.trim();if(!src){ui.notifications!.warn("Choose a sound file to preview.");return;}play.disabled=true;
   try{await foundry.audio.AudioHelper.play({src,volume:Math.min(1,Math.max(0,Number(volume.value))),loop:false},false);}catch(error){ui.notifications!.error("Sound preview failed: "+String(error));}finally{play.disabled=false;}
  });volume.closest(".form-fields")?.append(play);
}
class BiomonitorSettings extends DisplaySettings{
 protected override keys=BIOMONITOR_KEYS;
 static override get DEFAULT_OPTIONS() { return { ...super.DEFAULT_OPTIONS, id: "pneuma-biomonitor-settings", window: { title: "Biomonitor" } }; }
 protected override bindForm(root: HTMLElement) {
    super.bindForm(root);
    addSoundPreview(root, "messageAlertSound", "messageAlertVolume");

 }
}
const TURN_OPTION_KEYS = ["turnMarkerForceDefault", "turnMarkerDisableAnimation", "nextTurnMarker", "turnPopups", "yourTurnSound", "yourTurnVolume"];
class TurnIndicatorOptions extends DisplaySettings {
 protected override keys = TURN_OPTION_KEYS;
 static override get DEFAULT_OPTIONS() { return { ...super.DEFAULT_OPTIONS, id: "pneuma-turn-indicator-options", window: { title: "Turn Indicator Options" } }; }
 protected override bindForm(root: HTMLElement) {
   super.bindForm(root);
   addSoundPreview(root, "yourTurnSound", "yourTurnVolume");
 }
}
class TokenHUDSettings extends DisplaySettings{protected override keys=TOKEN_HUD_KEYS;static override get DEFAULT_OPTIONS() { return { ...super.DEFAULT_OPTIONS, id: "pneuma-token-hud-settings", window: { title: "Token HUD" } }; }}
export function registerDisplaySettings(){
 game.keybindings!.register(MODULE, "toggleFoundryTheme", {
   name: "Toggle Cyberpunk RED light and dark theme",
   hint: "Switch the Cyberpunk RED system theme between light and dark on this client.",
   editable: [{ key: "KeyX", modifiers: ["ALT", "SHIFT"] }],
   repeat: false,
   onDown: () => {
     const settings = game.settings!;
     const current = settings.get("cyberpunk-red-core", "theme");
     const effectiveTheme = current === "light" || current === "dark"
       ? current
       : document.documentElement.dataset.cprTheme;
     const next = effectiveTheme === "dark" ? "light" : "dark";
     void settings.set("cyberpunk-red-core", "theme", next).catch(error => {
       console.error(MODULE + " | Could not change Cyberpunk RED theme", error);
       ui.notifications?.error("Could not change Cyberpunk RED theme.");
     });
     return true;
   },
 });
 for(const key of [...BIOMONITOR_KEYS,...TOKEN_HUD_KEYS,...TURN_OPTION_KEYS]){const setting=game.settings!.settings.get(`${MODULE}.${key}` as keyof SettingConfig);if(setting)setting.config=false;}
 game.settings!.registerMenu(MODULE,"turnIndicatorOptions",{name:"Turn Indicator Options",label:"Options",hint:"Configure indicator behavior and turn alerts.",icon:"fas fa-sliders",type:TurnIndicatorOptions,restricted:false});
 game.settings!.registerMenu(MODULE,"biomonitorSettings",{name:"Biomonitor",label:"Configure",hint:"Position, HP numbers, integration and animations.",icon:"fas fa-heart-pulse",type:BiomonitorSettings,restricted:false});
 game.settings!.registerMenu(MODULE,"tokenHUDSettings",{name:"Token HUD",label:"Configure",hint:"Size, spacing, icon color and right-click behavior.",icon:"fas fa-sliders",type:TokenHUDSettings,restricted:false});
}
