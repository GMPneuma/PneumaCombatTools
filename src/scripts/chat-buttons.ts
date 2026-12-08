/** Shared presentation for Combat Tools chat controls only. Native roll links stay untouched. */
const controls=[
  ".pneuma-defense-controls button", ".pneuma-result-gm-actions button", '.pneuma-combat-outcome [data-chat-action="allowDamageOnMiss"]', '.pneuma-combat-outcome [data-chat-action="smartRetry"]', ".pneuma-evasion-override", ".pneuma-result-damage", ".pneuma-result-reset", ".pneuma-apply-damage", ".pneuma-apply-critical", ".pneuma-critical-reroll",
  ".pneuma-damage-status-slot", ".pneuma-armor-toggle", ".pneuma-damage-recovery-controls button", ".pneuma-quickhack-actions button",
  ".pneuma-grapple-controls button", "[data-aoe-action]", "[data-instant-action]", "[data-emp-select]", "[data-status-cleanup]", "[data-copy-combat-summary]",
  "[data-scene-effect-action]", "[data-trap-action]", "[data-ribs-apply]", ".pneuma-manual-controls button", ".pneuma-group-action button", ".pneuma-half-armor", ".pneuma-interact-armor", ".pneuma-ablate-armor"
  , '.pneuma-trap-card a.content-link[data-uuid^="ChatMessage."]', '.pneuma-trap-card a.content-link[data-type="ChatMessage"]'
].join(",");
const observed=new WeakSet<HTMLElement>();
const cardRoots='.pneuma-combat-message,.pneuma-manual-card,.pneuma-aoe-card,.pneuma-instant-card,.pneuma-emp-card,.pneuma-grapple-card,.pneuma-quickhack-card,.pneuma-status-cleanup-card';
// Public CSS classes on the existing nodes. Workflow attributes remain independent.
const cardKinds = [
  ["aoe", ".pneuma-aoe-card"], ["grapple", ".pneuma-grapple-card"],
  ["quickhack", ".pneuma-quickhack-card"],
  ["sceneEffect", ".pneuma-scene-effect-card"], ["manual", ".pneuma-manual-card"],
  ["treatment", ".pneuma-treatment-card"], ["instant", ".pneuma-instant-card"],
  ["emp", ".pneuma-emp-card"], ["injury", ".pneuma-injury-card"],
  ["statusCleanup", ".pneuma-status-cleanup-card"], ["customRoll", ".pneuma-custom-roll-card"],
  ["stat", ".pneuma-stat-card"], ["ammo", ".pneuma-ammo-notice"],
  ["selfAction", ".pneuma-self-action-report, .pneuma-ma-recovery-result"],
  ["exchange", ".pneuma-resolution-card"],
] as const;
const cardTypes = cardKinds.map(([, selector]) => selector).join(",");
const sectionKinds = [
  ["heading", ".rollcard-top"], ["roll", ".rollcard-bottom, .dice-roll"],
  ["area-controls", ".pneuma-aoe-actions"], ["damage-editor", ".pneuma-damage-editor"],
  ["actions", ".pneuma-grapple-controls, .pneuma-manual-controls, .pneuma-quickhack-actions"],
  ["receipts", ".pneuma-manual-receipts"], ["targets", ".pneuma-group-rows"],
  ["roll", ".pneuma-quickhack-roll, .pneuma-grapple-rolls"],
  ["effect", ".pneuma-instant-effect, .pneuma-attached-emp"],
] as const;
const controlActions = [
  ["allow-evasion", ".pneuma-evasion-override"], ["cancel", ".pneuma-cancel-exchange"],
  ["roll-damage", ".pneuma-result-damage"], ["apply-damage", ".pneuma-apply-damage"],
  ["apply-critical", ".pneuma-apply-critical"], ["reroll-critical", ".pneuma-critical-reroll"],
  ["select-damage-effect", ".pneuma-damage-status-slot"], ["edit-damage", ".pneuma-modify-damage"],
  ["show-roll-details", ".pneuma-group-total"], ["halve-armor", ".pneuma-half-armor"],
  ["interact-armor", ".pneuma-interact-armor"], ["always-ablate", ".pneuma-ablate-armor"],
  ["select-emp-items", "[data-emp-select]"], ["clear-status-effects", "[data-status-cleanup]"],
  ["copy-combat-summary", "[data-copy-combat-summary]"], ["apply-injury-damage", "[data-ribs-apply]"],
  ["open-attack", ".pneuma-trap-card a.content-link[data-uuid^='ChatMessage.'], .pneuma-trap-card a.content-link[data-type='ChatMessage']"],
] as const;
const sectionSelector = "[data-pneuma-section]," + sectionKinds.map(([, selector]) => selector).join(",");
const controlSelector = 'button,[role="button"],' + controlActions.map(([, selector]) => selector).join(",");
const actionClasses = new WeakMap<HTMLElement, string>();
const cssName = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase().replace(/[^a-z0-9-]+/g, "-");

