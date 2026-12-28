import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PNEUMA_PLAYWRIGHT_MODULE);
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
 const page=await browser.newPage();page.setDefaultTimeout(5000);page.on('pageerror',error=>console.error(error.stack));await page.setContent('<style>#token-hud{position:absolute;left:120px;top:100px;width:120px;height:120px}#token-hud .col{position:absolute;width:40px;height:100%;display:flex;flex-direction:column}#token-hud .col.right{right:-50px}#token-hud .control-icon{width:40px;height:40px}</style><div id="token-hud" class="placeable-hud"><div class="col right"></div><button data-native>Native</button></div>');
 await page.addScriptTag({content:await readFile(process.env.PNEUMA_HANDLEBARS_SOURCE,'utf8')});
 await page.evaluate(template=>{
  Handlebars.registerHelper('eq',(a,b)=>a===b);Handlebars.registerHelper('localize',s=>s);window.renderTemplate=async()=>Handlebars.compile(template)(window.renderData);
  window.hooks={};window.Hooks={on:(n,f)=>(hooks[n]??=[]).push(f),once:(n,f)=>(hooks[n]??=[]).push(f),callAll:(n,...args)=>(hooks[n]??[]).forEach(fn=>fn(...args))};
  window.quickhackBudget=()=>undefined;window.sceneHazardCounter=()=>undefined;window.PlayerTutorial=class{};window.cprModuleURL=()=>"data:text/javascript,export class CPRInitiative{}";window.foundry={applications:{handlebars:{renderTemplate:window.renderTemplate}},utils:{getProperty:(o,p)=>p.split('.').reduce((v,k)=>v?.[k],o)},data:{fields:{ColorField:class{}}}};
  window.settings={};window.game={system:{id:'cyberpunk-red-core'},user:{isGM:false},settings:{registerMenu(){},register:(_m,k,c)=>settings[k]=c.default,get:(_m,k)=>settings[k],set:async(_m,k,v)=>{settings[k]=v;}},i18n:{localize:s=>s,format:s=>s}};
  class NativeToken{_canHUD(){return true;}_onClickRight(){canvas.tokens.controlled=[this];}_onUnclickRight(){}_onClickRight2(){}}
  class NativeHUD{async _prepareContext(){return this.getData()}async _onRender(){}close(){this.clear()}get template(){return 'native';}getData(){return{id:'token-hud',classes:'placeable-hud'};}activateListeners(){}render(){window.renders=(window.renders??0)+1;}clear(){this.object=null;this.element?.replaceChildren();window.hudCleared=true;}}
  window.CONFIG={Canvas:{rulerClass:{canMeasure:false}},Token:{objectClass:NativeToken,hudClass:NativeHUD}};window.BasePlaceableHUD=class{};window.Ruler={STATES:{MEASURING:1}};
  const layer={controlled:[]};window.canvas={tokens:layer,activeLayer:layer,stage:{},controls:{ruler:{state:0}}};window.ui={notifications:{error:text=>window.failure=text}};
 },await readFile('src/templates/combat-hud.hbs','utf8'));
 await page.addScriptTag({content:(await readFile('dist/scripts/medical-menu.js','utf8')).replaceAll('export ','')});
 const main=(await readFile('dist/scripts/main.js','utf8')).replace(/^import .*;\s*/gm,'');
 const names=[...new Set([...main.matchAll(/^\s+(register\w+)\(\);/gm)].map(m=>m[1]))].filter(n=>n!=='registerSelfCTH');
 const stubs=names.map(name=>`const ${name}=()=>{};`).join('\n')+'\nconst DEFAULT_ICON_COLOR="#ffc36a",installIconColorNormalization=()=>{},tokenEncounter=()=>game.combat,displayedEncounter=()=>game.combat;const openTurnMarkerSettings=token=>{window.animationOpened=true;window.indicatorToken=token;},registerQuickhack=()=>{},bindWeaponAmmo=()=>{},refreshAttackAmmoLabels=()=>{},decorateItemList=()=>{},connectionFor=()=>undefined,quickhackEnabled=()=>true,quickhackTargetVisible=()=>true,forceOutEntries=()=>[{messageId:"intrusion",label:"Eject Netrunner"}],attackEntries=()=>[],thrownEntries=()=>[],grenadeEntries=()=>window.grenades??[],grappleMenu=()=>window.grappleActions??[],useGrapple=async(s,t,a)=>{window.grappleUsed=a;},trackingCombat=()=>undefined,medicalEntries=()=>window.medicalRows??[],performMedical=async(s,t,a,i)=>{window.medicalUsed={source:s.document.uuid,target:t.document.uuid,action:a,item:i};},selfActions=()=>[],performSelfAction=async()=>{},canWake=()=>!!window.wakeAvailable,hasQuickhackSight=()=>true,actorQuickhacks=()=>[];';
 const eligibility=(await readFile('dist/scripts/attack-menu.js','utf8')).match(/export function canShowQuickhack[\s\S]*?\n}/)[0];
 const emp=(await readFile('dist/scripts/effect-duration.js','utf8'))+'\n'+(await readFile('dist/scripts/emp-rules.js','utf8')).replace(/^import .*;\s*/gm,''),self=(await readFile('dist/scripts/self-cth.js','utf8')).replace(/^import .*;\s*/gm,'');
 await page.addScriptTag({type:'module',content:(await readFile('dist/scripts/hud-v13.js','utf8'))+'\n'+(await readFile('dist/scripts/native-lookup.js','utf8'))+'\n'+eligibility+'\n'+emp+'\n'+(await readFile('dist/scripts/quickhack/self-ice.js','utf8')).replace(/^import .*;\s*/gm,'')+'\n'+self+'\n'+stubs+'\n'+main+'\nhooks.init.forEach(fn=>fn());window.loaded=true;'});await page.waitForFunction(()=>window.loaded);
 await page.evaluate(()=>{
  window.own=Object.assign(new CONFIG.Token.objectClass(),{isOwner:true,isVisible:true,controlled:true,actor:{uuid:'Actor.own',isOwner:true,items:[{type:'cyberware',name:'Kerenzikov',system:{isInstalledInActor:true}}]},document:{uuid:'Token.own'}});
  window.enemy=Object.assign(new CONFIG.Token.objectClass(),{isOwner:false,isVisible:true,actor:{uuid:'Actor.enemy',isOwner:false,items:[]},document:{uuid:'Token.enemy'}});
  window.event={shiftKey:false,getLocalPosition:()=>({x:0,y:0}),stopPropagation(){}};
  window.rolls=[];game.combat={uuid:'Combat.c',started:true,combatants:[{id:'c',initiative:15,token:own.document}],rollInitiative:async(...args)=>rolls.push(args)};
  game.combats=new Map();canvas.tokens.controlled=[own];window.hud=new CONFIG.Token.hudClass();canvas.tokens.hud=hud;
  window.show=async(token,shift=false)=>{event.shiftKey=shift;token._onClickRight(event);hud.object=token;hud.element=document.querySelector('#token-hud');hud.element.innerHTML='<div class="col right"></div><button data-native>Native</button>';window.renderData=await hud._prepareContext({});if(renderData.standalone)hud.element.innerHTML=Handlebars.compile(window.sourceTemplate)(renderData);await hud._onRender(renderData,{});};
 });
 await page.evaluate(template=>window.sourceTemplate=template,await readFile('src/templates/combat-hud.hbs','utf8'));
 await page.evaluate(()=>show(own));assert.equal(await page.locator('[data-self-cth]').count(),1);assert.equal(await page.locator('[data-combat-action]').count(),0);assert.equal(await page.locator('[data-self-initiative]').count(),0);assert.equal(await page.locator('[data-native]').count(),1);
 await page.addStyleTag({content:await readFile('dist/styles/pneuma-combattools.css','utf8')});
 await page.addStyleTag({content:`
  #token-hud { --control-bg-color:#24313a; --control-icon-color:#eee; --control-border-color:#697986; --control-hover-bg-color:#395366; }
  button.ui-control { background:var(--control-bg-color); color:var(--control-icon-color); border:1px solid var(--control-border-color); }
  button.ui-control:enabled:hover { background:var(--control-hover-bg-color); }
  button.ui-control:focus-visible { outline:2px solid orange; }
  button.ui-control:disabled { opacity:.55; }
 `});
 await page.locator('[data-self-settings-toggle]').dispatchEvent('click');
 assert.equal(await page.locator('[data-self-settings-toggle]').getAttribute('aria-expanded'),'true');
 assert.equal(await page.locator('[data-self-settings-menu] button').first().innerText(),'Turn Indicator');
 await page.screenshot({path:process.env.TEMP+'/pct-self-cth-settings.png'});
 await page.locator('[data-turn-animation]').click();assert.equal(await page.evaluate(()=>animationOpened),true);
 assert.equal(await page.locator('[data-self-settings-menu]').isVisible(),false);
 await page.evaluate(()=>document.querySelector('#token-hud').style.setProperty('--pneuma-cth-icon-color','#12ab34'));
 assert.equal(await page.locator('[data-self-alert-hud]').count(),0);
 assert.equal(await page.locator('[data-self-cth] > section:not([hidden]), [data-self-cth] > strong, [data-self-cth] .notes').count(),0);
 assert.equal(await page.locator('[data-roll-initiative]').count(),0);
 assert.equal(await page.locator('[data-self-thrown-toggle]').count(),1);
 await page.locator('[data-self-thrown-toggle]').press('Enter');assert.equal(await page.locator('[data-self-thrown-menu]').evaluate(e=>e.hidden),false);assert.equal(await page.locator('[data-self-thrown-menu]').isVisible(),true);assert.equal(await page.locator('[data-self-thrown-menu]').evaluate(e=>e.classList.contains('status-effects')),false);
 await page.locator('[data-self-thrown-toggle]').dispatchEvent('click');assert.equal(await page.locator('[data-self-thrown-menu]').evaluate(e=>e.hidden),true);
 await page.evaluate(()=>{settings.pneumaHomebrew=true;return show(own,true);});assert.equal(await page.locator('[data-self-cth] [data-self-initiative] .fa-dice-d10').count(),1);assert.equal(await page.locator('[data-self-initiative] > i').evaluate(n=>getComputedStyle(n).color),'rgb(238, 238, 238)');assert.equal(await page.locator('[data-combat-action]').count(),0);
 await page.locator('[data-self-initiative]').dispatchEvent('click');assert.deepEqual(await page.evaluate(()=>rolls),[[['c'],{updateTurn:true}]]);
 await page.evaluate(()=>{settings.pneumaHomebrew=false;});await page.locator('[data-self-initiative]').dispatchEvent('click');assert.equal(await page.evaluate(()=>rolls.length),1);
 await page.evaluate(()=>{canvas.tokens.controlled=[own];return show(enemy);});assert.equal(await page.locator('[data-combat-action]').count(),3);assert.equal(await page.locator('[data-self-initiative]').count(),0);
 await page.evaluate(()=>{document.querySelector("#token-hud").innerHTML='<div class="col right"></div>';window.grappleActions=[{action:"escape",label:"Escape — Attacker"}];return show(own);});
 assert.equal(await page.locator('[data-self-close-toggle]').count(),0);
 await page.locator('[data-self-actions-toggle]').dispatchEvent('click');
 assert.equal(await page.locator('[data-self-actions-menu]').isVisible(),true);
 assert.equal(await page.locator('[data-self-actions-menu] [data-self-grapple="escape"]').count(),1);
 assert.equal(await page.locator('[data-self-actions-menu] .combat-empty').count(),0);
 assert.equal(await page.locator('[data-self-grapple]').innerText(),'Escape — Attacker');
 await page.locator('[data-self-grapple]').click();assert.equal(await page.evaluate(()=>grappleUsed),'escape');
 await page.evaluate(()=>{window.grappleActions=[{action:"choke",label:"Choke — Defender",disabled:true}];return show(own);});
 assert.equal(await page.locator('[data-self-grapple]').isDisabled(),true);
 // Reproduce a narrow native icon column: a self menu must not stretch it or its controls.
 await page.addStyleTag({content:'#token-hud{position:absolute;left:120px;top:100px;width:120px;height:120px;background:#303b43}#token-hud .col{position:absolute;width:40px;height:100%;display:flex;flex-direction:column}#token-hud .col.right{right:-50px}#token-hud .control-icon{box-sizing:border-box;flex:0 0 40px;width:40px;height:40px;margin:4px 0;background:#222;color:white}body{background:#17222c}'});
 await page.evaluate(()=>{window.grappleActions=[{action:'choke',label:'Choke — Crick',title:'Already choked this round',disabled:true},{action:'throw',label:'Throw — Crick'},{action:'release',label:'Release — Crick'}];return show(own);});
 const toggle=page.locator('[data-self-close-toggle]'),thrown=page.locator('[data-self-thrown-toggle]');
 const before=await thrown.boundingBox();
 await toggle.click();
 assert.deepEqual(await thrown.boundingBox(),before,'Opening grapple actions never moves the icon column');
 const menu=page.locator('[data-self-close-menu]'),button=page.locator('[data-self-grapple="throw"]');
 assert.equal(await menu.evaluate(n=>getComputedStyle(n).position),'absolute');
 assert.equal((await menu.boundingBox()).width,240);
 assert.equal(await button.evaluate(n=>getComputedStyle(n).color),'rgb(238, 238, 238)');
 assert.equal(await button.evaluate(n=>n.classList.contains('ui-control')),true);
 assert.equal(await menu.locator(".combat-heading").innerText(),"Close Combat");
 const background=await button.evaluate(n=>getComputedStyle(n).backgroundColor);
 const rect=await button.boundingBox();assert.equal(rect.height,28);await button.hover();assert.deepEqual(await button.boundingBox(),rect);
 assert.notEqual(await button.evaluate(n=>getComputedStyle(n).backgroundColor),background,'Hover visibly highlights the action');
 assert.equal(await button.locator('i').count(),1);
 assert.equal(await button.locator('span').evaluate(n=>n.scrollWidth<=n.clientWidth),true,'Action and target fit one line');
 assert.equal(await page.locator('[data-self-grapple="choke"]').isDisabled(),true);
 await page.screenshot({path:process.env.TEMP+'/pct-self-cth-fixed.png'});
 await button.click();assert.equal(await page.evaluate(()=>grappleUsed),'throw');
 await page.evaluate(()=>{window.grenades=[{id:'grenade',name:'Frag Grenade',img:'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="gray"/></svg>'}];return show(own);});
 await page.locator('[data-self-thrown-toggle]').click();
 assert.equal(await page.locator('[data-self-thrown-menu] .combat-heading').innerText(),'Thrown Weapons & Grenades');
 const grenade=page.locator('[data-self-throw="grenade"]');
 assert.equal(await grenade.locator('img').count(),1);
 assert.equal(await page.locator('[data-self-throw="__improvised"] img').count(),1);
 const normal=await grenade.evaluate(n=>getComputedStyle(n).backgroundColor),bounds=await grenade.boundingBox();
 await grenade.hover();assert.notEqual(await grenade.evaluate(n=>getComputedStyle(n).backgroundColor),normal);assert.deepEqual(await grenade.boundingBox(),bounds);
 await page.screenshot({path:process.env.TEMP+'/pct-self-cth-grenades.png'});
 await page.evaluate(()=>{game.user.isGM=true;canvas.tokens.controlled=[own];return show(enemy);});
 assert.equal(await page.locator('[data-token-indicator]').count(),0);
 assert.equal(await page.locator('[data-combat-action="quickhacks"]').count(),0);
 assert.equal(await page.locator('[data-eject-message]').count(),0);
 assert.equal(await page.locator('[data-self-cth]').count(),0);
 await page.evaluate(()=>{own.actor.items.push({type:'role',name:'Netrunner'});canvas.tokens.controlled=[own];return show(enemy);});
 assert.equal(await page.locator('[data-combat-action="quickhacks"]').count(),1);
 await page.evaluate(()=>{canvas.tokens.controlled=[own];document.querySelector('#token-hud').innerHTML='<div class="col right"></div>';return show(own);});await page.locator('[data-self-settings-toggle]').click();await page.locator('[data-turn-animation]').click();assert.equal(await page.evaluate(()=>indicatorToken===own.document),true);
 for (const name of ['settings','close','thrown','actions','settings']) {
  await page.locator('[data-self-'+name+'-toggle]').dispatchEvent('click');
  assert.equal(await page.locator('.pneuma-self-menu:not([hidden])').count(),1);
  assert.equal(await page.locator('[data-self-'+name+'-toggle]').getAttribute('aria-expanded'),'true');
  const openMenu=page.locator('[data-self-'+name+'-menu]');
  assert.equal(await openMenu.evaluate(n=>getComputedStyle(n).backgroundColor),'rgba(12, 14, 18, 0.78)');
  assert.equal(await openMenu.locator('.combat-heading').getAttribute('style'),null);
  assert.equal(await openMenu.locator('button.ui-control').evaluateAll(rows=>rows.every(row=>getComputedStyle(row).borderTopWidth==='0px')),true);
  await openMenu.evaluate(n=>n.style.setProperty('--pneuma-hud-menu-background','#502040'));
  assert.equal(await openMenu.evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(80, 32, 64)');
  await openMenu.evaluate(n=>n.style.removeProperty('--pneuma-hud-menu-background'));
 }
 await page.locator('[data-self-settings-toggle]').press('Space');
 assert.equal(await page.locator('.pneuma-self-menu:not([hidden])').count(),0);
 await page.evaluate(()=>{document.querySelector('#token-hud').innerHTML=Handlebars.compile(sourceTemplate)({standalone:false,offensiveQuickhacks:true,selfIce:{walls:3,cleared:1,dv:10},canBreach:true,gmBreach:true,quickhacks:[{id:'overheat',name:'Overheat',dv:8}]});});
 assert.match(await page.locator('.combat-quickhacks').innerText(),/1\/3 Passwalls cleared/);
 assert.equal(await page.locator('[data-quickhack-id="overheat"]').isDisabled(),true);
 assert.equal(await page.locator('[data-quickhack-id="breach"]').count(),1);
 assert.equal(await page.locator('[data-breach-override]').count(),1);
 assert.equal(await page.locator('[data-quickhack-id="breach"]').isDisabled(),false);
 await page.evaluate(()=>{document.querySelector('#token-hud').innerHTML=Handlebars.compile(sourceTemplate)({offensiveQuickhacks:true,netAction:{reason:'No NET Actions remain this turn.'},selfIce:{walls:1,cleared:0,dv:6},canBreach:true,gmBreach:true});});
 assert.match(await page.locator('.combat-quickhacks').innerText(),/No NET Actions remain/);
 assert.equal(await page.locator('[data-quickhack-id="breach"]').isDisabled(),true);
 assert.equal(await page.locator('[data-breach-override]').isDisabled(),false);
 for(const type of ['container','blackIce','demon'])for(const gm of [false,true])for(const shift of [false,true]) {
  await page.evaluate(async({gm,shift,type})=>{game.user.isGM=gm;own.actor.type=type;canvas.tokens.controlled=[own];document.querySelector('#token-hud').innerHTML='<div class="col right"></div><button data-native>Native</button>';await show(own,shift);},{gm,shift,type});
  assert.equal(await page.evaluate(()=>hud.template),'native');
  assert.equal(await page.locator('[data-self-cth], [data-combat-action]').count(),0);
  assert.equal(await page.locator('[data-native]').count(),1);
 }
 await page.evaluate(()=>{own.actor.type='character';window.medicalRows=[{action:'stabilize',label:'Stabilize — DV10'},{action:'speedheal',label:'SpeedHeal',disabled:true},{action:'quickFix',item:'injury',label:'Broken Arm — Paramedic DV13'}];canvas.tokens.controlled=[own];document.querySelector('#token-hud').innerHTML='<div class="col right"></div>';return show(own);});
 await page.locator('[data-medical-toggle]').click();assert.equal(await page.locator('[data-medical-menu]').isVisible(),true);assert.equal(await page.locator('[data-medical-action="speedheal"]').isDisabled(),true);
 await page.screenshot({path:process.env.TEMP+'/pct-medical-menu.png'});
 await page.locator('[data-medical-action="quickFix"]').click();assert.deepEqual(await page.evaluate(()=>medicalUsed),{source:'Token.own',target:'Token.own',action:'quickFix',item:'injury'});
 await page.evaluate(()=>{canvas.tokens.controlled=[own];return show(enemy);});await page.locator('[data-medical-toggle]').click();await page.locator('[data-medical-action="stabilize"]').click();assert.deepEqual(await page.evaluate(()=>medicalUsed),{source:'Token.own',target:'Token.enemy',action:'stabilize',item:undefined});
 await page.evaluate(()=>{window.medicalRows=[];window.wakeAvailable=true;canvas.tokens.controlled=[own];return show(enemy);});
 assert.equal(await page.locator('[data-medical-menu] [data-wake-action]').count(),1);assert.equal(await page.locator('.pneuma-combat-column > [data-wake-action]').count(),0);
 await page.locator('[data-medical-toggle]').click();assert.equal(await page.locator('[data-wake-action]').isVisible(),true);
 await page.evaluate(()=>{window.wakeAvailable=false;document.querySelector('#token-hud').innerHTML='<div class="col right"></div>';return show(own);});assert.equal(await page.locator('[data-medical-toggle]').count(),0);assert.equal(await page.locator('[data-medical-action="stabilize"]').count(),0);
 await page.evaluate(()=>{
  canvas.tokens.controlled=[own];window.hudCleared=false;
  window.attackFromHUD=async(source,target,item,mode,event,count)=>{window.selectedAttack={source:source.document.uuid,target:target.document.uuid,item,mode,count,cleared:hudCleared};};
  document.querySelector('#token-hud').innerHTML='<div class="col right"></div>';
  return show(enemy);
 });
 // Render the production controls with ROF eligibility supplied by attackEntries' unit tests.
 await page.evaluate(async()=>{
  const panel=Handlebars.compile(sourceTemplate)({weapons:[{id:'rof2',name:'ROF 2',category:'attack',doubleAttack:true,autofire:true},{id:'rof1',name:'ROF 1',category:'attack'}]});
  document.querySelector('#token-hud').innerHTML=panel;
  renderData={...await hud._prepareContext({}),standalone:true};return hud._onRender(renderData,{});
 });
 assert.equal(await page.locator('[data-item-id="rof1"][data-attack-count]').count(),0);
 const doubleButton=page.locator('[data-attack-count="2"]');
 assert.equal(await doubleButton.innerText(),'x2');
 assert.equal(await doubleButton.evaluate(el=>el.previousElementSibling.dataset.attackMode),'aimed');
 await page.evaluate(()=>{document.querySelector('.pneuma-target-menu').classList.add('active');document.querySelector('.combat-weapons').hidden=false;});
 const boxes=await doubleButton.evaluate(el=>[el.previousElementSibling,el,el.nextElementSibling,el.nextElementSibling.nextElementSibling].map(button=>{const r=button.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width};}));
 assert.ok(boxes.every(box=>box.width===24&&box.y===boxes[0].y),'mode buttons share one row at native size');
 assert.ok(boxes.every((box,i)=>i===0||box.x>=boxes[i-1].x+24),'x2 sits between aimed and Autofire without overlap');
 await page.screenshot({path:process.env.TEMP+'/pct-x2-hud.png'});
 await doubleButton.dispatchEvent('click');
 assert.deepEqual(await page.evaluate(()=>selectedAttack),{source:'Token.own',target:'Token.enemy',item:'rof2',mode:'attack',count:2,cleared:true});
 assert.equal(await page.locator('#token-hud button').count(),0,'native clear dismisses HUD before attack starts');
 await page.evaluate(async()=>{
  own.actor.type='character';own.actor.isOwner=true;game.user.isGM=true;canvas.tokens.controlled=[own];
  const orphan=Object.assign(new CONFIG.Token.objectClass(),{actor:null,isOwner:true,isVisible:true,controlled:true,document:{uuid:'Token.orphan',actorId:'missing'}});
  for(const gm of [false,true]){
   game.user.isGM=gm;await show(own);orphan._onClickRight(event);orphan._onUnclickRight(event);
   if(hud.object!==own||!hud.element.querySelector('[data-self-cth]'))throw Error('Orphan click displaced the healthy token HUD');
   await show(own);if(!hud.element.querySelectorAll('[data-self-cth]').length)throw Error('Healthy token did not recover after orphan click');
   await hud.bind(orphan);if(hud.object!==own)throw Error('Direct orphan binding was accepted');
   hud.object=orphan;const data=await hud._prepareContext({});if(data.selfCTH||data.standalone)throw Error('Orphan received combat controls');await hud.bind(orphan);if(hud.object!==null)throw Error('Bound orphan retained its HUD');
  }
  await show(own);own.document.actorId='medic';for(const fn of hooks.deleteActor??[])fn({id:'medic'});
  if(hud.object!==null)throw Error('Deleting the open actor did not clear HUD');
  await show(own);if(!hud.element.querySelectorAll('[data-self-cth]').length)throw Error('HUD failed after actor-deletion cleanup');
 });
 console.log('Orphan HUD checks passed: player/GM clicks, direct binding, data guard, actor deletion and healthy-token recovery.');
 console.log('Attack selection clears the native HUD and routes x2 with captured attacker/target.');
 console.log('Medical browser checks passed: top-level self/target menu, disabled actions and actor selection.');
 console.log('Self CTH browser checks passed: own-token replacement, native controls retained, setting toggle, Shift-right-click, D10 native reroll and target actions.');
}finally{await browser.close();}
