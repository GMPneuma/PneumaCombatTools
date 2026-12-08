import {CombatForm} from "./combat-form.js";
const M="pneuma-combattools";
export class NotificationSoundSettings extends CombatForm {
  constructor(){super({});}
  static override get DEFAULT_OPTIONS() { return { id: "pneuma-notification-sounds", window: { title: "Turn Indicator — Sounds" }, position: { width: 500, height: "auto" }, form: { closeOnSubmit: true } }; }
  static override PARTS = { content: { template: "modules/pneuma-combattools/templates/notification-sounds.hbs", scrollable: [".pneuma-form-body"] } };
  protected override async _prepareContext(){return {sounds:[
    {label:"Your turn",pathKey:"yourTurnSound",volumeKey:"yourTurnVolume",path:game.settings!.get(M,"yourTurnSound"),volume:game.settings!.get(M,"yourTurnVolume")}
  ]};}
  protected override bindForm(root: HTMLElement) {
    super.bindForm(root);
    root?.querySelectorAll<HTMLButtonElement>("[data-play-sound]").forEach(button=>button.addEventListener("click",async()=>{
      if(!game.user?.isGM)return;
      const row=button.closest("fieldset")!;
      const src=row.querySelector<HTMLElement & {value: string}>('file-picker[type="audio"]')!.value.trim();
      const volume=Number(row.querySelector<HTMLInputElement>('input[type="range"]')!.value);
      if(!src){ui.notifications!.warn("Choose a sound file to preview.");return;}
      button.disabled=true;
      try{await foundry.audio.AudioHelper.play({src,volume:Math.min(1,Math.max(0,volume)),loop:false},false);}
      catch(error){ui.notifications!.error("Sound preview failed: "+(error as Error).message);}
      finally{button.disabled=false;}
    }));
  }
  protected override async saveForm(_event:Event,data:Record<string,unknown>){
    if(!game.user?.isGM)throw Error("Only a GM can configure notification sounds.");
    for(const key of ["yourTurnSound"] as const)await game.settings!.set(M,key,String(data[key]??"").trim());
    for(const key of ["yourTurnVolume"] as const){const volume=Number(data[key]);if(!Number.isFinite(volume))throw Error("Invalid sound volume.");await game.settings!.set(M,key,Math.min(1,Math.max(0,volume)));}
  }
}