function tagSection(node: HTMLElement, kind: string): void {
  node.classList.add("pneuma-chat-section", "pneuma-chat-section-" + cssName(kind));
}

function tagCard(root: HTMLElement, content: HTMLElement, kind?: string): boolean {
  const card = content.matches(cardTypes) ? content : content === root ? null : content.querySelector(cardTypes);
  kind ??= root.dataset.pneumaCardKind ?? cardKinds.find(([, selector]) => card?.matches(selector))?.[0];
  if (!kind) return false;
  root.dataset.pneumaCardKind = kind;
  root.classList.add("pneuma-chat-type", "pneuma-chat-type-" + cssName(kind));
  tagSection(content, "content");
  return true;
}

function tagElement(node: HTMLElement): void {
  node.classList.add("pneuma-chat-element", "pneuma-chat-element-" + node.localName);
  const data = node.dataset;
  if (node.matches(sectionSelector)) {
    const kind = data.pneumaSection ?? sectionKinds.find(([, selector]) => node.matches(selector))?.[0];
    if (kind) tagSection(node, kind);
  }
  if (!node.matches(controlSelector)) return;
  node.classList.add("pneuma-chat-control");
  const action = data.aoeAction === "show" ? "toggle-aoe-visibility"
    : data.pneumaControl ?? data.chatAction ?? controlActions.find(([, selector]) => node.matches(selector))?.[0]
      ?? data.aoeAction ?? data.quickhackAction ?? data.instantAction ?? data.trapAction
      ?? data.sceneEffectAction ?? data.action;
  const previous = actionClasses.get(node);
  const next = action ? "pneuma-chat-button-" + cssName(action) : undefined;
  if (previous === next) return;
  if (previous) node.classList.remove(previous);
  if (next) {
    node.classList.add(next);
    actionClasses.set(node, next);
  } else actionClasses.delete(node);
}

function tagTree(node: HTMLElement): void {
  tagElement(node);
  for (const child of Array.from(node.querySelectorAll("*"))) {
    if (child instanceof HTMLElement) tagElement(child);
    else child.classList.add("pneuma-chat-element", "pneuma-chat-element-" + child.localName);
  }
}

