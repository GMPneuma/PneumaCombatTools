import {installMockLibWrapper} from "./lib-wrapper-fixture.mjs";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const {chromium}=await import(process.env.PNEUMA_PLAYWRIGHT_MODULE || "playwright");
const browser=await chromium.launch({channel:"msedge",headless:true});
try {
 const page=await browser.newPage();
 await page.evaluate(installMockLibWrapper);
 await page.setContent('<main><ol><li class="total-mods">Total Mods</li></ol></main>');
 await page.evaluate(()=>{
  window.hasInjury=(actor,name)=>actor.items?.some(i=>i.name===name)??false;
  window.CONFIG={statusEffects:[{id:"prone",name:"Prone"},{id:"stunned",name:"Stunned"},{id:"blind",name:"Blind"},{id:"dead",name:"Dead"}]};
  window.foundry={utils:{randomID:()=>"application-test"},applications:{handlebars:{renderTemplate:(...args)=>window.renderTemplate(...args)}}};
  window.game={settings:{get:()=>true},i18n:{localize:()=>"Damage",format:()=>"Apply damage"},user:{isGM:true},users:{get:()=>({active:true})}};
  window.hooks={};window.Hooks={on:(name,fn)=>{(window.hooks[name]??=[]).push(fn);}};
  window.wrap=nodes=>({length:nodes.length,find:s=>window.wrap(nodes.flatMap(n=>[...n.querySelectorAll(s)])),
   prop:(key,value)=>{nodes.forEach(n=>n[key]=value);return window.wrap(nodes);},attr:(key,value)=>{nodes.forEach(n=>n.setAttribute(key,value));return window.wrap(nodes);},remove:()=>nodes.forEach(n=>n.remove()),first:()=>window.wrap(nodes.slice(0,1)),last:()=>window.wrap(nodes.slice(-1)),before:n=>nodes[0]?.before(n),after:n=>nodes[0]?.after(n),
   append:n=>nodes[0]?.append(n),on:(event,fn)=>nodes.forEach(n=>n.addEventListener(event,fn))});
 });
 const native=(await readFile('dist/scripts/self-chat-operation.js','utf8')).replace(/^import .*$/gm,'')+'\n'+(await readFile(new URL('../dist/scripts/native-combat.js',import.meta.url),'utf8')).replace(/^import .*$/gm,'');
 await page.addScriptTag({type:'module',content:native+'\nObject.assign(window,{attackDialog,registerAttackDialog});'});
 await page.waitForFunction(()=>!!window.attackDialog);
 const aware=await page.evaluate(async()=>{
  registerAttackDialog();let turn=0;
  const roll={async handleRollDialog(event){
   if(event.ctrlKey||event.type==='click')throw new Error('GM must see awareness choice');
   for(const hook of hooks.renderCPRRollDialog)hook({rollData:this},document.body);
   for(const hook of hooks.renderCPRRollDialog)hook({rollData:this},document.body);
   const rows=document.querySelectorAll('.pneuma-unaware-choice');if(rows.length!==1)throw new Error('Duplicate awareness rows');
   const input=rows[0].querySelector('input');if(input.checked)throw new Error('Checkbox leaked between attacks');
   if(turn++===0){input.checked=true;input.dispatchEvent(new Event('change'));}
   return true;
  }};
  return [await attackDialog(roll,{},{},{type:'click',ctrlKey:true}),await attackDialog(roll,{},{},{type:'click'})];
 });
 assert.deepEqual(aware,[{confirmed:true,unaware:true},{confirmed:true,unaware:false}]);
 const structure = await readFile(new URL('../dist/scripts/card-structure.js', import.meta.url), 'utf8');
 await page.addScriptTag({type:'module',content:structure+'\nObject.assign(window,{bindCardAction,refreshChatMessage,chatMessageMounted,opposedSections,opposedButton,rollDamageControl,resolutionSection,rollOutcomeClass,combatCardKind,canRenderCombatCard,decorateSharedCard});'});
 await page.waitForFunction(()=>!!window.resolutionSection);
 const catalog=await readFile(new URL('../dist/scripts/instant-catalog.js',import.meta.url),'utf8');
 await page.addScriptTag({type:'module',content:catalog.replace(/^export .* from .*$/gm,'')+'\nObject.assign(window,{instantEffects,instantId});'});
 await page.addScriptTag({type:"module",content:(await readFile("dist/scripts/status-catalog.js","utf8"))+"\nwindow.masterStatuses=masterStatuses;"});
 await page.addScriptTag({type:'module',content:(await readFile('dist/scripts/shared.js','utf8'))+'\nObject.assign(window,{escapeHTML,escape:escapeHTML,escapeInstant:escapeHTML});'});
 await page.waitForFunction(()=>!!window.instantEffects);
 const statusSource = await readFile(new URL('../dist/scripts/damage-status.js', import.meta.url), 'utf8');
 await page.addScriptTag({type:'module',content:statusSource.replace(/^import .*$/gm,'')+'\nObject.assign(window,{chooseDamageStatuses,damageStatusChoices,validateDamageStatuses,canonicalDamageStatus,inherentDamageStatuses,lockedDamageStatuses,renderDamageStatusPicker});'});
 await page.waitForFunction(()=>!!window.chooseDamageStatuses);
 const criticalSource = 'const esc=window.escapeHTML;'+(await readFile('dist/scripts/native-lookup.js','utf8'))+'\n'+(await readFile(new URL('../dist/scripts/critical-injury.js', import.meta.url), 'utf8')).replace(/^import .*$/gm,'');
 await page.addScriptTag({type:'module',content:criticalSource.replace('import(utilsPath)', 'Promise.resolve({default:window.criticalUtils})')+'\nObject.assign(window,{hasCriticalInjury,criticalLocation,damageSixes,rollCriticalInjury,criticalInjuryRow,injuryKey,injuryResult});'});
 await page.waitForFunction(()=>!!window.hasCriticalInjury);
 const applicationSource = (await readFile('dist/scripts/actor-mutation.js','utf8'))+'\n'+(await readFile(new URL('../dist/scripts/native-wrappers.js', import.meta.url), 'utf8'))+'\n'+(await readFile(new URL('../dist/scripts/damage-application.js', import.meta.url), 'utf8')).replace(/^import .*$/gm,'');
 await page.addScriptTag({type:'module',content:applicationSource+'\nObject.assign(window,{compactDamageApplication,captureWithChat,captureDamageApplication,isDamageCaptureView,blockedArmorApplication,withActorMutation,registerNativeWrapper});'});
 await page.waitForFunction(()=>!!window.compactDamageApplication);
 const skullResult=await page.evaluate(async()=>{
   const actor={items:[{name:"Cracked Skull"}],system:{derivedStats:{hp:{value:30}}},async update(data){this.system.derivedStats.hp.value=data["system.derivedStats.hp.value"];}};
   foundry.utils.getProperty=(o,p)=>p.split(".").reduce((v,k)=>v?.[k],o);
   const chat={RenderDamageApplicationCard(){}};
   window.renderTemplate=async(_t,data)=>'<div class="rollcard"><a data-action="toggleVisibility" data-visible-element="d6-data-details">'+data.hpReduction+'</a><div class="d6-data-details">Details</div></div>';
   let captured;
   await captureWithChat(chat,actor,"Target","head","skull",async view=>{
     await view.update({"system.derivedStats.hp.value":16});
     chat.RenderDamageApplicationCard({actor:view,location:"head",rawDamageDealt:12,totalDamageDealt:17,totalDamageReduction:3,hpReduction:14,damageLethal:true});
   },undefined,data=>captured={hp:data.hpReduction,raw:data.rawDamageDealt,total:data.totalDamageDealt},true);
   return {hp:actor.system.derivedStats.hp.value,captured};
 });
 assert.deepEqual(skullResult,{hp:10,captured:{hp:20,raw:18,total:23}});
 const armor=await readFile(new URL('../dist/scripts/half-armor.js',import.meta.url),'utf8');
 await page.addScriptTag({type:'module',content:armor+'\nObject.assign(window,{damageCardOptions,halfArmorControl,armorIgnorePercent});'});
 await page.waitForFunction(()=>!!window.halfArmorControl);
 await page.addScriptTag({type:'module',content:(await readFile('dist/scripts/close-armor.js','utf8'))+'\nwindow.weaponArmor=weaponArmor;'});
 await page.addScriptTag({type:'module',content:(await readFile('dist/scripts/damage-editor.js','utf8')).replace(/^import .*$/gm,'')+'\nwindow.renderDamageEditor=renderDamageEditor;'});
 await page.waitForFunction(()=>!!window.renderDamageEditor && !!window.weaponArmor);
 await page.addScriptTag({type:'module',content:(await readFile('dist/scripts/encounter.js','utf8'))+'\nObject.assign(window,{resolveEncounter,encounterRef,tokenEncounter});'});
 const damage=(await readFile(new URL('../dist/scripts/damage-flow.js',import.meta.url),'utf8')).replace(/^import .*$/gm,'');
 await page.addScriptTag({type:'module',content:damage.replace('import(path)', 'Promise.resolve({cprFormPrompt:({data})=>window.nativeDamageDialog.showDialog(data)})')+'\nObject.assign(window,{damageValues,damageContent,renderDamage,rollDamage});'});
 await page.addScriptTag({type:'module',content:(await readFile('dist/scripts/attack-title.js','utf8')).replace(/^import .*$/gm,'')+'\nObject.assign(window,{attackHeading});'});
 await page.waitForFunction(()=>!!window.attackHeading);
 const combat=(await readFile(new URL('../dist/scripts/combat-resolution.js',import.meta.url),'utf8')).replace(/^import .*$/gm,'');
 await page.addScriptTag({type:'module',content:(await readFile('dist/scripts/pending-card-refresh.js','utf8')).replace(/^import .*$/gm,'')+'\nwindow.PendingCardRefresh=PendingCardRefresh;'});
 await page.waitForFunction(()=>!!window.PendingCardRefresh);
 await page.addScriptTag({type:'module',content:"const deviceOperatorLine=()=>'';"+combat+'\nwindow.exchangeContent=exchangeContent;window.decorateCombatMessage=decorateCombatMessage;'});
 await page.waitForFunction(()=>!!window.exchangeContent);
 const states=await page.evaluate(()=>{
  const root=document.createElement('li');root.className='chat-message';
  const snapshots=[];
  for(const state of ['waiting','applying','resolved','cancelled']) {
   for(const damage of [undefined,'rolling','rolled','applying','applied','review']) {
    decorateCombatMessage(root,{state,hit:true,damage:damage?{status:damage}:undefined});
    snapshots.push({root:root.className,exchange:root.dataset.pneumaExchangeState,
      damage:root.dataset.pneumaDamageState,outcome:root.dataset.pneumaOutcome});
   }
  }
  decorateCombatMessage(root,{state:'resolved',hit:false});
  return {snapshots,last:{...root.dataset}};
 });
 assert.equal(states.snapshots.length,24);
 for(const entry of states.snapshots){
  assert.equal(entry.root,'chat-message pneuma-combat-message');
  assert.equal(entry.outcome,entry.exchange==='resolved'?'hit':'none');
  assert.ok(['none','rolling','rolled','applying','applied','review'].includes(entry.damage));
 }
 assert.deepEqual(states.last,{pneumaExchangeState:'resolved',pneumaDamageState:'none',pneumaOutcome:'miss'});
 const layout=await page.evaluate(()=>{
  const attack='<div class="rollcard"><div class="rollcard-top"><div class="cpr-block">Heavy Pistol<div class="rollcard-subtitle"><div class="rollcard-subtitle-center">Attack</div><div class="rollcard-subtitle-right"><a data-action="rollDamage">drop</a></div><div class="rollcard-subtitle-2-center">Smart</div></div></div></div><div class="rollcard-bottom"><div class="cpr-block">24</div></div></div>';
  const defense='<div class="rollcard"><div class="rollcard-top"><div class="cpr-block"><div class="text-normal">Evasion</div><div class="text-small">Skill</div></div></div><div class="rollcard-bottom"><div class="cpr-block"><span data-visible-element="d10-data-details">10</span><div class="d10-data-details hide">mods</div></div></div></div>';
  const data={state:'resolved',hit:true,weaponId:'weapon',attackerName:'Pex',defenderName:'Yam',html:attack,defense:{html:defense,total:10}};
  document.body.innerHTML=exchangeContent(data);
  const win=document.querySelector('.pneuma-attack-result').className;
  const loss=document.querySelector('.pneuma-defense-result').className;
  const duplicate=document.body.textContent.includes('Skill')||document.body.textContent.includes('Yam · Evasion');
  const drop=document.querySelector('.pneuma-combat-outcome [data-action="pneumaRollDamage"]');
  const sourceDrop=document.querySelector('.pneuma-attack-result [data-action="rollDamage"]');
  const scoped=document.querySelector('[data-visible-element="pneuma-defense-d10-data-details"]');
  document.body.innerHTML=exchangeContent({...data,hit:false,damageAllowedOnMiss:false});
  if(document.querySelector('[data-action="pneumaRollDamage"]'))throw Error('Ordinary miss offered damage');
  document.body.innerHTML=exchangeContent({...data,hit:false,damageAllowedOnMiss:true});
  return {win,loss,duplicate,drop:!!drop,sourceDrop:!!sourceDrop,scoped:!!scoped,
    missDrop:!!document.querySelector('.pneuma-combat-outcome [data-action="pneumaRollDamage"]'),missWin:document.querySelector('.pneuma-defense-result').className};
 });
 assert.match(layout.win,/winner/);assert.match(layout.loss,/loser/);assert.equal(layout.duplicate,false);
 assert.equal(layout.drop,true);assert.equal(layout.sourceDrop,false);assert.equal(layout.scoped,true);
 assert.equal(layout.missDrop,true);assert.match(layout.missWin,/winner/);
 const result=await page.evaluate(async()=>{
  const html='<div class="rollcard"><div class="rollcard-top"><div class="cpr-block"><div class="text-normal">Heavy Pistol</div><div class="rollcard-subtitle-2-center">Smart</div><a class="clickable" data-action="applyDamage" data-total-damage="22" data-bonus-damage="5" data-damage-location="head" data-damage-lethal="true" data-ablation="2" data-ignore-armor-percent="0.5" data-ammo-variety="armorPiercing"></a></div></div><span class="clickable" data-action="toggleVisibility" data-visible-element="d6-data-details">22</span><div class="d6-data-details hide">Dice details</div></div>';
  const values=damageValues(html);
  const data={state:'resolved',hit:true,weaponId:'weapon',attacker:'a',defender:'d',attackerName:'Attacker',defenderName:'Defender',title:'Ranged',ranged:true,dv:13,total:18,
   html:'<div class="rollcard"><a class="clickable" data-action="rollDamage">Blood drop</a></div>'};
  const pending=exchangeContent(data);
  const rolled=window.damageFixture={...data,damage:{status:'rolled',user:'gm',nonce:'n',result:{html,values}}};
  document.body.innerHTML='<div class="message-content">'+exchangeContent(rolled)+'</div>';
  window.fromUuid=async()=>({actor:{isOwner:true}});
  const requests=[];
  await renderDamage({id:'msg'},rolled,document.body,async action=>requests.push(action));
  return {header:document.querySelector('.pneuma-damage-heading')?.textContent,
   weaponRepeated:document.querySelector('.pneuma-damage-result')?.textContent.includes('Heavy Pistol'),
   bolts:document.querySelectorAll('.pneuma-damage-application .fa-bolt').length,
   destinations:[...document.querySelectorAll('.pneuma-apply-damage')].map(n=>n.dataset.pneumaDamageTarget),
   values,pending,applyButtons:[...document.querySelectorAll('.pneuma-damage-recipient')].map(n=>n.textContent),
   nativeApply:document.querySelectorAll('[data-action="applyDamage"]').length,
   detail:document.querySelector('[data-visible-element="d6-data-details"]')?.textContent,
   unaware:exchangeContent({...data,unaware:true}),requests};
 });
 assert.deepEqual(result.values,{total:22,bonus:5,location:'head',ablation:2,ammo:'armorPiercing',ignorePercent:0.5,ignoreBelow:0,lethal:true});
 assert.match(result.pending,/pneumaRollDamage/);
 assert.equal(await page.locator(".pneuma-resolution-damage-roll .pneuma-damage-status-slot").count(),3);assert.equal(await page.locator("button.pneuma-apply-damage").count(),2);
 assert.equal(result.header,'Smart');assert.equal(result.weaponRepeated,false);assert.equal(result.bolts,2);assert.deepEqual(result.destinations,['recorded','selected']);
 assert.deepEqual(result.applyButtons,['Defender','Selected Token']);
 assert.equal(result.nativeApply,0);assert.equal(result.detail,'22');assert.equal(result.requests.length,0);
 assert.match(result.unaware,/Defender unaware/);
 const missControls=await page.evaluate(async()=>{
  const states=[];
  for(const isGM of [false,true]){
   game.user.isGM=isGM;const data={...damageFixture,hit:false,damage:undefined};const sent=[];
   document.body.innerHTML='<div class="message-content">'+exchangeContent(data)+'</div>';
   await renderDamage({id:'miss'},data,document.body,async action=>sent.push(action));
   const drop=document.querySelector('[data-action="pneumaRollDamage"]');drop?.click();
   const allow=[...document.querySelectorAll('button')].find(b=>b.textContent==='Allow damage on miss');
   states.push({absent:!drop,override:!!allow,sent:sent.length});if(allow){allow.click();await Promise.resolve();if(sent[0]!=='damageAllowMiss')throw Error('Wrong override action');}
  }
  game.user.isGM=true;const data={...damageFixture,hit:false,damage:undefined,damageAllowedOnMiss:true};
  document.body.innerHTML='<div class="message-content">'+exchangeContent(data)+'</div>';
  await renderDamage({id:'allowed'},data,document.body,async()=>{});
  return {states,enabled:document.querySelector('[data-action="pneumaRollDamage"]').getAttribute('aria-disabled')!=='true'};
 });
 assert.deepEqual(missControls,{states:[{absent:true,override:false,sent:0},{absent:true,override:true,sent:0}],enabled:true});
 const applied=await page.evaluate(async()=>{
  const data={...window.damageFixture,damage:{...window.damageFixture.damage,status:'applied',recordedApplied:true}};
  document.body.innerHTML='<div class="message-content">'+exchangeContent(data)+'</div>';
  await renderDamage({id:'msg'},data,document.body,async()=>{throw Error('Disabled bolt must not run');});
  const recorded=document.querySelector('[data-pneuma-damage-target="recorded"]');recorded.click();
  return {recorded:recorded.getAttribute('aria-disabled'),selected:document.querySelector('[data-pneuma-damage-target="selected"]').getAttribute('aria-disabled'),
   effectButtons:document.querySelectorAll(".pneuma-damage-status-slot").length,locked:!!document.querySelector(".pneuma-damage-status-locked"),
   afterDice:!!(document.querySelector('[data-visible-element="d6-data-details"]').compareDocumentPosition(document.querySelector('.pneuma-damage-application')) & Node.DOCUMENT_POSITION_FOLLOWING)};
 });
 assert.equal(applied.recorded,'true');assert.equal(applied.selected,null);assert.equal(applied.afterDice,true);assert.equal(applied.effectButtons,0);assert.equal(applied.locked,true);

 // Sections must not expose the saved attack/damage while defense is pending.
 const sections = await page.evaluate(async () => {
   const fixture = window.damageFixture;
   const snapshots = [];
   for (const state of ["waiting", "applying", "cancelled"]) {
     document.body.innerHTML = exchangeContent({...fixture, state, title: "Pending weapon"});
     snapshots.push({
       state, kinds: [...document.querySelectorAll("[data-pneuma-section]")].map(n => n.dataset.pneumaSection),
       hasRoll: !!document.querySelector(".pneuma-attack-result, .pneuma-damage-result"),
       slot: !!document.querySelector(".pneuma-resolution-pending-body .pneuma-pending-controls"),
     });
   }
   document.body.innerHTML = '<div class="message-content">' + exchangeContent(fixture) + '</div>';
   await renderDamage({id:"sections"}, fixture, document.body, async()=>{});
   const kinds = [...document.querySelectorAll("[data-pneuma-section]")].map(n=>n.dataset.pneumaSection);
   const structure = [...document.querySelectorAll(".pneuma-resolution-section")].every(n =>
     n.querySelector(":scope > .pneuma-resolution-body") && (n.querySelector(":scope > .pneuma-resolution-label")
       || n.dataset.pneumaSection === "recovery" && n.getAttribute("aria-label") === "Recovery" && n.querySelector('[data-gm-only="true"]')));
   const applicationInside = !!document.querySelector(".pneuma-resolution-damage-apply-body .pneuma-apply-damage");
   const resetInside = !!document.querySelector(".pneuma-resolution-result-body [data-pneuma-control=reset-damage-roll]");
   const dropInside = !document.querySelector("[data-action=pneumaRollDamage]") && resetInside;
   const recovering = {...fixture, damage:{status:"rolling", user:"gm", nonce:"n"}};
   document.body.innerHTML = '<div class="message-content">' + exchangeContent(recovering) + '</div>';
   await renderDamage({id:"recovery"}, recovering, document.body, async()=>{});
   const recovery = !!document.querySelector(".pneuma-resolution-recovery-body button");
   const prematureApply = !!document.querySelector(".pneuma-resolution-damage-apply");
   const cancelled = exchangeContent({...fixture,state:"cancelled"});
   return {snapshots,kinds,structure,applicationInside,dropInside,recovery,prematureApply,cancelled};
 });
 for (const snapshot of sections.snapshots) {
   assert.deepEqual(snapshot.kinds,["pending"]); assert.equal(snapshot.hasRoll,false); assert.equal(snapshot.slot,true);
 }
 assert.deepEqual(sections.kinds,["attack","result","damage-roll","damage-apply","effects"]);
 assert.equal(sections.structure,true); assert.equal(sections.applicationInside,true); assert.equal(sections.dropInside,true);
 assert.equal(sections.recovery,true); assert.equal(sections.prematureApply,false);
 assert.match(sections.cancelled,/Exchange cancelled by GM/);

 const presentationCSS=await readFile(new URL("../src/styles/pneuma-combattools.css",import.meta.url),"utf8");
 await page.addStyleTag({content:presentationCSS});

 const presentation=await page.evaluate(()=>{
   document.body.className="";
   document.body.innerHTML='<div class="chat-log"><div class="chat-message pneuma-combat-message" style="width:300px">'+exchangeContent({
     ...window.damageFixture,defense:{total:14,fee:1,html:'<div class="rollcard"><div class="rollcard-top"><div class="cpr-block"><div class="text-normal">Evasion</div></div></div><div class="rollcard-bottom">14</div></div>'}
   })+'</div></div>';
   const labels=[...document.querySelectorAll(".pneuma-resolution-attack-label,.pneuma-resolution-evade-label,.pneuma-resolution-result-label,.pneuma-resolution-damage-roll-label")];
   const cost=document.querySelector(".pneuma-evasion-cost");
   const heading=cost.parentElement;
   const baseHidden=labels.every(label=>getComputedStyle(label).display==="none");
   const skin=document.createElement("style");skin.textContent=".pneuma-resolution-label{display:block}";document.head.append(skin);
   const skinCanShow=labels.every(label=>getComputedStyle(label).display==="block");skin.remove();
   const slot=document.createElement("button");slot.className="pneuma-damage-status-slot";slot.innerHTML='<img alt="status">';
   document.querySelector(".pneuma-combat-message").append(slot);
   const native=document.createElement("style");native.textContent=".chat-log .chat-message button{background:white}";document.head.append(native);
   return {labelCount:labels.length,baseHidden,skinCanShow,cost:cost.textContent,
     inHeader:!!cost.closest(".rollcard-top"),standalone:document.querySelectorAll("p.pneuma-evasion-cost").length,
     right:cost.getBoundingClientRect().right>=heading.getBoundingClientRect().right-12,
     buttonBackground:getComputedStyle(slot).backgroundColor,imageBackground:getComputedStyle(slot.firstElementChild).backgroundColor,
     imageBorder:getComputedStyle(slot.firstElementChild).borderWidth,imageFilter:getComputedStyle(slot.firstElementChild).filter};
 });
 assert.equal(presentation.labelCount,4);assert.equal(presentation.baseHidden,true);assert.equal(presentation.skinCanShow,true);
 assert.equal(presentation.cost,"1 LUCK");assert.equal(presentation.inHeader,true);assert.equal(presentation.standalone,0);assert.equal(presentation.right,true);
 assert.equal(presentation.buttonBackground,"rgb(227, 227, 223)");assert.equal(presentation.imageBackground,"rgba(0, 0, 0, 0)");
 assert.equal(presentation.imageBorder,"0px");assert.equal(presentation.imageFilter,"brightness(0)");

 // A skin can turn labels into side strips without rebuilding native content.
 const css = await readFile(new URL("../src/styles/pneuma-combattools.css", import.meta.url), "utf8");
 await page.addStyleTag({content:css});
 await page.addStyleTag({content:'.pneuma-resolution-section{display:grid;grid-template-columns:24px minmax(0,1fr)}.pneuma-resolution-label{writing-mode:vertical-rl}.pneuma-resolution-body{grid-column:2}'});
 const skin = await page.evaluate(() => {
   document.body.className="chat-message pneuma-combat-message";
   document.body.style.width="280px";
   document.body.innerHTML=exchangeContent({...window.damageFixture,defense:{html:'<div class="rollcard"><div class="cpr-block">Evasion</div></div>',total:10}});
   const label=document.querySelector(".pneuma-resolution-attack-label");
   const body=document.querySelector(".pneuma-resolution-attack-body");
   const drop=document.querySelector("[data-action=pneumaRollDamage]");
   return {mode:getComputedStyle(label).writingMode,bodyWidth:body.getBoundingClientRect().width,
     buttonWidth:drop.getBoundingClientRect().width,evade:!!document.querySelector(".pneuma-resolution-evade-body .rollcard")};
 });
 assert.equal(skin.mode,"vertical-rl"); assert.ok(skin.bodyWidth>0); assert.ok(skin.buttonWidth>0); assert.equal(skin.evade,true);



 const inCard = await page.evaluate(async () => {
   const data={...window.damageFixture,damage:{...window.damageFixture.damage,statusEffects:["prone"]}};
   document.body.innerHTML='<div class="message-content">'+exchangeContent(data)+'</div>';
   window.sent=[];let dialogs=0;let cancel=false;
   window.ui={notifications:{error:message=>{throw Error(message);}}};
   window.cprModuleURL=path=>path;window.nativeDamageDialog={showDialog:async defaults=>{dialogs++;return cancel?undefined:{...defaults,useShield:false};}};
   await renderDamage({id:"in-card"},data,document.body,async(action,extra)=>{sent.push({action,...extra});});
   const bolt=document.querySelector('[data-pneuma-damage-target="recorded"]');
   bolt.click();await new Promise(resolve=>setTimeout(resolve,0));
   bolt.dispatchEvent(new MouseEvent("click",{bubbles:true,shiftKey:true}));await new Promise(resolve=>setTimeout(resolve,0));
   cancel=true;bolt.dispatchEvent(new MouseEvent("click",{bubbles:true,shiftKey:true}));await new Promise(resolve=>setTimeout(resolve,0));
   return {sent,dialogs,options:document.querySelectorAll(".pneuma-damage-options").length};
 });
 assert.equal(inCard.options,0);assert.equal(inCard.dialogs,2);assert.equal(inCard.sent.length,2);
 assert.equal(inCard.sent[0].options.useShield,true);assert.equal(inCard.sent[1].options.useShield,false);
 assert.deepEqual(inCard.sent[0].statusEffects,["prone"]);assert.equal(inCard.sent[0].targetUuid,"d");

 const picker = await page.evaluate(async () => {
   let disabled;
   const oldWrap=window.wrap;window.wrap=nodes=>Object.assign(oldWrap(nodes),{0:nodes[0]});
   window.promptCombatDialog=config=>window.Dialog.prompt(config);window.Dialog={prompt:async config=>{
     const div=document.createElement("div");div.innerHTML=config.content;
     disabled=div.querySelector('input[value="stunned"]').disabled;
     div.querySelector('input[value="dead"]').checked=true;
     return config.callback(div);
   }};
   const selected=await chooseDamageStatuses(["prone","stunned"],2);
   window.Dialog.prompt=async config=>{
     const div=document.createElement("div");div.innerHTML=config.content;
     div.querySelector('input[value=""]').checked=true;
     return config.callback(div);
   };
   const removed=await chooseDamageStatuses(selected,1);
   window.wrap=oldWrap;
   const data={...window.damageFixture,damage:{...window.damageFixture.damage,statusEffects:selected}};
   document.body.className="chat-message pneuma-combat-message";
   document.body.style.width="300px";
   document.body.innerHTML='<div class="message-content">'+exchangeContent(data)+'</div>';
   await renderDamage({id:"slots"},data,document.body,async()=>{});
   const slots=[...document.querySelectorAll(".pneuma-damage-status-slot")];
   const rect=slots[0].getBoundingClientRect();
   const right=document.querySelector(".pneuma-damage-status-effects").getBoundingClientRect();
   const recipient=document.querySelector(".pneuma-damage-recipient").getBoundingClientRect();
   const icons=slots.filter(slot=>slot.querySelector("img")).length;
   const background=getComputedStyle(slots[0]).backgroundColor;
   document.body.innerHTML='<div class="message-content">'+exchangeContent({...data,damage:{...data.damage,statusEffects:[]}})+'</div>';
   await renderDamage({id:"empty-slots"}, {...data,damage:{...data.damage,statusEffects:[]}},document.body,async()=>{});
   return {background,selected,removed,disabled,icons,square:rect.width===rect.height,inside:!!document.querySelector(".pneuma-resolution-damage-roll .pneuma-damage-status-effects"),
     empty:[...document.querySelectorAll(".pneuma-damage-status-slot")].map(slot=>slot.textContent)};
 });
 assert.deepEqual(picker.selected,["prone","stunned","dead"]);
 assert.deepEqual(picker.removed,["prone","dead"]);assert.equal(picker.disabled,true);
 assert.equal(picker.background,"rgb(240, 240, 240)");assert.equal(picker.icons,3);assert.equal(picker.square,true);assert.equal(picker.inside,true);
 assert.deepEqual(picker.empty,["+","+","+"]);
 const inherited=await page.evaluate(async()=>{
  const data={...window.damageFixture,damage:{...window.damageFixture.damage,statusEffects:undefined,result:{...window.damageFixture.damage.result,ammoType:'incendiary'}}};
  document.body.innerHTML='<div class="message-content">'+damageContent(data)+'</div>';
  await renderDamage({id:'manual-inherited'},data,document.body,async()=>{}, {canEditEffects:true});
  return {selected:document.querySelector('.pneuma-resolution-damage-roll .pneuma-damage-status-slot')?.dataset.statusId,
    expected:masterStatuses.find(s=>s.name==='On Fire (Mild)').id,
    slotCount:document.querySelectorAll('.pneuma-resolution-damage-roll .pneuma-damage-status-slot').length,
    selectedOnly:[...document.querySelectorAll('.pneuma-apply-damage')].map(n=>n.dataset.pneumaDamageTarget),
    order:[...document.querySelectorAll('[data-pneuma-section]')].map(n=>n.dataset.pneumaSection)};
 });
 assert.equal(inherited.selected,inherited.expected);assert.equal(inherited.slotCount,3);
 assert.deepEqual(inherited.selectedOnly,['selected']);assert.deepEqual(inherited.order,['damage-roll','damage-apply','effects']);

 const critical = await page.evaluate(async () => {
   const data={...window.damageFixture,attackMode:"aimed",location:"head",
     damage:{...window.damageFixture.damage,result:{...window.damageFixture.damage.result,sixes:2}}};
   document.body.innerHTML='<div class="message-content">'+exchangeContent(data)+'</div>';
   const calls=[];
   const table={name:"Critical Injuries (Head)"};
   const index=[{name:table.name}];
   window.game.packs=new Map([["tables",{getIndex:async()=>index,index}],["injuries",{getIndex:async()=>[]} ]]);
   window.game.settings.get=(module,key)=>key==="criticalInjuryRollTableCompendium"?"tables":true;
   window.criticalUtils={GetCompendiumDoc:async(pack,name)=>{calls.push([pack,name]);return table;},GetCompendiumIdByLabel:()=>"injuries"};
   window.fromUuid=async uuid=>({actor:{isOwner:true,sheet:{_drawCriticalInjuryTable:async(t,pack,iteration)=>calls.push([uuid,t.name,pack,iteration])}}});
   await renderDamage({id:"critical"},data,document.body,async(action,extra)=>calls.push([action,extra.targetUuid]));
   const icons=[...document.querySelectorAll(".pneuma-apply-critical")];
   icons[0].click();
   await new Promise(resolve=>setTimeout(resolve,0));
   window.canvas={tokens:{controlled:[{actor:{isOwner:true},document:{uuid:"Token.selected"}}]}};
   icons[1].click();
   await new Promise(resolve=>setTimeout(resolve,0));
   const count=icons.length;
   const checkPlacement=(expectedResults)=>{
     const results=document.querySelector(".pneuma-resolution-damage-apply .pneuma-damage-applications");
     const injuries=document.querySelector(".pneuma-damage-injuries");
     return !injuries
       && !document.querySelector(".pneuma-damage-controls .pneuma-critical-row")
       && results.querySelectorAll(".pneuma-damage-applied > .pneuma-critical-row").length===expectedResults
       && [...document.querySelectorAll(".pneuma-damage-recipient")].every(row=>row.children[0].matches(".pneuma-damage-recipient-label")&&row.children[1].matches(".pneuma-apply-damage")&&row.children[2].matches(".pneuma-apply-critical"));
   };
   const initialPlacement=checkPlacement(0);
   data.damage.applications=['<div class="pneuma-damage-applied" data-damage-instance="recorded-0">Rage Body 48</div>',
     '<div class="pneuma-damage-applied" data-damage-instance="selected-0">Pex Body 51</div>'];
   data.damage.selectedTargets=[{id:"selected",uuid:"Token.selected",name:"Pex"}];
   data.damage.injuries={[injuryKey(data.defender)]:{name:"Broken Leg",targetName:"Rage",total:8,html:"<p>Injury details</p>",applied:true}};
   document.body.innerHTML='<div class="message-content">'+exchangeContent(data)+'</div>';
   await renderDamage({id:"applied-critical"},data,document.body,async(action,extra)=>calls.push([action,extra.targetUuid]));
   const appliedPlacement=checkPlacement(1);
   const recordedParent=document.querySelector(".pneuma-damage-applied summary")?.closest("[data-damage-instance]")?.dataset.damageInstance;
   if(recordedParent!=="recorded-0")throw Error("Recorded injury attached to wrong damage result");
   data.damage.injuries[injuryKey("Token.selected")]={name:"Foreign Object",targetName:"Pex",target:"Token.selected",total:7,html:"<p>Selected injury</p>",applied:true};
   document.body.innerHTML='<div class="message-content">'+exchangeContent(data)+'</div>';
   await renderDamage({id:"two-critical"},data,document.body,async(action,extra)=>calls.push([action,extra.targetUuid]));
   const paired=[...document.querySelectorAll(".pneuma-damage-applied")].map(card=>[card.dataset.damageTarget,card.querySelector("summary")?.textContent]);
   if(paired[0][0]!==data.defender||!paired[0][1].includes("Broken Leg")||paired[1][0]!=="Token.selected"||!paired[1][1].includes("Foreign Object"))throw Error("Injury results are not paired by token");
   const savedResult=document.querySelector(".pneuma-damage-applied summary")?.textContent;
   document.querySelector(".pneuma-damage-applied .pneuma-critical-reroll").click();
   await new Promise(resolve=>setTimeout(resolve,0));
   window.game.settings.get=()=>false;
   document.body.innerHTML='<div class="message-content">'+exchangeContent(data)+'</div>';
   await renderDamage({id:"disabled-critical"},data,document.body,async()=>{});
   const disabledCount=document.querySelectorAll(".pneuma-apply-critical").length;
   window.game.settings.get=()=>true;
   return {count,disabledCount,calls,initialPlacement,appliedPlacement,savedResult};
 });
 assert.equal(critical.count,2);assert.equal(critical.disabledCount,0);
 assert.deepEqual(critical.calls,[["damageInjury","d"],["damageInjury","Token.selected"],["damageInjuryReroll","d"]]);
 assert.equal(critical.initialPlacement,true);assert.equal(critical.appliedPlacement,true);assert.match(critical.savedResult,/8.*Broken Leg/);


 const coverLocations=await page.evaluate(async()=>{
   const results=[];
   for(const worn of [['body','head'],['head'],['body'],[]])for(const ablation of [0,2,4]){
     const calls=[],chat={RenderDamageApplicationCard(){}},actor={getEquippedArmors:part=>worn.includes(part)?[{}]:[],_ablateArmor:async(part,n)=>calls.push([part,n])};
     window.renderTemplate=async()=>'<div><span data-action="toggleVisibility" data-visible-element="d6-data-details">0</span><div class="d6-data-details">Blocked</div></div>';
     const receipts=await captureWithChat(chat,actor,'Target','body','all-armor',async view=>{await chat.RenderDamageApplicationCard({actor:view,location:'body',hpReduction:0,rawDamageDealt:0});},{ablation,ignorePercent:0,ignoreBelow:0});
     results.push({calls,note:receipts[0].includes(ablation>0?'all worn head and body armor':'no armor ablation for this application')});
   }
   return results;
 });
 let coverIndex=0;for(const worn of [['body','head'],['head'],['body'],[]])for(const amount of [0,2,4])assert.deepEqual(coverLocations[coverIndex++],{calls:amount?worn.map(part=>[part,amount]):[],note:true});
 if(process.env.PNEUMA_CPR_ACTOR_SOURCE){
  const source=await readFile(process.env.PNEUMA_CPR_ACTOR_SOURCE,"utf8");const start=source.indexOf("  async _applyDamage(");const method=source.slice(start,source.indexOf("\n  }",start)+4);
  const result=await page.evaluate(async method=>{
   const chat={RenderDamageApplicationCard(){}};let summary;
   window.renderTemplate=async(_path,data)=>{summary=data;return '<div><span data-action="toggleVisibility" data-visible-element="d6-data-details">'+data.hpReduction+'</span><div class="d6-data-details">damage</div></div>'};
   const apply=Function("CPRChat","CPRActorUtils","return ({"+method+"})._applyDamage")(chat,{calculateArmorSP:async a=>a.system.bodyLocation.sp-a.system.bodyLocation.ablation});
   const cases=[];
   for(const [damage,ignorePercent,ablation]of [[12,0,1],[30,0,1],[15,50,2]]){
    const armor={system:{bodyLocation:{sp:11,ablation:0}}};
    const actor={name:"Target",system:{derivedStats:{hp:{value:50}}},itemTypes:{role:[]},bonuses:{universalDamageReduction:0},getEquippedArmors:where=>where==="body"?[armor]:[],
      async update(data){this.system.derivedStats.hp.value=data['system.derivedStats.hp.value']},async _ablateArmor(_location,n){armor.system.bodyLocation.ablation+=n}};
    const rows=await captureWithChat(chat,actor,"Target","body","cover",view=>apply.call(view,damage,0,"body",0,"grenade",ignorePercent*2-100,0,true,{useShield:false,damageReductionRole:false,damageReductionAE:false}),{ablation:ablation*2,ignorePercent,ignoreBelow:0});
    cases.push({hp:actor.system.derivedStats.hp.value,sp:armor.system.bodyLocation.sp,ablation:armor.system.bodyLocation.ablation,summaryAblation:summary.ablation,note:rows[0].includes("Cover Up")});
   }
   return cases;
  },method);
  assert.deepEqual(result,[{hp:50,sp:11,ablation:2,summaryAblation:2,note:true},{hp:42,sp:11,ablation:2,summaryAblation:2,note:true},{hp:46,sp:11,ablation:4,summaryAblation:4,note:true}]);
  const extract=name=>{const start=source.indexOf(name);return source.slice(start,source.indexOf('\n  }',start)+4);};
  const layered=await page.evaluate(async methods=>{
    const chat={RenderDamageApplicationCard(){}},utils={calculateArmorSP:async(a,loc,current=false)=>a.system[loc+'Location'].sp-(current?a.system[loc+'Location'].ablation:0)};
    const native=Function('CPRChat','CPRActorUtils','return ({'+methods.join(',')+'})')(chat,utils);
    const armor=(id,loc,sp,equipped='equipped')=>({id,getTotalUpgradeValues:()=>({type:'add',value:0}),system:{equipped,isBodyLocation:loc==='body',isHeadLocation:loc==='head',[loc+'Location']:{sp,ablation:0}}});
    const results=[];
    for(const cover of [false,true]){
      const armors=[armor('kevlar','body',7),armor('jacket','body',11),armor('helmet','head',11),armor('spare','body',11,'owned')];
      const calls=[];const actor={...native,itemTypes:{armor:armors,role:[]},system:{derivedStats:{hp:{value:50}},externalData:{currentArmorShield:{value:0,max:0},currentArmorBody:{value:11,max:11},currentArmorHead:{value:11,max:11}}},bonuses:{universalDamageReduction:0},
        async update(changes){for(const [key,value]of Object.entries(changes)){const parts=key.split('.');let o=this;for(const p of parts.slice(0,-1))o=o[p];o[parts.at(-1)]=value;}},
        async updateEmbeddedDocuments(_type,rows){for(const row of rows)for(const [key,value] of Object.entries(row)){
          if(key==='_id')continue;
          const parts=key.split('.');let target=armors.find(a=>a.id===row._id);
          for(const part of parts.slice(0,-1))target=target[part];
          target[parts.at(-1)]=structuredClone(value);
        }},
        async _ablateArmor(loc,n){calls.push([loc,n]);return native._ablateArmor.call(this,loc,n);}};
      await captureWithChat(chat,actor,'Smitty','body','native-layered',view=>native._applyDamage.call(view,25,5,'body',cover?0:2,'grenade',cover?-100:0,0,true,{useShield:false,damageReductionRole:false,damageReductionAE:false}),cover?{ablation:4,ignorePercent:0,ignoreBelow:0}:undefined);
      results.push({hp:actor.system.derivedStats.hp.value,ablation:armors.map(a=>(a.system.bodyLocation??a.system.headLocation).ablation),calls});
    }
    return results;
  },[extract('  async _applyDamage('),extract('  async _ablateArmor('),extract('  getEquippedArmors(')]);
  assert.deepEqual(layered,[{hp:31,ablation:[2,2,0,0],calls:[['body',2]]},{hp:42,ablation:[4,4,4,0],calls:[['body',0],['body',4],['head',4]]}]);
  console.log('Official CPR native methods: ordinary AP 19 HP loss / 2 per body layer; Cover Up 8 HP loss / 4 per equipped body and head layer; unworn armor unchanged.');

 }
 const applications = await page.evaluate(async () => {
   const native='<div class="rollcard"><div class="rollcard-top"><a data-action="reverseDamage">undo</a></div><div class="d6-number-div"><span class="clickable" data-action="toggleVisibility" data-visible-element="d6-data-details">7</span></div><div class="d6-data-details hide">12 - 5 armor = 7</div></div>';
   const originalCalls=[];const chat={RenderDamageApplicationCard:data=>{originalCalls.push(data.actor);}};
   const original=chat.RenderDamageApplicationCard;
   const actor={name:"Actor",hp:30,update:async function(){this.hp-=7;}};
   let renderCount=0;
   window.renderTemplate=async(path,data)=>{renderCount++;if(data.actor.hp!==23)throw Error("Mutation used wrong receiver");return native;};
   const rows=await captureWithChat(chat,actor,"Token name","body","first",async view=>{
     await view.update();
     chat.RenderDamageApplicationCard({actor,hpReduction:1});
     chat.RenderDamageApplicationCard({actor:view,hpReduction:7,location:"body"});
   });
   await new Promise(resolve=>requestAnimationFrame(resolve));
   const installed=chat.RenderDamageApplicationCard;
   const restored=installed!==original;
   let failed=false;
   try {await captureWithChat(chat,actor,"Actor","body","fail",async()=>{throw Error("damage failed");});} catch{failed=true;}
   const restoredAfterFailure=chat.RenderDamageApplicationCard===installed;
   const second=compactDamageApplication(native,"Another token","head","second");
   const data={...window.damageFixture,damage:{...window.damageFixture.damage,applications:[...rows,second]}};
   document.body.innerHTML='<div class="message-content">'+exchangeContent(data)+'</div>';
   // Native chatListeners uses the clicked data-visible-element to toggle only that class.
   document.body.addEventListener("click",event=>{
     const target=event.target.closest('[data-action="toggleVisibility"]');
     if(target)document.querySelectorAll("."+target.dataset.visibleElement).forEach(n=>n.classList.toggle("hide"));
   },{once:true});
   document.querySelector(".pneuma-applied-number").click();
   const detail=[...document.querySelectorAll(".pneuma-applied-details")];
   const row=document.querySelector(".pneuma-damage-applied-row");
   const children=[...row.children].map(n=>n.getBoundingClientRect());
   return {restored,restoredAfterFailure,failed,renderCount,nativeCalls:originalCalls.length,hp:actor.hp,
     count:document.querySelectorAll(".pneuma-damage-applied-row").length,
     firstName:row.querySelector(".pneuma-applied-name").textContent,
     expanded:!detail[0].classList.contains("hide"),secondHidden:detail[1].classList.contains("hide"),
     undo:detail[0].previousElementSibling.querySelector('[data-action="reverseDamage"]')!==null,
     horizontal:children[0].left<children[1].left&&children[1].left<children[2].left,
     larger:parseFloat(getComputedStyle(row.querySelector(".pneuma-applied-number")).fontSize)>parseFloat(getComputedStyle(row).fontSize)};
 });
 assert.equal(applications.restored,true);assert.equal(applications.restoredAfterFailure,true);assert.equal(applications.failed,true);
 assert.equal(applications.renderCount,1);assert.equal(applications.nativeCalls,1);assert.equal(applications.hp,23);
 assert.equal(applications.count,2);assert.equal(applications.firstName,"Token name");
 assert.equal(applications.expanded,true);assert.equal(applications.secondHidden,true);assert.equal(applications.undo,true);
 assert.equal(applications.horizontal,true);assert.equal(applications.larger,true);
 const history=await page.evaluate(()=>{
   const data={...damageFixture,damage:{...damageFixture.damage,selectedTargets:[{id:'one',uuid:'Token.a',name:'Pex <Test>'},{id:'two',uuid:'Token.b',name:'Rage'},{id:'three',uuid:'Token.a',name:'Pex <Test>'}]}};
   const persisted=JSON.parse(JSON.stringify(data));
   document.body.innerHTML='<div class="pneuma-combat-message">'+damageContent(persisted)+'</div>';
   return {names:[...document.querySelectorAll('.pneuma-damage-target-history li')].map(row=>row.textContent),html:document.querySelector('.pneuma-damage-target-history').innerHTML};
 });
 assert.deepEqual(history.names,['Pex <Test>','Rage','Pex <Test>']);assert.ok(history.html.includes('&lt;Test&gt;'));
 await page.screenshot({path:process.env.TEMP+'/pct-damage-history.png'});
 const concurrent=await page.evaluate(async()=>{
   const native='<span data-action="toggleVisibility" data-visible-element="d6-data-details">1</span><div class="d6-data-details">detail</div>';
   window.renderTemplate=async()=>native;
   let nativeCalls=0,otherCalls=0;const chat={RenderDamageApplicationCard(){nativeCalls++;}};
   const actor={uuid:'Actor.concurrent'};let firstView,release,secondEntered=false;
   const first=captureWithChat(chat,actor,"First","body","one",async view=>{
     firstView=view;await new Promise(resolve=>release=resolve);chat.RenderDamageApplicationCard({actor:view,hpReduction:1});
   });
   await new Promise(resolve=>requestAnimationFrame(resolve));
   const installed=chat.RenderDamageApplicationCard;
   // A later cooperating wrapper stays installed after success and failure.
   chat.RenderDamageApplicationCard=function(data){otherCalls++;return installed.call(this,data);};
   const other=chat.RenderDamageApplicationCard;
   const pendingSecond=captureWithChat(chat,actor,"Second","body","two",async view=>{secondEntered=true;return chat.RenderDamageApplicationCard({actor:view,hpReduction:2});});
   await new Promise(resolve=>requestAnimationFrame(resolve));if(secondEntered)throw Error("Second capture bypassed the actor queue");
   release();const [rows,second]=await Promise.all([first,pendingSecond]);
   chat.RenderDamageApplicationCard({actor:firstView,hpReduction:3});
   return {first:rows[0].includes('First'),second:second[0].includes('Second'),nativeCalls,otherCalls,preserved:chat.RenderDamageApplicationCard===other};
 });
 assert.deepEqual(concurrent,{first:true,second:true,nativeCalls:1,otherCalls:3,preserved:true});
 await page.addScriptTag({type:'module',content:(await readFile('dist/scripts/native-effect-integration.js','utf8')).replace(/^import .*$/gm,'')+'\nwindow.installNativeEffectIntegration=installNativeEffectIntegration;'});
 const nativeQueue=await page.evaluate(async()=>{
   let nativeCards=0;
   const chat={RenderRollCard:async()=>{},damageApplication(){},RenderDamageApplicationCard(){nativeCards++;}};
   const dialog={GetEventDatum(){},showDialog:async()=>{}};
   const actor={uuid:'Actor.native-queue',system:{derivedStats:{hp:{value:30}}},async update(changes){await new Promise(r=>setTimeout(r,1));this.system.derivedStats.hp.value=changes['system.derivedStats.hp.value'];},async _applyDamage(damage){
     await this.update({'system.derivedStats.hp.value':this.system.derivedStats.hp.value-damage});
     await chat.RenderDamageApplicationCard({actor:this,hpReduction:damage,rawDamageDealt:damage});
   }};
   installNativeEffectIntegration(chat,dialog,actor);
   const [receipt]=await Promise.all([
     captureWithChat(chat,actor,'Managed','body','native-queue',view=>actor._applyDamage.call(view,8)),
     actor._applyDamage(3)
   ]);
   return {hp:actor.system.derivedStats.hp.value,captured:receipt[0].includes('Managed'),nativeCards};
 });
 assert.deepEqual(nativeQueue,{hp:19,captured:true,nativeCards:1},'Managed capture and native damage share a queue without recursively acquiring it');



 const scrollSource=await readFile(new URL("../dist/scripts/resolution-scroll.js",import.meta.url),"utf8");
 await page.addScriptTag({type:"module",content:scrollSource.replace(/^import .*;\s*/gm,"")+"\nObject.assign(window,{registerResolutionScroll});"});
 const scrolling=await page.evaluate(async()=>{
   document.body.className="";document.body.style.width="";
   document.body.innerHTML='<div id="chat-log" class="chat-scroll" style="height:220px;overflow:auto"><div class="chat-log"><div style="height:350px"></div><div class="chat-message pneuma-combat-message" data-message-id="scroll" style="height:100px"></div><div style="height:200px"></div></div></div>';
   const log=document.querySelector("#chat-log");
   const frames=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   foundry.utils.getProperty=(object,path)=>path==="flags.pneuma-combattools.exchange"?object.exchange:undefined;
   registerResolutionScroll();
   const message={id:"scroll",visible:true,isContentVisible:true,exchange:{},flags:{"pneuma-combattools":{exchange:{}}}};
   for(const hook of hooks.renderChatMessageHTML??[])hook(message,log.querySelector(".chat-message"));
   await frames();const history=log.scrollTop;
   for(const hook of hooks.updateChatMessage??[])hook(message);
   await frames();
   let card=log.querySelector(".chat-message");
   const fits=card.getBoundingClientRect().top>=log.getBoundingClientRect().top
     &&card.getBoundingClientRect().bottom<=log.getBoundingClientRect().bottom;
   card.style.height="420px";await frames();
   const grew=Math.abs(card.getBoundingClientRect().bottom-log.getBoundingClientRect().bottom)<2;
   const replacement=card.cloneNode();replacement.style.height="140px";card.replaceWith(replacement);card=replacement;
   for(const hook of hooks.renderChatMessageHTML??[])hook(message,log.querySelector(".chat-message"));
   await frames();
   const rerender=card.getBoundingClientRect().top>=log.getBoundingClientRect().top
     &&card.getBoundingClientRect().bottom<=log.getBoundingClientRect().bottom;
   return {history,fits,grew,rerender};
 });
 assert.equal(scrolling.history,0);assert.equal(scrolling.fits,true);assert.equal(scrolling.grew,true);assert.equal(scrolling.rerender,true);


 const damageDialogs=await page.evaluate(async()=>{
   const events=[],sent=[];let rolled=0,cancel=false;
   const roll={handleRollDialog:async event=>{events.push(event);return !cancel;},_roll:{dice:[]}};
   const item={id:"weapon",createRoll:()=>roll,confirmRoll:async value=>value};
   window.fromUuid=async()=>({actor:{id:"actor",items:{get:()=>item}}});
   window.nativeAPI=async()=>({Dice:{handle3dDice:async()=>{}}});
   window.showSavedDice=async()=>{};window.messageDiceAudience=message=>({whisper:message.whisper??[],blind:!!message.blind});
   window.rollHidden=async()=>{rolled++;};window.diceJSON=()=>[];
   window.nativeCard=async()=>'<a data-action="applyDamage" data-total-damage="10" data-damage-location="body"></a>';
   const data={...window.damageFixture,attackMode:"attack",location:"body"};
   await rollDamage("normal",data,async action=>sent.push(action));
   await rollDamage("shift",data,async action=>sent.push(action),true);
   cancel=true;await rollDamage("cancel",data,async action=>sent.push(action),true);
   return {events,sent,rolled};
 });
 assert.equal(damageDialogs.events[0].ctrlKey,true);
 assert.notEqual(damageDialogs.events[0].type,"click");
 assert.equal(damageDialogs.events[1].ctrlKey,false);assert.equal(damageDialogs.rolled,2);
 assert.equal(damageDialogs.sent.filter(action=>action==="damageCommit").length,2);
 assert.equal(damageDialogs.sent.filter(action=>action==="damageRelease").length,3);



 const improvisedUI=await page.evaluate(async()=>{
   const outcomes=[];
   for (const isGM of [false,true]) {
     game.user.isGM=isGM;
     const roll={async handleRollDialog(event){
       if(event.ctrlKey || event.type==="click")throw Error("Improvised must show attack dialog");
       document.body.innerHTML='<ol><li class="total-mods">Total Mods</li></ol><button class="cpr-dialog-button" data-action="confirm" name="confirm">Confirm</button>';
       const render=()=>{for(const hook of hooks.renderCPRRollDialog)hook({rollData:this},document.body);};
       render();render();
       const select=document.querySelector(".pneuma-improvised-damage-choice select");
       if(document.querySelectorAll(".pneuma-improvised-damage-choice").length!==1)throw Error("duplicate");
       if(!document.querySelector('[name="confirm"]').disabled)throw Error("Missing choice allowed");
       if(select.options.length!==7)throw Error("Incorrect dice choices");
       select.value="4";select.dispatchEvent(new Event("change"));
       render();
       if(document.querySelector(".pneuma-improvised-damage-choice select").value!=="4")throw Error("Choice lost on render");
       if(document.querySelector('[name="confirm"]').disabled)throw Error("Valid choice blocked");
       if(!!document.querySelector(".pneuma-unaware-choice")!==isGM)throw Error("Awareness visibility");
       return true;
     }};
     outcomes.push(await attackDialog(roll,{},{},{type:"click",ctrlKey:true},true));
   }
   let rejected=false;
   try {await attackDialog({handleRollDialog:async()=>true},{},{},{},true);}catch(e){rejected=/Choose improvised/.test(e.message);}
   const cancelled=await attackDialog({handleRollDialog:async()=>false},{},{},{},true);
   const data={...window.damageFixture,damage:undefined,improvised:true,improvisedDice:4};
   window.fromUuid=async()=>({actor:{isOwner:true}});
   document.body.innerHTML=exchangeContent(data);
   await renderDamage({id:"improv"},data,document.body,async()=>{});
   return {outcomes,rejected,cancelled:cancelled.confirmed,
     dropdown:!!document.querySelector(".pneuma-improvised-damage"),
     unlocked:!document.querySelector('[data-action="pneumaRollDamage"]').hasAttribute("aria-disabled")};
 });
 assert.deepEqual(improvisedUI.outcomes,[{confirmed:true,unaware:false,improvisedDice:4},{confirmed:true,unaware:false,improvisedDice:4}]);
 assert.equal(improvisedUI.rejected,true);assert.equal(improvisedUI.cancelled,false);
 assert.equal(improvisedUI.dropdown,false);assert.equal(improvisedUI.unlocked,true);
 const carriedDamage=await page.evaluate(async()=>{
   let dice;
   window.thrownRollItem=(_source,_actor,selected)=>{
     dice=selected;
     return {id:"thrown",createRoll:()=>({handleRollDialog:async()=>true,_roll:{dice:[]}}),confirmRoll:async roll=>roll};
   };
   window.fromUuid=async()=>({actor:{id:"actor"}});
   const sent=[];
   await rollDamage("improvised-carried",{...damageFixture,damage:undefined,improvised:true,improvisedDice:4,thrownSource:{},attackMode:"attack"},async action=>sent.push(action));
   return {dice,sent};
 });
 assert.equal(carriedDamage.dice,4);assert.equal(carriedDamage.sent.includes("damageCommit"),true);
 const pickerGroups=await page.evaluate(async()=>{
   CONFIG.statusEffects=masterStatuses;
   game.i18n.localize=value=>value;
   Dialog.prompt=async config=>{document.body.innerHTML=config.content;return null;};
   await chooseDamageStatuses([]);
   const labels=[...document.querySelectorAll('summary')].map(e=>e.firstChild.textContent.trim());
   const noExcluded=![...document.querySelectorAll('.pneuma-damage-status-choice')].some(e=>/addict|wounded/i.test(e.textContent));
   const firstOpen=document.querySelector('details').open;
   const head=masterStatuses.find(s=>s.group==='head');await chooseDamageStatuses([head.id],0);
   return {labels,noExcluded,firstOpen,editing:document.querySelector('details[open] summary').firstChild.textContent.trim()};
 });
 assert.deepEqual(pickerGroups.labels,['Attack Effects','Body Crits','Head Crits','Drugs','Pharma','Misc']);
 assert.ok(pickerGroups.noExcluded&&pickerGroups.firstOpen);assert.equal(pickerGroups.editing,'Head Crits');
 await page.screenshot({path:process.env.TEMP+'/pct-effects-categories.png'});
 console.log('Combat flow browser checks passed: awareness checkbox/reset, native damage metadata, scoped application control, retained expandable result.');
} finally {await browser.close();}
