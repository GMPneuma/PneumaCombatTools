import { primaryGM as electedGM } from "./shared.js";
import {committedCost,rememberPassedCost,storedMovement,movementRound,isVehiclePlacement,sceneMeters,walkAllowance,metersPerSpace,type MoveRecord} from "./movement-rules.js";
import {grappleFor} from "./grapple/state.js";
import {displayedEncounter} from "./encounter.js";
import {netActionReadout,netCombatContext} from "./combat-bar-state.js";
import {netCommandOnly,updateTouchesPath} from "./update-path.js";
import {isProne} from "./prone.js";
const MODULE="pneuma-combattools",flag=`flags.${MODULE}.movement`;
// Prepared coordinates can follow token animation; source coordinates are the committed destination.
function committedPosition(doc:TokenDocument){
  return {x:doc._source.x,y:doc._source.y,elevation:doc._source.elevation};
}
function atMovementStart(doc:TokenDocument,start:MoveRecord["start"],changes:Record<string,unknown>={}){
  return (["x","y","elevation"] as const).every(key=>(changes[key]??doc._source[key])===start[key]);
}
declare global {interface SettingConfig {"pneuma-combattools.movementTracking":boolean}}
export function movementTurn(doc:TokenDocument):{combat:Combat;turn:string}|undefined {
  const combat=displayedEncounter(doc.parent?.id);
  if(!combat)return;
  const participant=combat.combatants.find(c=>c.tokenId===doc.id);if(!participant)return;
  return {combat,turn:participant.id+":"+movementRound(combat,participant)};
}
export function currentMovement(doc:TokenDocument, context=movementTurn(doc)):MoveRecord|undefined {
  return context && storedMovement(doc,context.combat.id!,context.turn);
}
function initial(doc:TokenDocument):MoveRecord|undefined {
  const context=movementTurn(doc);if(!context)return;
  return {combat:context.combat.id!,turn:context.turn,start:committedPosition(doc),onFoot:0,resetAt:0,budgetExempt:0,resetExempt:0};
}
const active=()=>game.settings!.get(MODULE,"movementTracking")&&canvas?.grid?.type===CONST.GRID_TYPES.SQUARE;
export async function resetMovement(token:Token) {
  if(foundry.utils.getProperty(token.document,"flags.pneuma-scenetools.vehicleSeat"))return ui.notifications!.warn("Exit the vehicle before resetting character movement.");
  const record=currentMovement(token.document);
  if(!record||!token.isOwner||!active())return;
  const grapple=grappleFor(token.document);
  if(grapple?.target.token===token.document.uuid)return ui.notifications!.warn("A held token moves with its grappler.");
  const atStart=atMovementStart(token.document,record.start);
  if(record.hidden&&atStart){
    await token.document.clearMovementHistory();
    return;
  }
  const updated=await token.document.update({
    ...record.start,[flag]:{...record,onFoot:record.resetAt,budgetExempt:record.resetExempt,hidden:true},
  } as never,{
    pneumaMovementReset:true,pneumaMoveDelta:record.resetAt-record.onFoot,
    ...(!atStart ? {movement:{[token.document.id!]:{waypoints:[{...record.start,action:"displace",snapped:false}]}}} : {}),
  } as never);
  if(updated&&atMovementStart(token.document,record.start))await token.document.clearMovementHistory();
}
interface Display {
  container:PIXI.Container;
  marker:PIXI.Graphics;
  hud:HTMLDivElement;
  label:HTMLOutputElement;
  actions:HTMLDivElement;
  reset:HTMLButtonElement;
  run:HTMLSpanElement;
  net?:boolean;
  markerKey?:string;
  stateKey?:string;
}
const displays=new Map<Token,Display>();
const plannedCosts=new WeakMap<Token,number>();
export function refreshMovementHUDScale(host = document.getElementById("hud")): void {
  if (!host || !displays.size) return;
  const zoom = canvas?.stage?.scale.x || 1;
  const hudScale = Number(game.settings!.get(MODULE, "hudScale")) || 1;
  const scale = String(hudScale / zoom);
  if (host.style.getPropertyValue("--pneuma-movement-scale") !== scale)
    host.style.setProperty("--pneuma-movement-scale", scale);
}
function clear(token:Token){const display=displays.get(token);if(display){if(!display.container.destroyed)display.container.destroy({children:true});display.hud.remove();displays.delete(token);}}
function showMovement(token:Token,context=movementTurn(token.document)):boolean {
  return !!context&&!["container","blackIce","demon"].includes(String(token.actor?.type))&&(context.combat.turns[Number(context.combat.turn)]?.tokenId===token.document.id
    || !!game.user?.isGM&&token.controlled);
}
function seated(token:Token):boolean {
  return !!foundry.utils.getProperty(token.document,"flags.pneuma-scenetools.vehicleSeat");
}

