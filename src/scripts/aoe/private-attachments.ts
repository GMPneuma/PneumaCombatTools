import {EMP_MODULE} from "../emp-rules.js";
import {empRequests} from "../emp-state.js";
import type {InstantState} from "../instant-effects.js";

const flagPath = `flags.${EMP_MODULE}`;
interface Attachments {
  attachedEffects?: Record<string, {effect: InstantState; rollMode: string}>;
  attachedEmp?: Record<string, {combat: string; request: string}>;
}

export async function movePrivateAttachments(
  source: ChatMessage, detail: ChatMessage, rows: readonly {uuid: string; actor: string}[]
): Promise<void> {
  if (!rows.length || source.id === detail.id) return;
  if (!detail.id) throw Error("The private area card must be saved before moving effects.");
  const attachments = foundry.utils.getProperty(source, flagPath) as Attachments | undefined;
  if (!attachments?.attachedEffects && !attachments?.attachedEmp) return;
  const saved = foundry.utils.getProperty(detail, flagPath) as Attachments | undefined;
  const tokens = new Set(rows.map(row => row.uuid));
  const actors = new Set(rows.map(row => row.actor));
  const copies: Record<string, unknown> = {};
  const removals: Record<string, null> = {};
  const redirects = new Map<Combat, Record<string, string>>();

  for (const [id, card] of Object.entries(attachments.attachedEffects ?? {})) {
    const effect = card.effect;
    if (!effect || !(effect.targetToken ? tokens.has(effect.targetToken) : actors.has(effect.actor))) continue;
    const path = `${flagPath}.attachedEffects.${id}`;
    const existing = saved?.attachedEffects?.[id];
    if (!existing) copies[path] = {...card, effect: {...effect, sourceMessage: detail.id}};
    else if (existing.effect.sourceMessage !== detail.id) copies[`${path}.effect.sourceMessage`] = detail.id;
    removals[`${flagPath}.attachedEffects.-=${id}`] = null;
  }

  for (const [id, ref] of Object.entries(attachments.attachedEmp ?? {})) {
    const combat = game.combats?.get(ref.combat);
    const request = combat && empRequests(combat)[ref.request];
    if (!combat || !request || !actors.has(request.actor)) continue;
    if (!saved?.attachedEmp?.[id]) copies[`${flagPath}.attachedEmp.${id}`] = ref;
    if (!request.message || request.message === source.id) {
      const updates = redirects.get(combat) ?? {};
      updates[`${flagPath}.empRequests.${ref.request}.message`] = detail.id;
      redirects.set(combat, updates);
    }
    removals[`${flagPath}.attachedEmp.-=${id}`] = null;
  }

  // Persist private state first. Stable scope IDs let retries retain progress on the private card.
  if (Object.keys(copies).length) {
    await detail.update(copies);
    if (Object.entries(copies).some(([path, value]) => {
      const stored = foundry.utils.getProperty(detail, path);
      return typeof value === "string" ? stored !== value : stored == null;
    }))
      throw Error("Could not save effects to the private area card.");
  }
  for (const [combat, updates] of redirects) {
    await combat.update(updates);
    if (Object.keys(updates).some(path => foundry.utils.getProperty(combat, path) !== detail.id))
      throw Error("Could not move the EMP request to the private area card.");
  }
  if (Object.keys(removals).length) {
    await source.update(removals);
    if (Object.keys(removals).some(path => foundry.utils.getProperty(source, path.replace(".-=", ".")) != null))
      throw Error("Could not remove the effects from the original area card.");
  }
}
