import { primaryGM } from "../shared.js";

const M="pneuma-combattools";
/** Delete grenade attack templates for this encounter, even if their chat was deleted. */
export async function clearGrenadeMarkers(combat:Combat):Promise<void> {
  if(!combat.id||game.user?.id!==primaryGM()?.id)return;
  for(const scene of game.scenes??[]) {
    const ids=scene.templates.filter(template=>{
      return foundry.utils.getProperty(template,"flags."+M+".grenadeCombat")===combat.id;
    }).map(template=>template.id!);
    if(ids.length)await scene.deleteEmbeddedDocuments("MeasuredTemplate",ids);
  }
}