export function movementReadout(token:Token) {
  const unitsPerSpace=canvas?.scene?.grid.distance;
  if(!token.actor||!unitsPerSpace||seated(token))return;
  const prone=isProne(token.actor);
  const gridMeters=metersPerSpace(token.document);
  const maximum=prone?0:Math.ceil(walkAllowance(token.actor)/gridMeters);
  const committed=currentMovement(token.document)?.onFoot??0;
  const plan=plannedCosts.get(token);
  // Foundry's ruler includes its native history, including forced placement. Add only the preview.
  const preview=plan===undefined?0:Math.max(0,plan-token.document.movementHistory.reduce((n,w)=>n+w.cost,0));
  const spent=prone?0:Math.floor(committed/gridMeters+preview/unitsPerSpace+1e-9);
  const running=spent>maximum;
  return {
    text:`${Number.isFinite(spent)?spent:"∞"} / ${maximum}`,
    running,
    overBudget:spent>2*maximum,
  };
}

function draw(token:Token){
  const doc=token.document;
  if(token.destroyed||token.isPreview||!token.visible||!token.actor){clear(token);return;}
  const net=netActionReadout(doc);
  if(net?.docked){clear(token);return;}
  const context=!net&&active() ? movementTurn(doc) : undefined;
  const record=context&&showMovement(token,context) ? currentMovement(doc,context)??initial(doc) : undefined;
  if(!net&&!record){clear(token);return;}
  const prone=!net&&isProne(token.actor);
  // Native HUD HTML lives outside Token's restricted PIXI hit area and follows canvas pan/zoom.
  const host=document.getElementById("hud");
  if(!host)return;
  let display=displays.get(token);
  if(!display){
    const container=new PIXI.Container();container.name="pneuma-movement";
    // Scene coordinates keep the origin fixed even between native animation and our queued draw.
    // Use the layer directly: its objects/preview containers are reserved for native Token instances.
    container.eventMode="none";
    const marker=new PIXI.Graphics();container.addChild(marker);canvas!.tokens!.addChild(container);
    const hud=document.createElement("div");hud.className="placeable-hud pneuma-movement-hud";
    const label=document.createElement("output");label.className="ui-control pneuma-movement-value";
    const actions=document.createElement("div");actions.className="pneuma-movement-actions";
    const reset=document.createElement("button");reset.type="button";reset.className="ui-control pneuma-movement-reset";
    reset.textContent="Reset";
    reset.title="Return to starting position and clear the movement trail";
    for(const type of ["pointerdown","mousedown","dblclick"])reset.addEventListener(type,event=>event.stopPropagation());
    reset.addEventListener("click",event=>{
      event.preventDefault();event.stopPropagation();if(reset.disabled)return;reset.disabled=true;
      void resetMovement(token).catch(error=>ui.notifications!.error(String(error))).finally(()=>{reset.disabled=false;});
    });
    const run=document.createElement("span");run.className="pneuma-movement-run";
    actions.append(reset,run);
    hud.append(label,actions);host.append(hud);display={container,marker,hud,label,actions,reset,run};displays.set(token,display);
  }
  if(display.hud.parentElement!==host)host.append(display.hud);
  display.net=!!net;
  refreshMovementHUDScale(host);
  display.container.visible=!!record&&!record.hidden;
  display.container.alpha=token.alpha;
  display.container.renderable=token.renderable;
  const readout=record ? movementReadout(token) : undefined;
  const value=net?.text??readout?.text??"";
  if(display.label.value!==value)display.label.value=value;
  const description=net?.description??"Movement spent / allowance";
  if(display.label.getAttribute("aria-label")!==description)display.label.setAttribute("aria-label",description);
  if(display.label.title!==(net?.description??""))display.label.title=net?.description??"";
  const runText=readout?.running?"Run":"";
  if(display.run.textContent!==runText)display.run.textContent=runText;
  display.hud.classList.toggle("pneuma-move-running",!!(net?.blocked??readout?.running));
  display.hud.classList.toggle("pneuma-move-over-budget",!!(net?.empty??readout?.overBudget));
  display.label.hidden=!net&&!readout;
  display.reset.hidden=!!net||prone||!token.isOwner;
  // Keep the value at the MOVE height even when NET Actions has no buttons below it.
  display.actions.hidden=!net&&display.reset.hidden&&!readout?.running;
  const top=token.tooltip?.text ? Math.min(-8,token.tooltip.y-token.tooltip.height-4) : -8;
  const stateKey=[token.x,token.y,token.w,token.h,top,record?.start.x,record?.start.y].join(":");
  if(display.stateKey===stateKey)return;
  display.stateKey=stateKey;
  display.hud.style.left=`${token.x+token.w/2}px`;
  display.hud.style.top=`${token.y+top}px`;
  if(record){
    const markerKey=[record.start.x,record.start.y,token.w,token.h].join(":");
    if(display.markerKey!==markerKey){display.markerKey=markerKey;display.marker.clear().lineStyle(2,0xffffff,0.45).drawRect(record.start.x,record.start.y,token.w,token.h);}
  }
}
export function registerMovement(){
  Hooks.on("preMoveToken",rememberPassedCost);
  game.settings!.register<boolean, typeof MODULE, "movementTracking">(MODULE,"movementTracking",{name:"Enable movement counters",hint:"Show MOVE above the current-turn token and tokens selected by the GM, with movement start markers and Reset controls. Does not block excess movement.",scope:"world",config:true,type:Boolean,default:true,onChange:()=>{for(const token of canvas?.tokens?.placeables??[])draw(token);}});
  Hooks.on("preUpdateToken",(doc:TokenDocument,changes:Record<string,unknown>,options:Record<string,unknown>)=>{
    // Boarding, exiting and being carried are placement updates, not walking.
    if(isVehiclePlacement(doc,changes,options)){
      options.pneumaMoveDelta=0;
      if("x" in changes||"y" in changes){
        const previous=currentMovement(doc)??initial(doc);
        if(previous)changes[flag]={...previous,resetAt:previous.onFoot,resetExempt:previous.budgetExempt,start:{x:Number(changes.x??doc._source.x),y:Number(changes.y??doc._source.y),elevation:Number(changes.elevation??doc._source.elevation)}};
      }
      return;
    }
    if(doc.actor&&isProne(doc.actor)&&!game.user?.isGM&&(["x","y","elevation"] as const).some(key=>key in changes&&Number(changes[key])!==doc._source[key])){
      if(doc.object)draw(doc.object);
      ui.notifications!.warn("Prone: Get Up before moving.");
      return false;
    }
    if(options.pneumaMovementReset){
      const record=currentMovement(doc);
      if(!record||!atMovementStart(doc,record.start,changes))return false;
      return;
    }
    if(!("x" in changes||"y" in changes)||!doc.object)return;
    const from=committedPosition(doc);
    const to={x:Number(changes.x??from.x),y:Number(changes.y??from.y)};

    const grapple=grappleFor(doc);
    if(options.pneumaAreaMove||grapple?.target.token===doc.uuid){
      // Resolved evasion / held-token placement is a new reset origin; never undo another workflow's movement.
      options.pneumaMoveDelta=0;
      const record=currentMovement(doc)??initial(doc);
      if(record){
        const escape=options.pneumaAreaMove?Number(options.pneumaAreaDistance??0):0;
        const onFoot=record.onFoot+escape,budgetExempt=record.budgetExempt+escape;
        changes[flag]={...record,start:{...to,elevation:Number(changes.elevation??from.elevation)},hidden:false,
          onFoot,budgetExempt,resetAt:onFoot,resetExempt:budgetExempt};
      }
      return;
    }
    const previous=currentMovement(doc)??initial(doc);
    if(!previous)return;
    const cost=committedCost(doc,options,doc.object.getCenterPoint(from),doc.object.getCenterPoint(to));
    if(!Number.isFinite(cost)||cost<=0)return;
    const meters=sceneMeters(cost,doc.parent!.grid.units);
    options.pneumaMoveDelta=meters;
    const chargeWalk=game.settings!.get(MODULE,"areaSettings")?.evadeMove;
    changes[flag]={...previous,hidden:false,onFoot:previous.onFoot+meters,
      budgetExempt:previous.budgetExempt+(chargeWalk?0:meters)};
  });
  const queued=new Set<Token>();let scheduled=false;
  const enqueue=(token:Token)=>{
    queued.add(token);if(scheduled)return;scheduled=true;
    requestAnimationFrame(()=>{scheduled=false;const tokens=[...queued];queued.clear();for(const token of tokens)draw(token);});
  };
  const enqueueNetTokens=()=>{
    if(!netCombatContext(canvas?.scene))return false;
    for(const token of canvas?.tokens?.placeables??[])enqueue(token);
    return true;
  };
  let turns=new Map<string,string>();
  const refreshTurns=(force=false)=>{
    const next=new Map<string,string>(),combat=displayedEncounter();
    if(combat)combat.turns.forEach((c,index)=>{
      if(c.tokenId)next.set(c.tokenId,combat.id+":"+c.id+":"+movementRound(combat,c,index)+":"+(index===Number(combat.turn)));
    });
    for(const token of canvas!.tokens?.placeables??[])if(force||turns.get(token.id!)!==next.get(token.id!))enqueue(token);
    turns=next;
  };
  Hooks.on("refreshToken",(token:Token)=>{
    // The detached marker must inherit visibility immediately, before the next rendered frame.
    const display=displays.get(token);
    if(display){display.container.visible=token.visible&&!display.net&&showMovement(token)&&!currentMovement(token.document)?.hidden;display.container.alpha=token.alpha;display.container.renderable=token.renderable;}
    enqueue(token);
  });
  Hooks.on("updateToken",(doc:TokenDocument,changes:Record<string,unknown>={})=>{
    if(doc.parent===canvas?.scene&&updateTouchesPath(changes,"flags.pneuma-nettools.iceEngagement")&&enqueueNetTokens())return;
    if(doc.object)enqueue(doc.object);
  });
  Hooks.on("recordToken",(doc:TokenDocument)=>{
    if(!doc.object)return;
    plannedCosts.delete(doc.object);
    enqueue(doc.object);
  });
  Hooks.on("controlToken",(token:Token)=>enqueue(token));
  Hooks.on("updateActor",(actor:Actor)=>{
    if(enqueueNetTokens())return;
    for(const token of canvas!.tokens?.placeables??[])if(token.actor?.uuid===actor.uuid)enqueue(token);
  });
  for(const hook of ["createItem","updateItem","deleteItem"] as const)Hooks.on(hook,(item:Item)=>{
    if(String(item.type)==="role")enqueueNetTokens();
  });
  for(const hook of ["createActiveEffect","updateActiveEffect","deleteActiveEffect"] as const)Hooks.on(hook,(effect:ActiveEffect)=>{
    if(enqueueNetTokens())return;
    for(const token of canvas!.tokens?.placeables??[])if(token.actor &&
      [effect.parent?.uuid,effect.parent?.parent?.uuid].includes(token.actor.uuid))enqueue(token);
  });
  Hooks.on("updateUser",(_user,changes)=>{if(!netCommandOnly(changes))refreshTurns(true);});
  Hooks.on("destroyToken",(token:Token)=>{queued.delete(token);clear(token);});
  Hooks.on("canvasTearDown",()=>{queued.clear();turns.clear();for(const token of displays.keys())clear(token);});
  Hooks.on("canvasReady",()=>refreshTurns(true));
  Hooks.on("updateCombat",(_combat:Combat,changes:Record<string,unknown>)=>{
    if(["round","turn","active","scene"].some(key=>key in changes)&&!enqueueNetTokens())refreshTurns();
  });
  Hooks.on("deleteCombat",()=>{if(!enqueueNetTokens())refreshTurns(true);});
  Hooks.on("updateScene",(scene,changes)=>{
    if(scene===canvas?.scene&&updateTouchesPath(changes,"flags.pneuma-nettools"))refreshTurns(true);
  });
  for(const hook of ["createCombatant","updateCombatant","deleteCombatant"] as const)Hooks.on(hook,(participant:Combatant,changes:Record<string,unknown>={})=>{
    if(participant.parent?.id===netCombatContext(canvas?.scene)?.combatId && enqueueNetTokens())return;
    if(participant.parent?.id!==displayedEncounter()?.id)return;
    if(hook!=="updateCombatant"||["initiative","tokenId"].some(key=>key in changes))refreshTurns();
    const token=participant.token?.object;if(token)enqueue(token);
  });
  const clearCombat=(combat:Combat)=>{
    const gm=electedGM();
    if(gm?.id!==game.user?.id)return;
    for(const doc of combat.scene?.tokens??[])if((foundry.utils.getProperty(doc,flag) as MoveRecord|undefined)?.combat===combat.id)void doc.update({[flag]:null} as never).catch(error=>ui.notifications!.error(String(error)));
  };
  Hooks.on("updateCombat",(combat:Combat,changes:Record<string,unknown>)=>{if("round" in changes&&!combat.started)clearCombat(combat);});
  Hooks.on("deleteCombat",clearCombat);
  Hooks.once("setup",()=>{
    CONFIG.Token.rulerClass=class MovementRuler extends CONFIG.Token.rulerClass {
      #showMove=false;
      #plannedCost:number|undefined;

      get #original():Token {
        return (this.token as Token & {_original?:Token})._original??this.token;
      }

      override refresh(data:foundry.canvas.placeables.tokens.TokenRuler.Data):void {
        const token=this.#original;
        this.#showMove=active()&&token.visible&&!!token.actor&&showMovement(token)&&!seated(token);
        this.#plannedCost=undefined;
        super.refresh(data);
        if(this.#plannedCost!==undefined){
          plannedCosts.set(token,this.#plannedCost);
          enqueue(token);
        }else if(plannedCosts.delete(token)){
          enqueue(token);
        }
      }

      protected override _onVisibleChange():void {
        super._onVisibleChange();
        if(!this.visible&&plannedCosts.delete(this.#original))enqueue(this.#original);
      }

      protected override _getWaypointLabelContext(
        waypoint:foundry.canvas.placeables.tokens.TokenRuler.Waypoint,
        state:foundry.canvas.placeables.tokens.TokenRuler.State,
      ){
        const context=super._getWaypointLabelContext(waypoint,state);
        if(!this.#showMove)return context;
        if(context&&waypoint.stage!=="passed"&&!Number.isNaN(waypoint.measurement.cost)){
          this.#plannedCost=waypoint.measurement.cost;
        }
        // The HUD shows one readout while Foundry draws the path and highlights.
      }
    };
  });
}
