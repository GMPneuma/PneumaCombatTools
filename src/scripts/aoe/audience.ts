import {MODULE} from "./settings.js";
import type {AreaAttack} from "./workflow.js";
import {movePrivateAttachments} from "./private-attachments.js";

export interface PrivateAreaRecord {source:string; state:AreaAttack}
export const publicAreaState = (message:ChatMessage) =>
  foundry.utils.getProperty(message,`flags.${MODULE}.aoe`) as AreaAttack|undefined;
export const privateAreaRecord = (message:ChatMessage) =>
  foundry.utils.getProperty(message,`flags.${MODULE}.aoePrivate`) as PrivateAreaRecord|undefined;

export function gmRecipients(message:ChatMessage):string[] {
  const whisper = message.whisper ?? [];
  return Array.from(game.users!.values()).filter(user => user.isGM &&
    (!whisper.length || whisper.includes(user.id!) || user.id === message.author?.id)).map(user => user.id!);
}

export function gmOnlyOriginal(message:ChatMessage):boolean {
  return !!message.author?.isGM && !!message.whisper?.length && message.whisper.every(id=>typeof id==="string" && game.users?.get(id)?.isGM);
}

export function detailFor(message:ChatMessage):ChatMessage|undefined {
  if (!game.user?.isGM) return;
  const state = publicAreaState(message);
  if (!state) return;
  const detail = state.gmDetailId ? game.messages?.get(state.gmDetailId) : undefined;
  return detail && privateAreaRecord(detail)?.source === message.id && detail.author?.isGM ? detail : undefined;
}

export function fullAreaState(message:ChatMessage):AreaAttack|undefined {
  const detail = detailFor(message);
  const primary = publicAreaState(message);
  if (game.user?.isGM && primary?.gmRevision && !detail) throw Error("The GM's concealed target record is unavailable.");
  return detail ? privateAreaRecord(detail)!.state : primary;
}

export function hiddenNow(scene:string, uuid:string):boolean {
  if (!scene || !uuid) return false;
  const token = game.scenes?.get(scene)?.tokens?.get(uuid.split(".").at(-1)!);
  return token?.uuid === uuid && token.hidden === true;
}

export function visibleAreaState(data:AreaAttack):AreaAttack {
  const rows = data.rows.filter(row => !row.gmOnly && !hiddenNow(data.scene,row.uuid));
  const waiting = data.rows.some(row => row.state === "waiting" || row.state === "rolling");
  return {...data,rows,waitingForResponses:waiting};
}

type RenderArea = (state:AreaAttack, privateView?:boolean)=>string;
export async function writePublicView(message:ChatMessage, data:AreaAttack, render:RenderArea) {
  const old = publicAreaState(message)!;
  const view = gmOnlyOriginal(message) ? data : visibleAreaState(data);
  const key = `flags.${MODULE}.aoe`;
  await message.update({content:render(view),[key]:view,
    ...(old.coverageCells && !view.coverageCells ? {[`${key}.-=coverageCells`]:null}:{}),
    ...(!view.exchange.damage && old.exchange.damage ? {[`${key}.exchange.-=damage`]:null}:{})} as never);
  if (data.gmRevision && publicAreaState(message)?.gmRevision !== data.gmRevision) throw Error("The shared area card could not be refreshed.");
}

// Only the ordinary card drives templates, automation, damage claims and visual playback.
// When a private record exists it is authoritative, so a failed public update can be retried.
export async function writeAreaViews(message:ChatMessage, data:AreaAttack, render:RenderArea) {
  const old = publicAreaState(message)!;
  for (const row of data.rows) if (hiddenNow(data.scene,row.uuid)) row.gmOnly = true;
  const hidden = data.rows.filter(row => row.gmOnly);
  let detail = detailFor(message);
  const originalIsPrivate = gmOnlyOriginal(message);
  if (detail || (!originalIsPrivate && hidden.length)) {
    data.gmRevision=foundry.utils.randomID();
    const recipients = gmRecipients(message);
    if (!recipients.length) throw Error("This roll has no GM recipient for concealed targets.");
    // Bind a legacy card before creating its private document so retries reuse the same ID.
    if (!old.gmDetailId) {
      data.gmDetailId ??= foundry.utils.randomID();
      await message.update({[`flags.${MODULE}.aoe.gmDetailId`]:data.gmDetailId} as never);
      if (publicAreaState(message)?.gmDetailId!==data.gmDetailId) throw Error("Could not link the concealed target record.");
    }
    const content = render({...data,rows:hidden,waitingForResponses:data.rows.some(r=>r.state==="waiting"||r.state==="rolling")},true);
    if (detail) {
      const key = `flags.${MODULE}.aoePrivate.state`;
      await detail.update({content,[key]:data,...(!data.exchange.damage && privateAreaRecord(detail)?.state.exchange.damage ? {[`${key}.exchange.-=damage`]:null}:{})} as never);
    } else {
      detail = await ChatMessage.create({_id:data.gmDetailId,content,whisper:recipients,blind:true,
        speaker:message.speaker,flags:{[MODULE]:{aoePrivate:{source:message.id,state:data}}}} as never,{keepId:true}) ?? undefined;
      if (!detail) throw Error("Could not save the GM's concealed area targets.");
    }
    if (privateAreaRecord(detail)?.state.gmRevision!==data.gmRevision) throw Error("Could not save the GM's concealed area targets.");
    await movePrivateAttachments(message,detail,hidden);
  }
  await writePublicView(message,data,render);
}