const icons:Record<string,string>={evade:'fa-person-running',damage:'fa-droplet',apply:'fa-bolt',injury:'fa-heart-crack',roll:'fa-dice',resist:'fa-shield-halved',retry:'fa-wrench',release:'fa-wrench',cancel:'fa-xmark',choose:'fa-list-check'};
const clicked=new WeakSet<HTMLElement>();
const disabled=(node:HTMLElement)=>node.matches(":disabled,[aria-disabled=\"true\"]");
function decorate(node:HTMLElement):void {
  tagElement(node);
  node.classList.add("pneuma-chat-button");
  const text=node.textContent?.trim()??"",action=node.dataset.chatAction??node.dataset.sceneEffectAction??node.dataset.trapAction??node.dataset.aoeAction??node.dataset.instantAction??node.dataset.quickhackAction??"";
  const gmOnly=!!node.dataset.trapAction || !!node.dataset.sceneEffectAction && action!=="avoid" || node.dataset.gmOnly==="true"
    || !!node.dataset.aoeAction && ["show","removeSmoke","scatter","scatterRandom","scatterAny","hit","miss","exclude","forcehit","add","reset","damageReset","damageResolved","effectsResolved"].includes(action)
    || !!node.dataset.instantAction && ["skip","reset","review"].includes(action);
  node.dataset.chatRole=gmOnly?"gm":"player";
  const iconOnly=!text || node.classList.contains("pneuma-damage-status-slot");
  node.classList.toggle("pneuma-chat-icon",iconOnly);
  if (node instanceof HTMLButtonElement && iconOnly && !gmOnly) node.classList.add("icon");
  const recovery=["reset","damageReset","damageResolved","effectsResolved","review","forcehit","exclude","skip","retry","release"].includes(action)
    || node.closest(".pneuma-damage-recovery-controls");
  const cancel=node.classList.contains("pneuma-cancel-exchange")||action==="cancel"||action==="removeSmoke";
  node.dataset.chatKind=node.matches(".pneuma-half-armor, .pneuma-interact-armor, .pneuma-ablate-armor, .pneuma-armor-toggle")?"toggle":cancel?"cancel":recovery?"recovery":"action";
  if(!iconOnly&&node.dataset.chatKind!=="toggle"&&!node.querySelector("i,img,svg")) {
    const icon=document.createElement("i");icon.setAttribute("aria-hidden","true");
    const inferred=node.matches('.pneuma-evasion-override')?'evade':node.matches('.pneuma-result-damage')?'damage'
      :node.matches('.pneuma-apply-damage,[data-ribs-apply]')?'apply':node.matches('.pneuma-apply-critical')?'injury'
      :node.matches('[data-emp-select]')?'choose':node.closest('.pneuma-group-action')?'roll':undefined;
    const name=node.dataset.chatIcon??(cancel?'fa-xmark':recovery?'fa-wrench':node.dataset.instantAction==='roll'?'fa-shield-halved':icons[action]??icons[inferred??'']??'fa-arrow-right');
    icon.className="fas "+name+" pneuma-chat-action-icon";node.prepend(icon);
  }
  const busy=clicked.has(node)&&disabled(node);
  node.classList.toggle("pneuma-chat-busy",busy);
  if(busy)node.setAttribute("aria-busy","true");else {node.removeAttribute("aria-busy");clicked.delete(node);}
  const completed=!busy&&disabled(node)&&(node.matches('.pneuma-apply-damage[data-pneuma-damage-target="recorded"]')
    || node.dataset.chatState==="applied");
  node.classList.toggle("pneuma-chat-complete",completed);
  if(completed&&iconOnly){node.title="Applied";node.setAttribute("aria-label","Applied");}
  if(!node.title&&node.getAttribute("aria-label"))node.title=node.getAttribute("aria-label")!;
}
export function styleChatButtons(root:HTMLElement, moduleCard=false, kind?: string):void {
  const content = root.querySelector<HTMLElement>(":scope > .message-content") ?? root;
  const taggedCard = tagCard(root, content, kind);
  if (!moduleCard && !taggedCard && !root.matches(cardRoots) && !root.querySelector(cardRoots + "," + controls)) return;
  for(const node of Array.from(root.querySelectorAll<HTMLElement>(controls)))decorate(node);
  if (taggedCard) tagTree(content);
  else if (moduleCard) {
    for (const section of Array.from(content.querySelectorAll<HTMLElement>("[data-pneuma-section], .pneuma-armor-controls, .pneuma-attached-effects"))) tagTree(section);
  }
  if(observed.has(root))return;observed.add(root);
  // Inspect changed controls/subtrees only; native dice expansion needs no full-card pass.
  const observer=new MutationObserver(records=>{
    const finish=globalThis.pneumaPerformance?.work("pneuma-combattools","chat.buttonChanges",root.dataset.messageId);
    observer.disconnect();
    const changed=new Set<HTMLElement>();
    const collect=(node:Node)=>{
      const element=node instanceof Element?node:node.parentElement;
      const button=element?.closest<HTMLElement>(controls);if(button&&root.contains(button))changed.add(button);
      if(element)for(const child of Array.from(element.querySelectorAll<HTMLElement>(controls)))changed.add(child);
    };
    for(const record of records){
      if (record.type === "childList") {
        for (const node of Array.from(record.addedNodes)) {
          if (taggedCard && node instanceof HTMLElement && content.contains(node)) tagTree(node);
          collect(node);
        }
        const button = (record.target as Element).closest?.<HTMLElement>(controls);
        if (button) changed.add(button);
      } else {
        if (taggedCard && record.target instanceof HTMLElement && content.contains(record.target)) tagElement(record.target);
        collect(record.target);
      }
    }
    for (const node of changed) if (root.contains(node)) {
      decorate(node);
      if (taggedCard) tagTree(node);
    }
    watch();
    finish?.();
  });
  const watch=()=>observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["disabled","aria-disabled","aria-pressed","title","data-gm-only","data-chat-state","data-chat-action","data-aoe-action","data-pneuma-control"]});
  root.addEventListener("click",event=>{
    const node=(event.target as Element).closest<HTMLElement>(controls);
    if(node&&!disabled(node)){clicked.add(node);setTimeout(()=>{observer.disconnect();decorate(node);watch();},0);}
  },true);
  watch();
}
export function registerChatButtons():void {
  Hooks.on("renderChatMessageHTML",(message:ChatMessage,html: HTMLElement)=>{
    const finish=globalThis.pneumaPerformance?.work("pneuma-combattools","chat.buttons",message.id ?? undefined);
    try {
      if (!html || !message.visible || message.isContentVisible === false || (message.blind && !game.user?.isGM)) return;
      const flags = foundry.utils.getProperty(message, "flags.pneuma-combattools") as Record<string, unknown> | undefined;
      const kind = ["exchange", "grapple", "quickhack", "aoe", "sceneEffect"].find(key => flags?.[key]);
      styleChatButtons(html, !!flags, kind);
    }
    finally { finish?.(); }
  });
}
