/** Stable presentation sections; content is already-rendered native/module markup. */
const labels = {
  pending: "Pending attack", attack: "Attack", evade: "Evasion", result: "Result",
  "damage-roll": "Damage roll", "damage-apply": "Apply damage", recovery: "Recovery", effects: "Effects",
} as const;

function escapeLabel(label:string):string {
  return label.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

export function resolutionSection(kind: keyof typeof labels, content: string, classes = "", label:string = labels[kind]): string {
  const heading=escapeLabel(label);
  return '<section class="pneuma-resolution-section pneuma-resolution-' + kind + ' pneuma-chat-section pneuma-chat-section-' + kind + (classes ? ' ' + classes : '')
    + '" data-pneuma-section="' + kind + '" aria-label="' + heading + '">'
    + '<h4 class="pneuma-resolution-label pneuma-resolution-' + kind + '-label">' + heading + '</h4>'
    + '<div class="pneuma-resolution-body pneuma-resolution-' + kind + '-body">' + content + '</div></section>';
}

/** Shared presentation only: workflow permissions and rule resolution stay with their owners. */
export function rollOutcomeClass(won: boolean | undefined): string {
  return won === undefined ? "" : won ? "pneuma-roll-winner" : "pneuma-roll-loser";
}
export function styleRollOutcome(root: HTMLElement, won: boolean | undefined): void {
  root.classList.toggle("pneuma-roll-winner",won === true);
  root.classList.toggle("pneuma-roll-loser",won === false);
}
export function styleOpposedRolls(root: HTMLElement, sourceWins: boolean | undefined): void {
  Array.from(root.children).forEach((row,index) => styleRollOutcome(row as HTMLElement,
    sourceWins === undefined ? undefined : index === 0 ? sourceWins : !sourceWins));
}
export function combatCardKind(message: ChatMessage): "exchange" | "grapple" | "quickhack" | "aoe" | "sceneEffect" | undefined {
  if(foundry.utils.getProperty(message,"flags.pneuma-combattools.aoePrivate"))return "aoe";
  return (["exchange","grapple","quickhack","aoe","sceneEffect"] as const).find(kind =>
    !!foundry.utils.getProperty(message,"flags.pneuma-combattools." + kind));
}
export function canRenderCombatCard(message: ChatMessage): boolean {
  return !!message.visible && message.isContentVisible !== false && (!message.blind || !!game.user?.isGM);
}
/** Add common scope without replacing any native or third-party-decorated nodes. */
export function decorateSharedCard(root: HTMLElement, message: ChatMessage): void {
  const kind = combatCardKind(message);
  if (!kind || !canRenderCombatCard(message)) return;
  root.classList.add("pneuma-combat-message");
  root.dataset.pneumaCardKind = kind;
}

const cardActions=new WeakMap<HTMLElement,(event:MouseEvent)=>unknown>();
/** Replace only this module's action listener when the same card is decorated again. */
export function bindCardAction(node:HTMLElement,action:(event:MouseEvent)=>unknown):void {
  const previous=cardActions.get(node);
  if(previous)node.removeEventListener('click',previous);
  cardActions.set(node,action);
  node.addEventListener('click',action);
}

export function chatMessageMounted(id: string): boolean {
  const chat = ui.chat;
  const selector = '.chat-log .message[data-message-id="' + CSS.escape(id) + '"]';
  return !!(chat?.element?.querySelector(selector) || chat?.popout?.element?.querySelector(selector));
}

/** Refresh the mounted card through the native ChatLog queue. The pinned types omit this method. */
export function refreshChatMessage(message: ChatMessage): Promise<void> | undefined {
  const chat = ui.chat as (typeof ui.chat & {updateMessage(message: ChatMessage): Promise<void>}) | undefined;
  return chat?.updateMessage(message);
}

type OpposedRollView = {html:string;label?:string};
type OpposedView = {
  pending?:string; attack?:OpposedRollView; defense?:OpposedRollView; hit?:boolean;
  result?:string; damage?:string; effects?:string; heading?:string;
};

/** Render the contents of a resolution card from native roll markup and owner-supplied outcome text. */
export function opposedSections(view:OpposedView):string {
  let html=view.heading ?? "";
  if (view.pending!==undefined) return html+resolutionSection("pending",view.pending);
  if (view.attack) html+=resolutionSection("attack",view.attack.html,
    "pneuma-attack-result "+rollOutcomeClass(view.hit),view.attack.label);
  if (view.defense) html+=resolutionSection("evade",view.defense.html,
    "pneuma-defense-result "+rollOutcomeClass(view.hit===undefined ? undefined : !view.hit),view.defense.label);
  if (view.result!==undefined) html+=resolutionSection("result",view.result);
  html+=view.damage ?? "";
  if (view.effects) html+=resolutionSection("effects",view.effects,"","Effect");
  return html;
}

type CardAction = {
  label:string; sectionLabel?:string; kind:"defend"|"roll"|"apply"|"cancel"; run:(event:MouseEvent)=>Promise<void|false>;
};
export function rollDamageControl(label:string,nativeAction=false):string {
  const name=escapeLabel(label);
  return '<button type="button" class="pneuma-result-damage"'+(nativeAction ? ' data-action="pneumaRollDamage"' : '')+
    ' aria-label="'+name+'" title="'+name+' (Click to roll immediately; Shift-click to modify)"><i class="fas fa-droplet" aria-hidden="true"></i></button>';
}

export function opposedButton(kind:CardAction["kind"],label:string):HTMLButtonElement {
  if (kind==="roll") {
    const template=document.createElement("template");
    template.innerHTML=rollDamageControl(label);
    return template.content.firstElementChild as HTMLButtonElement;
  }
  const button=document.createElement("button");
  button.type="button";
  if (kind==="cancel") {
    button.className="pneuma-cancel-exchange";
    button.dataset.gmOnly="true";
  }
  if (kind==="apply") {
    button.className="pneuma-apply-damage";
    button.title=label;
    button.setAttribute("aria-label",label);
    const icon=document.createElement("i");
    icon.className="fas fa-bolt";
    icon.setAttribute("aria-hidden","true");
    button.append(icon);
  } else button.textContent=label;
  return button;
}

export function mountOpposedActions(root:HTMLElement,actions:CardAction[]) {
  root.querySelectorAll("[data-pneuma-opposed-control]").forEach(node => node.remove());
  if (!actions.length) return;
  const controls=document.createElement("div");
  controls.className="pneuma-defense-controls";
  controls.dataset.pneumaOpposedControl="";
  const buttons:HTMLButtonElement[]=[];
  for (const action of actions) {
    const button=opposedButton(action.kind,action.label);
    button.dataset.pneumaOpposedControl="";
    buttons.push(button);
    bindCardAction(button,async event=>{
      if (button.disabled) return;
      buttons.forEach(node=>node.disabled=true);
      try {
        if (await action.run(event)!==false) {
          buttons.forEach(node=>node.remove());
          controls.remove();
          return;
        }
      } catch (error) {ui.notifications?.error(error instanceof Error ? error.message : String(error));}
      buttons.forEach(node=>node.disabled=false);
    });
    const outcome=action.kind==="roll" && root.querySelector(".pneuma-combat-outcome");
    if (outcome) outcome.prepend(button);
    else if (action.kind==="apply") {
      const row=document.createElement("div");
      row.className="pneuma-damage-recipient";
      const label=document.createElement("span");
      label.className="pneuma-damage-recipient-label";
      label.textContent=action.label;
      row.append(label,button);
      controls.append(row);
    } else controls.append(button);
  }
  if (!controls.childElementCount) return;
  let slot=root.querySelector(".pneuma-resolution-pending-body,.pneuma-resolution-damage-apply-body");
  const apply=actions.find(action=>action.kind==="apply");
  if (!slot && apply) {
    root.insertAdjacentHTML("beforeend",resolutionSection("damage-apply","","",apply.sectionLabel));
    slot=root.querySelector(".pneuma-resolution-damage-apply-body");
    slot?.closest("section")?.setAttribute("data-pneuma-opposed-control","");
  }
  (slot ?? root).append(controls);
}

export const opposedCards=Object.freeze({version:1,render:opposedSections,mountActions:mountOpposedActions});
