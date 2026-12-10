
import {primaryGM,escapeHTML as esc} from "./shared.js";
import {CombatForm} from "./combat-form.js";
import {GMRequests} from "./gm-request.js";
import {combatDialog,confirmCombatDialog} from "./combat-dialog.js";
import {withActorMutation} from "./actor-mutation.js";
import {markMedicalDamage,medicalHP,needsStabilization} from "./medical.js";
import {nativeCard,rollHidden,showDiceAs,type NativeRoll} from "./native-combat.js";

const M="pneuma-combattools",channel="module."+M;
declare global {interface SettingConfig {
  "pneuma-combattools.deathSaveAutomation":boolean;
  "pneuma-combattools.deathSaveDelay":number;
  "pneuma-combattools.deathSaveMode":string;
  "pneuma-combattools.bodyRoundsReduction":number;
  "pneuma-combattools.blazeOfGlory":boolean;
  "pneuma-combattools.blazeRounds":number;
}}
interface MortalityTimer {kind:"stabilization"|"blaze";deadline:number;rounds:number}
interface Episode {id:string;firstRound?:number;combat?:string;lastApplied?:string;timer?:MortalityTimer;expired?:boolean}
interface SaveCard {actor:string;episode:string;turn:string;combat:string;round:number;user:string;timer?:MortalityTimer;blazeOffered?:boolean;result?:{natural:number;total:number;body:number;success:boolean;html:string};complete?:boolean}
const get=(doc:object,key:string)=>foundry.utils.getProperty(doc,key);
const episode=(actor:Actor)=>get(actor,"flags."+M+".deathSaveEpisode") as Episode|undefined;
const adjustment=(actor:Actor)=>Number(get(actor,"flags."+M+".deathSaveAdjustment")??0);
const eligible=(actor:Actor)=>["character","mook"].includes(String(actor.type)) && actor.hasPlayerOwner && medicalHP(actor)<=0 && !actor.effects.some(e=>!e.disabled&&e.statuses.has("dead"));
const authority=()=>!!game.user?.isGM && primaryGM()?.id===game.user.id;
const automationEnabled=()=>game.settings!.get(M,"deathSaveAutomation");
function requireAutomation() {
  if(!automationEnabled())throw Error("Death Save Automation is disabled.");
}
function syncCardControls(enabled:boolean) {
  document.body.classList.toggle("pneuma-death-saves-off",!enabled);
}
const report=(error:unknown)=>ui.notifications?.error(String(error instanceof Error?error.message:error));
const data=(message:ChatMessage)=>get(message,"flags."+M+".deathSave") as SaveCard|undefined;
const outcomeText=(success:boolean)=>success?"You have survived!":"You have died!";
let queue=Promise.resolve();
const enqueue=(task:()=>Promise<unknown>)=>{queue=queue.catch(()=>{}).then(task).then(()=>{});void queue.catch(report);return queue;};
function content(actor:Actor,card:SaveCard) {
  const result=card.result, timer=card.timer;
  const title=timer ? timer.kind==="blaze" ? "Blaze of Glory" : "Stabilization Countdown" : "Death Save";
  return '<section class="pneuma-death-save-card">'+(!result||timer?'<h3>'+title+'</h3>':'')+
    (timer ? '<p>'+(timer.kind==="blaze" ? "Death is inevitable at the start of round " : "Stabilize before the start of round ")+timer.deadline+'.</p>' : result ? result.html+'<p class="pneuma-death-save-outcome">'+outcomeText(result.success)+'</p>' :
      '<p>Roll below BODY '+Number(get(actor,"system.stats.body.value"))+'. A natural 10 fails.</p>')+
    (timer ? "" : '<p>GM adjustment for the next save: '+adjustment(actor)+'</p>')+
    (!card.complete&&!timer?'<button type="button" data-death-save="roll">'+(result?"Finish applying result":"Roll Death Save")+'</button>':'')+
    (!timer?'<button type="button" data-death-save="adjust">Adjust penalty</button>':'')+
    (card.blazeOffered&&!card.complete&&!episode(actor)?.expired&&episode(actor)?.timer?.kind!=="blaze"?'<button type="button" data-death-save="blaze">Blaze of Glory</button>':'')+'</section>';
}
async function saveCard(message:ChatMessage,actor:Actor,card:SaveCard) {
  await message.update({content:content(actor,card),["flags."+M+".deathSave"]:card});
}
async function resolve(message:ChatMessage,user:User) {
  const card=data(message);
  if(!card || card.complete || card.timer)return;
  const actor=await fromUuid(card.actor);
  if(!(actor instanceof Actor) || (!user.isGM&&!actor.testUserPermission(user,"OWNER")))throw Error("You do not control this character.");
  await withActorMutation(actor,async()=>{
    requireAutomation();
    const current=data(message)!;
    if(current.complete)return;
    if(episode(actor)?.timer)throw Error("This character uses a mortality countdown.");
    if((!current.result && !eligible(actor)) || medicalHP(actor)>0 || episode(actor)?.id!==current.episode)throw Error("This character no longer needs this Death Save.");
    if(!current.result) {
      const combat=game.combats?.get(current.combat);
      if(!combat?.started || combat.round!==current.round || combat.combatant?.actor?.uuid!==actor.uuid ||
        current.turn!==combat.id+"."+combat.round+"."+combat.turn)throw Error("This Death Save belongs to an earlier turn.");
      const native=actor as Actor & {createRoll(type:string):NativeRoll & {initialRoll:number;saveResult:string}};
      const roll=native.createRoll("deathsave");
      roll.addMod([{value:adjustment(actor),source:"GM Death Save adjustment"}]);
      await rollHidden(roll);
      const natural=Number(roll.initialRoll),total=Number(roll.resultTotal),body=Number(get(actor,"system.stats.body.value"));
      if(![natural,total,body].every(Number.isFinite))throw Error("The system returned an invalid Death Save.");
      const success=natural!==10&&total<body;
      roll.saveResult=success?game.i18n!.localize("CPR.rolls.success"):game.i18n!.localize("CPR.rolls.failed");
      current.result={natural,total,body,success,html:await nativeCard(roll)};
      await saveCard(message,actor,current);
      void showDiceAs(roll as unknown as Roll,"roll",user.id ?? undefined).catch(report);
    }
    const state=episode(actor)!;
    if(state.lastApplied!==message.id) {
      await actor.update({"system.derivedStats.deathSave.penalty":Number(get(actor,"system.derivedStats.deathSave.penalty")??0)+1,
        ["flags."+M+".deathSaveEpisode"]:{...state,lastApplied:message.id}} as never);
    }
    if(!current.result!.success)await actor.toggleStatusEffect("dead",{active:true});
    current.complete=true;
    await saveCard(message,actor,current);
  });
}
async function adjust(message:ChatMessage,user:User,value:number) {
  if(!user.isGM || !Number.isInteger(value))throw Error("Only a GM can set a whole-number Death Save adjustment.");
  const card=data(message),actor=card&&await fromUuid(card.actor);
  if(!(actor instanceof Actor))throw Error("The character is unavailable.");
  await withActorMutation(actor,async()=>{
    requireAutomation();
    await actor.update({["flags."+M+".deathSaveAdjustment"]:value});
    await saveCard(message,actor,data(message)!);
  });
}
// Existing worlds store rounds subtracted from BODY, the inverse of the displayed modifier.
function bodyRoundsModifier():number {
  return -game.settings!.get(M,"bodyRoundsReduction");
}
function newEpisode(actor:Actor,combat:Combat):Episode {
  const state:Episode={id:foundry.utils.randomID(),combat:combat.id!,firstRound:combat.round};
  if(game.settings!.get(M,"deathSaveMode")==="body") {
    const rounds=Math.max(1,Math.floor(Number(get(actor,"system.stats.body.value"))+bodyRoundsModifier()));
    if(!Number.isFinite(rounds))throw Error("BODY must be a number.");
    state.timer={kind:"stabilization",rounds,deadline:combat.round+rounds};
  }
  return state;
}
async function expireTimers(combat:Combat) {
  if(!automationEnabled()||!authority()||!combat.started)return;
  const actors=new Map(combat.combatants.map(row=>[row.actor?.uuid,row.actor]));
  for(const actor of actors.values()) {
    if(!actor)continue;
    await withActorMutation(actor,async()=>{
      if(!automationEnabled())return;
      const state=episode(actor);
      if(!state?.timer||state.expired||state.combat!==combat.id||combat.round<state.timer.deadline)return;
      if(state.timer.kind==="stabilization"&&!needsStabilization(actor))return;
      await actor.toggleStatusEffect("dead",{active:true});
      await actor.update({["flags."+M+".deathSaveEpisode"]:{...state,expired:true},"system.derivedStats.hp.value":0} as never);
      await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor}),content:'<section class="pneuma-death-save-card"><h3>'+esc(actor.name)+'</h3><p>Dead — '+(state.timer.kind==="blaze"?"Blaze of Glory ended.":"The stabilization deadline passed.")+'</p></section>'});
    });
  }
}
async function blaze(message:ChatMessage,user:User) {
  const card=data(message),actor=card&&await fromUuid(card.actor);
  if(!card||!(actor instanceof Actor)||(!user.isGM&&!actor.testUserPermission(user,"OWNER")))throw Error("You do not control this character.");
  await withActorMutation(actor,async()=>{
    requireAutomation();
    const current=data(message)!,state=episode(actor),combat=game.combats?.get(current.combat);
    if(current.complete||current.result||!current.blazeOffered||!game.settings!.get(M,"blazeOfGlory")||!eligible(actor)||state?.id!==card.episode||state.expired||state.timer?.kind==="blaze")throw Error("Blaze of Glory is unavailable.");
    if(!combat?.started||combat.round!==card.round)throw Error("Use the current round's card to choose Blaze of Glory.");
    const rounds=Number(game.settings!.get(M,"blazeRounds"));
    const max=Number(get(actor,"system.derivedStats.hp.max"));
    if(!Number.isInteger(rounds)||rounds<1||!Number.isFinite(max)||max<1)throw Error("Check the Blaze rounds and maximum HP.");
    const timer:MortalityTimer={kind:"blaze",deadline:combat.round+rounds,rounds};
    await actor.update({"system.derivedStats.hp.value":Math.ceil(max/2),["flags."+M+".deathSaveEpisode"]:{...state,timer}} as never);
    current.timer=timer;current.blazeOffered=false;
    await saveCard(message,actor,current);
  });
}
async function startTurn(combat:Combat) {
  if(!automationEnabled()||!authority()||!combat.started)return;
  const row=combat.combatant,actor=row?.actor;
  if(!actor||(!eligible(actor)&&episode(actor)?.timer?.kind!=="blaze")||episode(actor)?.expired)return;
  await withActorMutation(actor,async()=>{
    if(!automationEnabled()||combat.combatant?.id!==row!.id||(!eligible(actor)&&episode(actor)?.timer?.kind!=="blaze")||episode(actor)?.expired)return;
    if(medicalHP(actor)<=0)await markMedicalDamage(actor,medicalHP(actor)+1);
    let state=episode(actor);
    if(!state || state.combat!==combat.id) {
      state=newEpisode(actor,combat);
      await actor.update({["flags."+M+".deathSaveEpisode"]:state});
    }
    if(!state.timer&&combat.round<(state.firstRound??combat.round)+Number(game.settings!.get(M,"deathSaveDelay")))return;
    const turn=combat.id+"."+combat.round+"."+combat.turn;
    if(game.messages?.some(message=>{const c=data(message);return c?.episode===state!.id&&c.turn===turn;}))return;
    const owners=row!.players.filter(u=>u.active&&!u.isGM);
    const owner=owners.find(u=>u.character?.id===actor.id)??owners[0]??game.user!;
    const card:SaveCard={actor:actor.uuid,episode:state.id,turn,combat:combat.id!,round:combat.round,user:owner.id!,timer:state.timer,blazeOffered:game.settings!.get(M,"blazeOfGlory")};
    const message=await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor,token:row!.token??undefined}),content:content(actor,card),flags:{[M]:{deathSave:card}}} as never);
    if(message) {
      const packet={deathSaveType:"prompt",message:message.id,user:owner.id};
      game.socket!.emit(channel,packet);
      if(owner.id===game.user?.id)void promptSave(message.id!).catch(report);
    }
  });
}
const requests=new GMRequests();
const prompts=new Set<string>();
async function promptSave(id:string) {
  if(!automationEnabled()||prompts.has(id))return;
  const message=game.messages?.get(id),card=message&&data(message);
  if(!message||!card||card.complete||card.timer||card.user!==game.user?.id)return;
  prompts.add(id);
  if(await confirmCombatDialog("Death Save",'<p>'+esc(message.speaker.alias??"Your character")+' is at 0 HP. Roll the required Death Save?</p>'))void request(message,"roll").catch(report);
}
async function request(message:ChatMessage,action:"roll"|"adjust"|"blaze",value?:number) {
  requireAutomation();
  const packet={deathSaveType:action,message:message.id,user:game.user!.id,value};
  if(authority())return enqueue(()=>action==="roll"?resolve(message,game.user!):action==="blaze"?blaze(message,game.user!):adjust(message,game.user!,value!));
  const id=foundry.utils.randomID();
  await requests.request(id,()=>game.socket!.emit(channel,{...packet,id}),30000,"The GM has not confirmed this Death Save. Check the card before retrying.");
}
class HomebrewForm extends CombatForm {
  static override DEFAULT_OPTIONS={id:"pneuma-homebrew",window:{title:"DeathSave Homebrew"},position:{width:520},form:{closeOnSubmit:true}};
  static override PARTS={content:{template:"modules/pneuma-combattools/templates/homebrew.hbs",scrollable:[".pneuma-form-body"]}};
  protected override async _prepareContext(){
    const modifier=bodyRoundsModifier();
    return {
    delay:game.settings!.get(M,"deathSaveDelay"),bodyCountdown:game.settings!.get(M,"deathSaveMode")==="body",
    bodyModifier:modifier>0?"+"+modifier:String(modifier),blazeEnabled:game.settings!.get(M,"blazeOfGlory"),blazeRounds:game.settings!.get(M,"blazeRounds"),
  };}
  protected override async saveForm(_event:Event,values:Record<string,unknown>){
    if(!game.user?.isGM)throw Error("Only a GM can change homebrew rules.");
    const delay=Number(values.delay);
    if(!Number.isInteger(delay)||delay<0)throw Error("Delay must be a nonnegative whole number.");
    const signed=String(values.bodyModifier??"").trim(),modifier=Number(signed),rounds=Number(values.blazeRounds);
    if(!/^[+-]?\d+$/.test(signed)||!Number.isSafeInteger(modifier))throw Error("The BODY rounds modifier must be a whole number.");
    if(!Number.isInteger(rounds)||rounds<1)throw Error("Use at least one Blaze round.");
    await game.settings!.set(M,"deathSaveDelay",delay);
    await game.settings!.set(M,"deathSaveMode",values.bodyCountdown?"body":"saves");
    await game.settings!.set(M,"bodyRoundsReduction",-modifier);
    await game.settings!.set(M,"blazeOfGlory",!!values.blazeEnabled);
    await game.settings!.set(M,"blazeRounds",rounds);
  }
}
export function registerDeathSaves() {
  game.settings!.register(M,"deathSaveAutomation",{name:"Death Save Automation",hint:"Enable automatic Death Save prompts, card actions, stabilization deadlines, and Blaze of Glory. Existing deadlines keep their original round when re-enabled.",scope:"world",config:true,type:Boolean,default:true,onChange:syncCardControls});
  game.settings!.register(M,"deathSaveDelay",{scope:"world",config:false,type:Number,default:0});
  game.settings!.register(M,"deathSaveMode",{scope:"world",config:false,type:String,default:"saves"});
  game.settings!.register(M,"bodyRoundsReduction",{scope:"world",config:false,type:Number,default:0});
  game.settings!.register(M,"blazeOfGlory",{scope:"world",config:false,type:Boolean,default:false});
  game.settings!.register(M,"blazeRounds",{scope:"world",config:false,type:Number,default:3});
  game.settings!.registerMenu(M,"homebrewMenu",{name:"DeathSave Homebrew",label:"Configure DeathSave Homebrew",hint:"Configure Death Save delays, stabilization deadlines, and Blaze of Glory.",icon:"fas fa-flask",type:HomebrewForm,restricted:true});
  Hooks.on("updateCombat",(combat,changes)=>{if(changes.turn!==undefined||changes.round!==undefined)enqueue(async()=>{await expireTimers(combat);await startTurn(combat);});});
  Hooks.on("updateActor",(actor,changes)=>{
    if(!automationEnabled())return;
    const lostHP=get(changes,"system.derivedStats.hp.value")??(changes as Record<string,unknown>)["system.derivedStats.hp.value"];
    if(lostHP!==undefined&&Number(lostHP)<=0&&eligible(actor)&&authority()&&!episode(actor)&&game.settings!.get(M,"deathSaveMode")==="body") {
      const matches=Array.from(game.combats?.values()??[]).filter(c=>c.started&&c.active&&c.combatants.some(row=>row.actor?.uuid===actor.uuid));
      const state=matches.length===1 ? newEpisode(actor,matches[0]!) : undefined;
      if(state)enqueue(()=>withActorMutation(actor,async()=>{
        if(automationEnabled()&&eligible(actor)&&!episode(actor))await actor.update({["flags."+M+".deathSaveEpisode"]:state});
      }));
    }

    const hp=get(changes,"system.derivedStats.hp.value")??(changes as Record<string,unknown>)["system.derivedStats.hp.value"];
    if(hp!==undefined&&Number(hp)>0&&authority()&&episode(actor))enqueue(()=>withActorMutation(actor,async()=>{
      if(automationEnabled()&&medicalHP(actor)>0&&episode(actor)&&episode(actor)?.timer?.kind!=="blaze"&&(!episode(actor)?.timer||!needsStabilization(actor)))await actor.update({"system.derivedStats.deathSave.penalty":0,["flags."+M+".-=deathSaveEpisode"]:null} as never);
    }));
  });
  Hooks.on("createChatMessage",message=>{if(data(message)?.user===game.user?.id)void promptSave(message.id!).catch(report);});
  Hooks.on("renderChatMessageHTML",(message,root)=>{
    const card=data(message);
    if(!card)return;
    if(card.result&&!card.timer) {
      const section=root.querySelector(".pneuma-death-save-card");
      section?.querySelector(":scope > h3")?.remove();
      const outcome=section?.querySelector(":scope > .rollcard + p");
      if(outcome) {
        outcome.textContent=outcomeText(card.result.success);
        outcome.classList.add("pneuma-death-save-outcome");
        section?.querySelector(".rollcard-bottom .d10-rollcard-data")?.before(outcome);
      }
    }
    for(const button of Array.from(root.querySelectorAll<HTMLButtonElement>("[data-death-save]"))) {
      const action=button.dataset.deathSave;
      button.hidden=action==="adjust"?!game.user?.isGM:!game.user?.isGM&&card.user!==game.user?.id;
      button.onclick=()=>{
        if(!automationEnabled())return;
        if(action==="roll"){
          button.disabled=true;
          void request(message,"roll").catch(report).finally(()=>{button.disabled=false;});
        } else if(action==="blaze") {
          void confirmCombatDialog("Blaze of Glory","<p>Restore half maximum HP and die after "+game.settings!.get(M,"blazeRounds")+" rounds? Healing and stabilization cannot save this character.</p>")
            .then(yes=>{if(yes)return request(message,"blaze");}).catch(report);
        } else {
          const actor=fromUuidSync(data(message)!.actor);
          const value=actor instanceof Actor ? adjustment(actor) : 0;
          combatDialog({
            title:"Adjust Death Save penalty",
            content:'<label>Additional penalty (negative reduces it)<input name="penalty" type="number" step="1" value="'+value+'"></label>',
            buttons:{apply:{label:"Apply",callback:root=>request(message,"adjust",Number(root.querySelector<HTMLInputElement>('[name="penalty"]')!.value))}},
          }).render({force:true});
        }
      };
    }
  });
  Hooks.once("ready",()=>{
    syncCardControls(automationEnabled());
    game.socket!.on(channel,(packet:{deathSaveType?:string;message?:string;user?:string;value?:number;id?:string;gm?:string;error?:string})=>{
      if(packet.deathSaveType==="reply"){requests.reply(packet as {id:string;user:string;gm:string;error?:string},undefined);return;}
      if(!packet.deathSaveType||!packet.message)return;
      if(packet.deathSaveType==="prompt"){if(packet.user===game.user?.id)void promptSave(packet.message).catch(report);return;}
      if(!authority())return;
      const message=game.messages?.get(packet.message),user=game.users?.get(packet.user??"");
      if(message&&user?.active)void enqueue(()=>packet.deathSaveType==="roll"?resolve(message,user):packet.deathSaveType==="adjust"?adjust(message,user,packet.value!):packet.deathSaveType==="blaze"?blaze(message,user):Promise.resolve())
        .then(()=>game.socket!.emit(channel,{deathSaveType:"reply",id:packet.id,user:packet.user,gm:game.user!.id}),
          error=>game.socket!.emit(channel,{deathSaveType:"reply",id:packet.id,user:packet.user,gm:game.user!.id,error:String(error.message??error)}));
    });
  });
}
