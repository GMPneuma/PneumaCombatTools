import { primaryGM } from "../shared.js";
import { publicAreaState } from "./audience.js";
import { MODULE } from "./settings.js";

/** Null marks a Combat Tools area with no known encounter; undefined means untracked. */
export function areaMarkerCombat(template: MeasuredTemplateDocument, scene: Scene): string | null | undefined {
  const flags = foundry.utils.getProperty(template, `flags.${MODULE}`) as
    {areaCombat?: string | null; grenadeCombat?: string | null; areaMessage?: string} | undefined;
  if (flags?.areaCombat !== undefined) return flags.areaCombat;
  if (flags?.grenadeCombat !== undefined) return flags.grenadeCombat;
  if (!flags?.areaMessage) return;
  const message = game.messages?.get(flags.areaMessage);
  const area = message && publicAreaState(message);
  return area?.scene === scene.id ? area?.exchange?.combatId ?? null : null;
}

/** Delete area attack markers for this encounter, including hidden markers. */
export async function clearAreaMarkers(combat:Combat):Promise<void> {
  if(!combat.id||game.user?.id!==primaryGM()?.id)return;
  for(const scene of game.scenes??[]) {
    const ids=scene.templates.filter(template=>areaMarkerCombat(template,scene)===combat.id).map(template=>template.id!);
    if(ids.length)await scene.deleteEmbeddedDocuments("MeasuredTemplate",ids);
  }
}
