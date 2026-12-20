import {combatDialog} from "./combat-dialog.js";
import {CombatForm} from "./combat-form.js";
import {buildCombatReport,combatReportHTML,combatReportMarkdown,type CombatReport} from "./combat-report.js";
import {type CombatSummarySnapshot} from "./combat-summary.js";
import {allActors,escapeHTML,primaryGM} from "./shared.js";
import {bindCardAction} from "./card-structure.js";
import {masterStatuses} from "./status-catalog.js";
import {durationCombat,durationExpired,hasDuration} from "./effect-duration.js";
import {actorInStartedCombat,effectCombat,endedEffect,effectLifetime,effectExpired} from "./effect-lifetime.js";
export {actorInStartedCombat,effectCombat,endedEffect} from "./effect-lifetime.js";
import {syncActorStatuses} from "./status-sync.js";
import {cleanupEndedEmp,empWork} from "./emp-state.js";
import {empReferences,timedDisables,disableExpired} from "./emp-rules.js";
import {actorGrapples} from "./grapple/state.js";
import {areaMarkerCombat} from "./aoe/marker-cleanup.js";
import type {SmokeArea} from "./aoe/smoke.js";

const M="pneuma-combattools";
const flag=(doc:object,key:string)=>foundry.utils.getProperty(doc,`flags.${M}.${key}`);
export interface CleanupScope {actors?:string[];combat?:string;label?:string}
interface CleanupEntry {id:string;name:string;reason:string;operation:string;selected:boolean;blocked:boolean}
interface ActorCleanupRow extends CleanupEntry {actor:Actor;document?:ActiveEffect|Item;injury:boolean;emp?:boolean;grapple?:string}
interface SceneCleanupRow extends CleanupEntry {scene:Scene;document:MeasuredTemplateDocument}
export type CleanupRow = ActorCleanupRow | SceneCleanupRow;

function isNetSpace(scene?: Scene | null): boolean {
  if (!scene) return false;
  const flags = foundry.utils.getProperty(scene,"flags.pneuma-nettools") as
    {sourceArchitecture?: string; runMap?: object; links?: {architectureUuid?: string; meatspaceSceneUuid?: string}} | undefined;
  return !!(flags?.sourceArchitecture || flags?.runMap || (flags?.links?.architectureUuid && flags.links.meatspaceSceneUuid));
}

function sceneCleanupRows(encounter?: string): SceneCleanupRow[] {
  const rows: SceneCleanupRow[] = [];
  for (const scene of game.scenes ?? []) {
    if (isNetSpace(scene)) continue;
    for (const template of scene.templates ?? []) {
      const smoke = flag(template,"smoke") as SmokeArea | undefined;
      const attackCombat = areaMarkerCombat(template,scene);
      if (!smoke && attackCombat === undefined) continue;
      const combat = smoke ? durationCombat(smoke.duration) : attackCombat;
      if (encounter && combat !== encounter) continue;
      const blocked = !!combat && !!game.combats?.get(combat)?.started;
      const expired = !!smoke && (smoke.duration ? durationExpired(smoke.duration) : smoke.expires <= game.time!.worldTime);
      const kind = smoke ? "Smoke template" : "Combat Tools attack template";
      const reason = blocked ? "Still in use by an active combat" : combat ? "Left over from a past combat" : expired ? "Smoke has expired" : "";
      rows.push({id:template.uuid,scene,document:template,name:`${kind}${template.hidden ? " (hidden)" : ""}`,
        reason,operation:`${template.t === "ray" ? "line" : template.t === "rect" ? "rectangle" : template.t} at (${template.x}, ${template.y})`,selected:!blocked && (!!combat || expired),blocked});
    }
  }
  return rows;
}

export function cleanupRows(scope:CleanupScope={},includeInjuries=false):CleanupRow[] {
  const rows:ActorCleanupRow[]=[];
  for(const actor of allActors()){
    if(actor.isToken && isNetSpace(actor.token?.parent))continue;
    if(scope.actors&&!scope.actors.includes(actor.uuid))continue;
    const inCombat=actorInStartedCombat(actor)||!!scope.combat&&!!game.combats?.get(scope.combat)?.started;
    const effects=Array.from(actor.allApplicableEffects?.()??actor.effects);
    const injuries=actor.items.filter(i=>String(i.type)==="criticalInjury");
    const injuryMarkers=new Set<ActiveEffect>();
    const grapples=actorGrapples(actor);
    for(const g of grapples.filter(g=>g.combat&&!game.combats?.get(g.combat)?.started)){
      const blocked=inCombat||Array.from(game.combats??[]).some(c=>c.started&&c.combatants.some(p=>[g.source.actor,g.target.actor].includes(p.actor?.uuid??"")));
      if(rows.some(r=>r.grapple===g.id))continue;
      rows.push({id:actor.uuid+":grapple:"+g.id,actor,name:`Grapple: ${g.source.name} / ${g.target.name}`,reason:blocked?"Someone in this grapple is still in combat":"Left over from a past combat",operation:"End the grapple and restore token positions",selected:!blocked,blocked,injury:false,grapple:g.id});
    }
    for(const item of injuries){
      const definition=masterStatuses.find(s=>s.binding?.kind==="injury"&&(flag(item,"statusId")===s.id||item.name===s.binding.itemName||String(foundry.utils.getProperty(item,"_stats.compendiumSource")??"").endsWith("."+s.binding.itemId)));
      const markers=effects.filter(e=>e.origin===item.uuid||!!definition&&e.statuses.has(definition.id)||e.parent===item);
      markers.forEach(e=>injuryMarkers.add(e));
      const timed=markers.find(e=>e.parent===actor&&e.origin===item.uuid&&hasDuration(e.duration));
      const temporary=!!timed||flag(item,"instantLifetime.kind")==="injury";
      const due=timed?(endedEffect(timed)||durationExpired(timed.duration)):temporary&&Number(flag(item,"instantLifetime.expires"))<=game.time!.worldTime;
      rows.push({id:item.uuid,actor,document:item,name:item.name??"Critical injury",reason:inCombat?"This character is still in combat":temporary?(due?"Temporary injury has expired":"Temporary injury is still active"):"Permanent critical injury",operation:"Remove the injury and its effects",selected:!inCombat&&due,blocked:inCombat||!temporary&&!includeInjuries,injury:!temporary});
    }
    for(const effect of effects){
      if(injuryMarkers.has(effect)||effect.disabled)continue;
      const policy=effectLifetime(effect),injury=policy.injury;
      if(policy.kind==="managed")continue; // Equipment restoration owns these markers.
      const grapple=flag(effect,"grappleId");
      if(grapple&&grapples.some(g=>g.id===grapple&&g.combat&&!game.combats?.get(g.combat)?.started))continue;
      const liveGrapple=!!grapple&&grapples.some(g=>g.id===grapple);
      const ended=endedEffect(effect),expired=effectExpired(effect);
      const orphanGrapple=!!grapple&&!liveGrapple;
      const itemEffect=effect.parent!==actor;
      if(itemEffect&&!hasDuration(effect.duration)&&!effectCombat(effect))continue;
      const protectedEffect=!!policy.protected||liveGrapple||injury&&!includeInjuries;
      rows.push({id:effect.uuid,actor,document:effect,name:effect.name??"Status effect",reason:inCombat?"This character is still in combat":policy.protected?policy.label:liveGrapple?"Grapple is still active":injury?"Critical injury status":ended?"Left over from a past combat":expired?"Effect has expired":orphanGrapple?"Left over from a grapple":policy.kind==="untracked"?"":policy.label,operation:itemEffect?"Disable the effect and keep the item":"",selected:!inCombat&&!protectedEffect&&(ended||expired||orphanGrapple),blocked:inCombat||protectedEffect,injury});
    }
    const staleEmp=actor.items.some(item=>empReferences(item).some(id=>!game.combats?.get(id)?.started)||Object.values(timedDisables(item)).some(e=>disableExpired(e.duration)));
    const staleMarker=actor.effects.some(e=>!!flag(e,"disableRequest")||!!flag(e,"empCombat")||!!flag(e,"disabledLegPenalty")||!!flag(e,"frameConsequences"));
    if(staleEmp||staleMarker)rows.push({id:actor.uuid+":emp",actor,name:"Disabled equipment",reason:inCombat?"This character is still in combat":"Check for expired equipment penalties",operation:"Clear expired penalties and update equipment status",selected:!inCombat,blocked:inCombat,injury:false,emp:true});
  }
  return scope.actors && !scope.combat ? rows : [...rows,...sceneCleanupRows(scope.combat)];
}
export async function applyCleanup(scope:CleanupScope,ids:string[],includeInjuries=false):Promise<string[]> {
  if(!game.user?.isGM)throw Error("Only a GM can run Artifact Cleanup.");
  const results:string[]=[];
  for(const id of new Set(ids)){
    const row=cleanupRows(scope,includeInjuries).find(r=>r.id===id);
    if(!row){results.push("Already cleared or no longer available: "+id);continue;}
    const owner = "scene" in row ? row.scene.name : row.actor.name;
    if(row.blocked){results.push(`${owner}: skipped ${row.name} - ${row.reason}`);continue;}
    try{
      if("scene" in row){
        const deleted = await row.scene.deleteEmbeddedDocuments("MeasuredTemplate",[row.document.id!]);
        if (!deleted.some(document => document.id === row.document.id)) throw Error("The scene document was not deleted.");
      }
      else if(row.emp)await empWork(()=>cleanupEndedEmp(row.actor));
      else if(row.grapple){const {cleanupEndedGrapple}=await import("./grapple/workflow.js");await cleanupEndedGrapple(row.actor,row.grapple);}
      else if(String((row.document as Item).type)==="criticalInjury"){
        const linked=row.actor.effects.filter(e=>e.origin===row.document!.uuid).map(e=>e.id!);
        await row.actor.deleteEmbeddedDocuments("Item",[row.document!.id!],{pneumaStatusSync:true} as never);
        if(linked.length)await row.actor.deleteEmbeddedDocuments("ActiveEffect",linked,{pneumaStatusSync:true} as never);
        await syncActorStatuses(row.actor);
      }else{
        const effect=row.document as ActiveEffect;
        if(effect.parent===row.actor){if(row.actor.effects.get(effect.id!))await row.actor.deleteEmbeddedDocuments("ActiveEffect",[effect.id!],{pneumaStatusSync:true} as never);}
        else await effect.update({disabled:true} as never);
        await syncActorStatuses(row.actor);
      }
      results.push(`${owner}: ${"emp" in row && row.emp?"reconciled":"cleared"} ${row.name}`);
    }catch(error){results.push(`${owner}: FAILED ${row.name} - ${(error as Error).message}`);}
  }
  return results;
}
export class StatusCleanup extends CombatForm {
  private scope:CleanupScope;
  private includeInjuries=false;
  private activeTab="effects";
  private selection=new Map<string,boolean>();
  private results:string[]=[];
  private applying=false;
  constructor(scope:CleanupScope={}){super({});this.scope=scope;}
  static override get DEFAULT_OPTIONS() { return { id: "pneuma-status-cleanup", window: { title: "Artifact Cleanup", resizable: true }, position: { width: 700, height: 560 } }; }
  static override PARTS = { content: { template: `modules/${M}/templates/status-cleanup.hbs`, scrollable: [".pneuma-form-body"] } };
  protected override async _prepareContext(){
    const rows=game.user?.isGM?cleanupRows(this.scope,this.includeInjuries):[];
    const characters = new Map<string,{name:string; rows:CleanupEntry[]}>();
    const scenes = new Map<string,{name:string; rows:CleanupEntry[]}>();
    for (const row of rows) {
      const [groups,id,name] = "scene" in row ? [scenes,row.scene.id!,row.scene.name] : [characters,row.actor.uuid,row.actor.name];
      let group = groups.get(id);
      if (!group) groups.set(id,group={name:name ?? "Unnamed",rows:[]});
      const {reason,operation,blocked} = row;
      group.rows.push({id:row.id,name:row.name,reason,operation,blocked,selected:!blocked && (this.selection.get(row.id) ?? row.selected)});
    }
    const showSceneAreas = !this.scope.actors || !!this.scope.combat;
    return {label:this.scope.label,showSceneAreas,scenesActive:showSceneAreas && this.activeTab==="scenes",
      includeInjuries:this.includeInjuries,showInjuryOption:rows.some(row=>"injury" in row && row.injury),
      characters:[...characters.values()],scenes:[...scenes.values()],results:this.results};
  }
  protected override bindForm(root: HTMLElement) {
    super.bindForm(root);
    const include = root.querySelector<HTMLInputElement>('[name="includeInjuries"]');
    include?.addEventListener("change", () => { this.includeInjuries = include.checked; void this.render(); });
    root.querySelector("[data-cleanup-refresh]")?.addEventListener("click", () => void this.render());
    const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-cleanup-tab]"));
    const activate = (tab: HTMLButtonElement) => {
      this.activeTab = tab.dataset.cleanupTab!;
      for (const button of tabs) {
        const active = button === tab;
        button.tabIndex = active ? 0 : -1;
        button.setAttribute("aria-selected",String(active));
        root.querySelector<HTMLElement>(`#${button.getAttribute("aria-controls")}`)!.hidden = !active;
      }
      root.querySelector<HTMLElement>(".pneuma-form-body")!.scrollTop = 0;
    };
    tabs.forEach((tab,index) => {
      tab.addEventListener("click", () => activate(tab));
      tab.addEventListener("keydown", event => {
        const destinations: Partial<Record<string,number>> = {ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:tabs.length-1};
        const next = destinations[event.key];
        if (next===undefined) return;
        event.preventDefault();
        const target = tabs[(next+tabs.length)%tabs.length]!;
        activate(target);
        target.focus();
      });
    });
    const checked = () => root.querySelectorAll<HTMLInputElement>('[name="effects"]:checked:not(:disabled)');
    const groupInputs = (selectAll: HTMLInputElement) => selectAll.closest("[data-cleanup-group]")!
      .querySelectorAll<HTMLInputElement>('[name="effects"]:not(:disabled)');
    const selectAllBoxes = root.querySelectorAll<HTMLInputElement>("[data-cleanup-select-all]");
    const setSelected = (input: HTMLInputElement, selected: boolean) => {
      input.checked = selected;
      this.selection.set(input.value,selected);
    };
    const submit = root.querySelector<HTMLButtonElement>('[type="submit"]')!;
    const deselect = root.querySelector<HTMLButtonElement>('[data-cleanup-deselect]')!;
    const count = root.querySelector<HTMLElement>('[data-cleanup-count]')!;
    const updateSelection = () => {
      const selected = checked().length;
      count.textContent = `${selected} selected`;
      submit.disabled = deselect.disabled = selected === 0;
      selectAllBoxes.forEach(selectAll => {
        const inputs = Array.from(groupInputs(selectAll));
        const selected = inputs.filter(input => input.checked).length;
        selectAll.disabled = inputs.length === 0;
        selectAll.checked = inputs.length > 0 && selected === inputs.length;
        selectAll.indeterminate = selected > 0 && selected < inputs.length;
      });
      for (const tab of tabs) {
        const panel = root.querySelector<HTMLElement>(`#${tab.getAttribute("aria-controls")}`)!;
        const selected = panel.querySelectorAll('[name="effects"]:checked:not(:disabled)').length;
        tab.querySelector("[data-cleanup-tab-count]")!.textContent = selected ? ` (${selected} selected)` : "";
      }
    };
    root.addEventListener("change", event => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement)) return;
      if (input.hasAttribute("data-cleanup-select-all")) groupInputs(input).forEach(row => setSelected(row,input.checked));
      else if (input.name === "effects") setSelected(input,input.checked);
      else return;
      updateSelection();
    });
    deselect.addEventListener("click", () => {
      checked().forEach(input => setSelected(input,false));
      updateSelection();
    });
    updateSelection();
  }
  protected override async saveForm(_event:Event,data:Record<string,unknown>){
    if(this.applying)return;
    this.applying=true;
    try{
    const ids=Array.isArray(data.effects)?data.effects:typeof data.effects==="string"?[data.effects]:[];
    this.results=await applyCleanup(this.scope,ids.filter((id):id is string=>typeof id==="string"),this.includeInjuries);
    void this.render({force:true});
    }finally{this.applying=false;}
  }
}
const notices=new Set<string>();
export function resetCleanupNotice(combat:Combat){notices.delete(combat.id!);}
export async function postCleanupNotice(combat:Combat,affected?:string[],summary?:CombatSummarySnapshot){
  if(game.user?.id!==primaryGM()?.id||notices.has(combat.id!))return;
  const scope:CleanupScope={combat:combat.id!,actors:[...new Set([...(affected??Array.from(combat.combatants??[]).flatMap(p=>p.actor?[p.actor.uuid]:[])),...(summary?.actors.map(actor=>actor.uuid)??[])])],label:combat.name??"Ended combat"};
  // Include tagged actors even if removed from the tracker before combat ended.
  for(const actor of allActors())if(Array.from(actor.allApplicableEffects?.()??actor.effects).some(e=>effectCombat(e)===combat.id)&&!scope.actors!.includes(actor.uuid))scope.actors!.push(actor.uuid);
  const report=summary?buildCombatReport(summary):undefined;
  notices.add(combat.id!);
  try{await ChatMessage.create({content:`<section class="pneuma-status-cleanup-card">${report?combatReportHTML(report)+'<button type="button" data-copy-combat-summary data-chat-icon="fa-copy">Copy to paste in Discord</button>':'<p>'+escapeHTML(scope.label)+' ended. Review any remaining status effects.</p>'}<button type="button" data-status-cleanup data-gm-only="true">Clear Token Status Effects</button></section>`,whisper:[],blind:false,flags:{[M]:{statusCleanup:scope,...(report?{combatReport:report}:{})}}} as never);}
  catch(error){notices.delete(combat.id!);throw error;}
}
export function registerStatusCleanup(){
  Hooks.on("updateCombat",(combat:Combat)=>{if(combat.started)resetCleanupNotice(combat);});
  Hooks.on("pneumaCombatCleanupFinished",(combat:Combat,actors:string[],summary?:CombatSummarySnapshot)=>{void postCleanupNotice(combat,actors,summary).catch(error=>ui.notifications!.error(String(error)));});
  game.settings!.registerMenu(M,"statusCleanup",{name:"Artifact Cleanup",label:"Open cleanup",hint:"Review status effects and templates created by Combat Tools. Permanent critical injuries are protected by default.",icon:"fas fa-broom",type:StatusCleanup,restricted:true});
  Hooks.on("renderChatMessageHTML",(message:ChatMessage,html: HTMLElement)=>{
    const scope=flag(message,"statusCleanup") as CleanupScope|undefined;
    if(!scope)return;
    const report=flag(message,"combatReport") as CombatReport|undefined;
    if(report&&html)html.querySelectorAll<HTMLElement>('[data-copy-combat-summary]').forEach(node=>bindCardAction(node,async()=>{
      const markdown=combatReportMarkdown(report);
      try{await navigator.clipboard.writeText(markdown);ui.notifications!.info("Combat snapshot copied as Discord Markdown.");}
      catch{combatDialog({title:"Discord combat snapshot",content:'<p>Copy the Markdown below.</p><textarea readonly style="width:100%;min-height:300px">'+escapeHTML(markdown)+'</textarea>',buttons:{close:{label:"Close"}}}).render({force:true});}
    }));
    const buttons=html.querySelectorAll<HTMLElement>('[data-status-cleanup]');
    if(!game.user?.isGM){buttons.forEach(button => button.remove());return;}
    buttons.forEach(node=>bindCardAction(node,()=>new StatusCleanup(scope).render({force:true})));
  });
}
