import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PNEUMA_PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({channel:'msedge',headless:true});
try {
 const page=await browser.newPage({viewport:{width:450,height:800}});
 page.on('pageerror',error=>console.error(error));
 await page.setContent('<base href="https://fixture.test/"><main><div id="chat-controls"><i class="fa-dice-d20"></i></div><div id="cards"></div></main>');
 await page.addStyleTag({content:await readFile('dist/styles/pneuma-combattools.css','utf8')});
 await page.addStyleTag({content:'body{background:#ddd;font:14px Arial;padding:12px} .rollcard{padding:8px;border:1px solid #888;margin:8px 0} button{cursor:pointer} h3{margin:4px 0}'});
 await page.evaluate(()=>{
  window.hooks={};window.Hooks={on:(k,f)=>(hooks[k]??=[]).push(f),off:(k,id)=>{hooks[k][id-1]=()=>{};},once:()=>{}};
  window.rollSettings=new Map();
  window.rollKeybindings=new Map();
  window.game={keybindings:{register:(_m,key,options)=>rollKeybindings.set(key,options)},system:{id:'cyberpunk-red-core'},user:{id:'gm',isGM:true,active:true},settings:{register:(_m,key,options)=>rollSettings.set(key,options),get:(_m,key)=>rollSettings.get(key)?.default??false},i18n:{localize:k=>k}};
  const gm=game.user,p1={id:'p1',isGM:false,active:true,name:'Player 1'},p2={id:'p2',isGM:false,active:true,name:'Player 2'};
  game.users=[gm,p1,p2];game.users.activeGM=gm;game.users.get=id=>game.users.find(u=>u.id===id);game.messages=new Map();
  window.actor={isOwner:true,uuid:'Actor.1',name:'Pex',items:[],testUserPermission:u=>u.id==='p1'||u.isGM};
  window.fromUuid=async id=>id.startsWith("Token.")?{uuid:id,actor}:actor;
  window.foundry={utils:{deepClone:o=>structuredClone(o),getProperty:(o,p)=>p.split('.').reduce((v,k)=>v?.[k],o),randomID:()=>Math.random().toString(36)}};
  window.ui={notifications:{error:message=>{throw Error(message)},warn:()=>{}},chat:{updateMessage:()=>{}}};
  window.cprModuleURL=path=>path;window.promptCombatDialog=async data=>{
   window.promptData=window.dialog={...data,content:'<form class="dialog-form">'+data.content+'</form>',render:([el])=>data.render?.(el),callback:([el])=>data.callback(el)};
   dialog.buttons={roll:{callback:dialog.callback}};
  };
  window.combatDialog=data=>{const result=window.dialog={...data,render:arg=>{if(Array.isArray(arg))data.render?.(arg[0]);return result}};return result};
  window.refreshCombatDialog=(d,content)=>{d.content=content};
  window.Dialog=class {constructor(data){this.data=data;window.dialog=data;}render(){return this;}static async prompt(data){window.promptData=data;}};
  window.ChatMessage={getSpeaker:()=>({}),applyRollMode:()=>{},create:async data=>{window.created=data;return data;}};
  window.wrap=nodes=>({length:nodes.length,find:s=>wrap(nodes.flatMap(n=>[...n.querySelectorAll(s)])),prop:(k,v)=>{nodes.forEach(n=>n[k]=v);return wrap(nodes);},attr:(k,v)=>{nodes.forEach(n=>n.setAttribute(k,v));return wrap(nodes);},append:n=>nodes[0]?.append(n),on:(event,fn)=>nodes.forEach(n=>n.addEventListener(event,fn))});
  window.$=node=>wrap([node]);
  window.requireCombatSocket=()=>{};window.canRenderCombatCard=()=>true;
  window.damageContent=ex=>'<div class="pneuma-damage-result"><section class="pneuma-resolution-damage-roll">'+ex.damage.result.html+halfArmorControl(ex.damage.result.values.ignorePercent,ex.damage.result.values.interactArmor!==false)+'<div class="pneuma-damage-effects-slot"></div></section><div class="pneuma-damage-application"><div class="pneuma-damage-application-box"></div></div></div>';
  window.canonicalDamageStatus=id=>id;window.inherentDamageStatuses=()=>[];window.validateDamageStatuses=effects=>effects??[];window.damageStatusChoices=()=>[];window.chooseDamageStatuses=async()=>['prone'];
  window.selectedDamageTarget=()=> 'Token.1';window.handleDamage=async(req,user,ex,save)=>{window.applied=req;await save();};
  window.applyFromCard=async(ex,send,{targetUuid=ex.defender,halfArmor,interactArmor,ablateArmor})=>send('damageApply',{targetUuid,halfArmor,interactArmor,ablateArmor});
  window.DiceHandler={handle3dDice:async()=>{}};window.LOGGER={debug:()=>{}};
  window.SystemUtils={Localize:k=>k,getUserTargetedOrSelected:()=>[]};
  window.facesQueue=[];
  foundry.dice={};window.Roll=foundry.dice.Roll=class {constructor(formula,data={},options={}){this.data=data;this.options=options;this._formula=formula;}get formula(){return this._formula}toJSON(){return {formula:this.formula,total:this.total,options:this.options}}async evaluate(){const faces=facesQueue.shift();if(!faces)throw Error('Unexpected extra dice');this.total=faces.reduce((a,b)=>a+b,0)+Number(/[+-]\d+$/.exec(this.formula)?.[0]??0);this.terms=[{formula:this.formula,total:this.total,faces:Number(this.formula.split('d')[1]),results:faces.map(result=>({result,active:true}))}];if(/d10red/.test(this.formula)&&[1,10].includes(faces[0])&&facesQueue.length){
    const [bonus]=facesQueue.shift();
    this.terms[0].results.push({result:bonus,cprBonus:true,active:true});
    this.total+=faces[0]===10?bonus:-bonus;
   }
   this.dice=this.terms;this._evaluated=true;return this;}async render(){return '<div class="dice-roll">'+this.formula+' = '+this.total+'</div>';}static replaceFormulaData(formula){return formula}static fromJSON(s){return JSON.parse(s)}};
  window.showDiceAs=async()=>{};window.rollHidden=roll=>roll.roll();window.diceJSON=()=>[];window.nativeAPI=async()=>({Dice:DiceHandler});window.spendBonusLuck=async()=>{};
  window.showSavedDice=async()=>{};window.messageDiceAudience=message=>({whisper:message.whisper??[],blind:!!message.blind});
  window.nativeCard=async roll=>{window.lastRoll=roll;return '<div class="rollcard"><h3>'+roll.rollTitle+'</h3><b>'+roll.resultTotal+'</b></div>';};
  window.hasInstantCondition=()=>false; // This fixture's patients have no fire or sleep effects.
  window.isUnconscious=()=>false;
  window.damageValues=()=>({total:12,bonus:0,location:'body',ignorePercent:lastRoll.rollCardExtraArgs.ignoreArmorPercent,ablation:lastRoll.rollCardExtraArgs.ablationValue});
  window.damageSixes=roll=>roll.faces.filter(n=>n===6).length;
 });
 const shared=await readFile('dist/scripts/shared.js','utf8');
 await page.addScriptTag({type:'module',content:shared+'\nObject.assign(window,{manualEscape:escapeHTML,authority:primaryGM});'});
 await page.addScriptTag({type:'module',content:(await readFile('dist/scripts/card-structure.js','utf8'))+'\nObject.assign(window,{opposedButton,bindCardAction,refreshChatMessage});'});
 await page.addScriptTag({type:'module',content:(await readFile('dist/scripts/critical-injury.js','utf8')).replace(/^import .*$/gm,'')+'\nObject.assign(window,{resolveInjuryRow,criticalInjuryCard});'});
 const requestsSource=(await readFile('dist/scripts/gm-request.js','utf8')).replace(/^import .*$/gm,'');
 await page.addScriptTag({type:'module',content:'const primaryGM=authority;\n'+requestsSource+'\nwindow.GMRequests=GMRequests;'});
 const nativeRoot=process.env.TEMP+'/crewtools-cpr-native/fvtt-cyberpunk-red-core-v0.92.4-75b8c9d7cb76ed1ea2797a3404ce77172d424b6b/src';
 const path=process.env.PNEUMA_CPR_ROLLS || nativeRoot+'/modules/rolls/cpr-rolls.js';
 const native=await readFile(path,'utf8');
 const guard=native.includes('import { formulaHasRedAndDmg }')?await readFile(path.replace(/cpr-rolls\.js$/,'red-dmg-guard.js'),'utf8'):'';
 await page.addScriptTag({type:'module',content:guard+'\n'+native.replace(/^import .*$/gm,'')+'\nwindow.manualNativeClasses={CPRRoll,CPRDamageRoll,CPRTableRoll};'});
 for(const [file,names] of [['half-armor','armorIgnorePercent,halfArmorControl,damageCardOptions,bindHalfArmor,registerHalfArmor'],['manual-roll-state','MANUAL_MODULE,manualEscape,manualNumber,groupOutcome,groupContent']]) {
  const code=(await readFile('dist/scripts/'+file+'.js','utf8')).replace(/^import .*$/gm,'').replace(/^export \{ escapeHTML as manualEscape \} from .*;$/gm,'');await page.addScriptTag({type:'module',content:code+'\nObject.assign(window,{'+names+'});'});
 }
 const favoriteSource=(await readFile('dist/scripts/roll-favorites.js','utf8')).replace(/^import .*$/gm,'');
 await page.addScriptTag({type:'module',content:'const M=MANUAL_MODULE;\n'+favoriteSource+'\nObject.assign(window,{rollFavorites,sameFavorite,toggleRollFavorite,removeRollFavorite,rollFavorite});'});
 const lookupSource=await readFile('dist/scripts/native-lookup.js','utf8');
 await page.addScriptTag({type:'module',content:lookupSource+'\nObject.assign(window,{findNativeItem,nativeCriticalTable});'});
 const rulesSource=(await readFile('dist/scripts/medical-rules.js','utf8')).replace(/^import .*$/gm,'');
 await page.addScriptTag({type:'module',content:rulesSource+'\nObject.assign(window,{injuryTreatmentChoices,nativeTreatmentSkill,stabilizationStates,stabilizationSkills});'});
 const treatmentCardSource=(await readFile('dist/scripts/treatment-card.js','utf8')).replace(/^import .*$/gm,'');
 await page.addScriptTag({type:'module',content:'const esc=manualEscape,rollOutcomeClass=won=>won===undefined?"":won?"pneuma-roll-winner":"pneuma-roll-loser";'+treatmentCardSource+';window.postTreatment=postTreatment;window.checkedLuck=()=>{};'});
 const treatmentSource=(await readFile('dist/scripts/treatment.js','utf8')).replace(/^import .*$/gm,'').replace(/^export \{.*\} from .*;$/gm,'');
 await page.addScriptTag({type:'module',content:'const esc=manualEscape;\n'+treatmentSource+'\nwindow.openTreatment=openTreatment;'});
 const presentationSource=(await readFile('dist/scripts/self-chat-operation.js','utf8')).replace(/^import .*$/gm,'')+'\n'+(await readFile('dist/scripts/native-combat.js','utf8')).replace(/^import .*$/gm,'');
 await page.addScriptTag({type:'module',content:presentationSource+'\nObject.assign(window,{markRollResult,messageDiceAudience});'});
 await page.waitForFunction(()=>window.groupContent&&window.manualNativeClasses);
 const damageStatuses=await readFile('dist/scripts/damage-status.js','utf8');
 await page.addScriptTag({type:'module',content:'const escape=manualEscape;'+damageStatuses.slice(damageStatuses.indexOf('export function lockedDamageStatuses('))+'\nwindow.renderDamageStatusPicker=renderDamageStatusPicker;'});
 const sharedDamage=await readFile('dist/scripts/damage-flow.js','utf8');
 const selectionLock=sharedDamage.slice(sharedDamage.indexOf('export function damageEffectsLocked('),sharedDamage.indexOf('/** Called only'));
 await page.addScriptTag({type:'module',content:'const retry=new Map();'+selectionLock+sharedDamage.slice(sharedDamage.indexOf('export async function renderDamage('))+'\nObject.assign(window,{renderDamage,damageEffectsLocked});'});
 let code=await readFile('dist/scripts/manual-rolls.js','utf8');
 code=code.replace(/^import .*$/gm,'').replace('return await import(path);','return window.manualNativeClasses;').replace('(await import(path)).default','window.nativeUtils');
 await page.addScriptTag({type:'module',content:'const M=MANUAL_MODULE,esc=manualEscape;\n'+code+'\nObject.assign(window,{manualContent,handleManualRequest,bindManualCard,registerManualRolls,openManualRolls,damagePrompt,basePrompt,groupPrompt,criticalPrompt,statPrompt,characterRollPrompt});'});
 await page.waitForFunction(()=>window.handleManualRequest);
 const result=await page.evaluate(async()=>{
  const check=(b,m)=>{if(!b)throw Error(m)};
  check(groupOutcome(13,13)==='Fail'&&groupOutcome(14,13)==='Success'&&groupOutcome(2)==='', 'DV comparisons');
  for(const n of [1,3,11,12])check(Math.round(n*(1-armorIgnorePercent(0,true)/100))===Math.ceil(n/2),'round upward');
  check(armorIgnorePercent(50,true)===50&&armorIgnorePercent(100,true)===100,'no double halving or restoring bypassed armor');
  let invalid=false;try{manualNumber('2.5','Dice',1,100)}catch{invalid=true}check(invalid,'invalid dice');
  const data={kind:'group',creator:'gm',title:'Perception',skill:'Perception',rollMode:'roll',dv:13,hideDV:true,rows:[{user:'p1',actor:'Actor.1',actorName:'Pex - Scout',name:'Player 1 - Pex - Scout',state:'waiting'},{user:'p2',actor:'Actor.2',actorName:'NPC <unsafe>',state:'waiting'}]};
  const message={id:'group',visible:true,whisper:[],flags:{'pneuma-combattools':{manualRoll:data}},async update(changes){this.flags['pneuma-combattools'].manualRoll=changes['flags.pneuma-combattools.manualRoll'];this.content=changes.content;}};
  game.messages.set('group',message);
  const send=(user,request)=>handleManualRequest({message:'group',user,request});
  let rejected=false;try{await send('p2',{action:'claim',row:'p1',nonce:'bad'})}catch{rejected=true}check(rejected,'ownership');
  await send('p1',{action:'claim',row:'p1',nonce:'a'});
  rejected=false;try{await send('p1',{action:'claim',row:'p1',nonce:'b'})}catch{rejected=true}check(rejected,'duplicate claim');
  await send('gm',{action:'claim',row:'p2',nonce:'c'});
  await send('p1',{action:'commit',row:'p1',nonce:'a',total:14,html:'<b>14</b>'});
  await send('p1',{action:'commit',row:'p1',nonce:'a',total:999,html:'wrong'});
  await send('gm',{action:'reset',row:'p2'});
  const saved=message.flags['pneuma-combattools'].manualRoll;
  check(saved.rows[0].total===14&&saved.rows[1].state==='waiting','preserve rows and idempotent commit');
  check(message.content.includes('rollcard-top')&&message.content.includes('rollcard-bottom')&&message.content.includes('cpr-block pneuma-group-heading'),'native card sections');
  check(!message.content.includes('DV 13')&&message.content.includes('&lt;unsafe&gt;'),'hidden DV and escape');
  game.user=game.users.get('p1');cards.innerHTML=message.content;
  const oldName=cards.querySelector('.pneuma-group-actor');oldName.classList.remove('pneuma-group-actor');oldName.textContent='Player 1 - Pex - Scout';
  cards.querySelector('.pneuma-group-details').removeAttribute('hidden');cards.querySelector('.pneuma-group-details').style.display='block';bindManualCard(message,cards);check(!cards.textContent.includes('DV 13')&&cards.querySelectorAll('button').length===0,'player controls');
  const total=cards.querySelector('.pneuma-group-total'),details=cards.querySelector('.pneuma-group-details');
  check(cards.querySelector('.pneuma-group-actor').textContent==='Pex - Scout' && !cards.textContent.includes('Player 1'),'already-saved group card shows only the actor');
  check(total.getAttribute('aria-label')==='Show roll details for Pex - Scout','accessible detail label uses only the actor');
  check(!cards.querySelector('summary')&&details.hidden&&getComputedStyle(details).display==='none','details label removed and initially hidden');
  details.innerHTML='<div class="d10-data-details hide" style="display:none">INT + 8; Accounting + 1; Mods: -2</div>';
  total.click();check(!details.hidden&&total.getAttribute('aria-expanded')==='true'&&!details.firstElementChild.classList.contains('hide')&&getComputedStyle(details.firstElementChild).display==='block'&&getComputedStyle(details).display==='block','total opens expanded modifiers');
  total.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));check(details.hidden&&getComputedStyle(details).display==='none','keyboard closes details');
  total.dispatchEvent(new KeyboardEvent('keydown',{key:' '}));check(!details.hidden,'space opens details');
  check(getComputedStyle(cards.querySelector('[data-outcome="success"]')).color==='rgb(40, 122, 53)','green success');
  const fail=document.createElement('span');fail.className='pneuma-group-outcome';fail.dataset.outcome='fail';cards.append(fail);check(getComputedStyle(fail).color==='rgb(181, 32, 32)','red fail');
  game.user=game.users.get('gm');cards.innerHTML=message.content;bindManualCard(message,cards);check(cards.textContent.includes('DV 13')&&cards.querySelectorAll('button').length===1,'GM controls');
  registerManualRolls();hooks.renderChatInput[0](null,{'#chat-controls':document.querySelector('#chat-controls')});
  check(document.querySelector('#chat-controls').firstElementChild.classList.contains('pneuma-chat-roll-actions'),'roll buttons first');
  check(!!document.querySelector('[data-pneuma-group-check]'),'GM dedicated group check');
  const rollIcon=document.querySelector('[data-pneuma-manual-rolls]');const burst=rollIcon.querySelector('.pneuma-roll-sparkles');
  check(getComputedStyle(burst).backgroundImage.includes('roll-menu-sparkles.png'),'roll icon uses the sparkle APNG');
  hooks.renderChatInput[0](null,{'#chat-controls':document.querySelector('#chat-controls')});
  check(rollIcon.querySelectorAll('.pneuma-roll-sparkles').length===1 && !burst.childElementCount,'one decoration after repeated render');
  const iconBounds=rollIcon.getBoundingClientRect();
  rollIcon.setAttribute('aria-expanded','true');
  check(getComputedStyle(burst).position==='absolute' && rollIcon.getBoundingClientRect().width===iconBounds.width,'open menu keeps decoration out of layout');
  check(getComputedStyle(burst).backgroundImage==='none','open menu suppresses APNG');
  rollIcon.setAttribute('aria-expanded','false');
  check(getComputedStyle(burst).pointerEvents==='none','sparkles do not intercept clicks');
  rollIcon.click();check(!!document.querySelector('[data-roll-choice=group]'),'GM menu');document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));check(!document.querySelector('.pneuma-roll-flyout'),'escape closes');
  game.user=game.users.get('p1');openManualRolls();check(!document.querySelector('[data-roll-choice=group]'),'player menu');document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));check(!document.querySelector('.pneuma-roll-flyout'),'outside click closes');game.user=game.users.get('gm');
  await basePrompt();window.baseDialog=dialog;let holder=document.createElement('div');holder.innerHTML=baseDialog.content;baseDialog.render([holder]);check(holder.querySelector(".pneuma-custom-roll").disabled,"custom starts locked");check(Object.keys(baseDialog.buttons).join()==='roll',"single roll button");window.customFormPreview=baseDialog.content;holder.querySelector('[name=base]').value='7';facesQueue.push([10],[4]);await baseDialog.buttons.roll.callback([holder]);check(lastRoll.resultTotal===21&&lastRoll.criticalRoll===4,'native Critical Success on natural 10');
  facesQueue.push([1],[8]);await baseDialog.buttons.roll.callback([holder]);check(lastRoll.resultTotal===0&&lastRoll.criticalRoll===8,'native Critical Failure on natural 1');
  holder.querySelector('[value=custom]').checked=true;holder.querySelector('[value=custom]').dispatchEvent(new Event('change',{bubbles:true}));check(!holder.querySelector('.pneuma-custom-roll').disabled,'custom unlocks dice');
  holder.querySelector('[name=title]').value='Custom <test>';
  holder.querySelector('[name=customDice]').value='20';holder.querySelector('[name=customSides]').value='100';
  facesQueue.push(Array(20).fill(100));await baseDialog.buttons.roll.callback([holder]);check(created.content.includes('20d100+7 = 2007')&&created.content.includes('Custom &lt;test&gt;'),'custom shares label and modifier');
  for(const [count,sides] of [[21,6],[1,101],[0,6],[1,0],[1.5,6]]){
    holder.querySelector('[name=customDice]').value=String(count);holder.querySelector('[name=customSides]').value=String(sides);
    let rejected=false;try{await baseDialog.buttons.roll.callback([holder])}catch{rejected=true}check(rejected,'custom dice range validation');
  }
  holder.querySelector('[name=customDice]').value='1';holder.querySelector('[name=customSides]').value='1';holder.querySelector('[name=base]').value='-2';facesQueue.push([1]);await baseDialog.buttons.roll.callback([holder]);check(created.content.includes('1d1-2 = -1'),'minimum custom dice and negative modifier');holder.querySelector('[value=standard]').checked=true;holder.querySelector('[value=standard]').dispatchEvent(new Event('change',{bubbles:true}));check(holder.querySelector('.pneuma-custom-roll').disabled,'switching back locks custom');
  game.user=game.users.get('p1');game.user.character=actor;window.canvas={tokens:{controlled:[]}};
  actor.system={stats:{ref:{value:6},luck:{value:2,max:8}}};actor.getStat=stat=>actor.system.stats[stat].value;
  openManualRolls();check(document.querySelector('.pneuma-roll-flyout-title').textContent==='Cyberpunk Rolls','menu header');check(document.activeElement.classList.contains('pneuma-roll-flyout'),'no item initially focused');check(!document.querySelector('[data-roll-choice=stat]')&&!!document.querySelector('[data-roll-choice=skill]')&&!document.querySelector('[data-roll-choice=group]'),'player STAT menu');
  check(JSON.stringify([...document.querySelectorAll('.pneuma-roll-section')].map(s=>[...s.querySelectorAll('button')].map(b=>b.dataset.rollChoice)))===JSON.stringify([['base'],['skill','role','treatment'],['damage','critical','evasion']]),'three ordered sections');
  document.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown'}));check(document.activeElement.dataset.rollChoice==='base','keyboard navigation');document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));
  canvas.tokens.controlled=[{actor}];
  window.Handlebars={helpers:{cprGetSkillModInfo:()=>2}};
  actor.system.stats.int={value:7};
  const skill={id:'skill',type:'skill',name:'Perception',system:{level:4,stat:'int'},sheet:{render:()=>window.viewedSkill=true}},role={id:'role',type:'role',name:'Tech',system:{mainRoleAbility:'Maker',rank:4,hasRoll:false,abilities:[{name:'Upgrade Expertise',rank:3,hasRoll:true},{name:'Field Expertise',rank:2,hasRoll:true}]},sheet:{render:()=>window.viewedRole=true}};
  actor.items=[skill,role];actor.items.get=id=>actor.items.find(i=>i.id===id);actor.sheet={_onRoll:async event=>window.nativeEvent={...event.currentTarget.dataset}};
  const clickList=async selector=>{holder.querySelector(selector).click();await new Promise(resolve=>setTimeout(resolve,0));};
  await characterRollPrompt('skill');holder.innerHTML=dialog.content;dialog.render([holder]);
  check(!!holder.querySelector('[data-stat-choice]')&&!!holder.querySelector('[data-skill-filter]')&&holder.querySelectorAll('tbody tr').length===1,'skill list replaces dropdown');
  check([...holder.querySelectorAll('tbody td')].slice(2,5).map(td=>td.textContent).join(',')==='4,2,13','native level modifier and base');
  const filter=holder.querySelector('[data-skill-filter]');filter.value='nothing';filter.dispatchEvent(new Event('input'));check(holder.querySelector('tbody tr').hidden,'filter hides unmatched skills');filter.value='PERCEP';filter.dispatchEvent(new Event('input'));check(!holder.querySelector('tbody tr').hidden,'filter is case insensitive');filter.value='';filter.dispatchEvent(new Event('input'));
  holder.querySelector('[data-stat-choice]').value='ref';facesQueue.push([4]);await clickList('[data-stat-roll]');check(created.content.includes('data-stat-outcome="success"'),'integrated STAT roll retains roll-under behavior');
  await clickList('[data-action=view]');check(viewedSkill,'skill view opens item');
  await clickList('[data-action=roll]');check(nativeEvent.itemId==='skill'&&nativeEvent.rollType==='skill','native skill roll delegation');
  skill.system.level=5;for(const callback of hooks.updateItem)callback({...skill,parent:actor});check(dialog.content.includes('<td>14</td>'),'values refresh after item update');
  window.skillListPreview=dialog.content;dialog.close();
  await characterRollPrompt('roleAbility');holder.innerHTML=dialog.content;dialog.render([holder]);check(holder.querySelectorAll('tbody tr').length===3,'all main and sub abilities');
  check(holder.querySelector('[data-choice="1"][data-action=roll]').disabled,'nonrolling role disables only roll');
  await clickList('[data-choice="2"][data-action=roll]');check(nativeEvent.rollSubtype==='subRoleAbility'&&nativeEvent.rollTitle==='Upgrade Expertise','native sub ability delegation');
  await clickList('[data-choice="1"][data-action=view]');check(viewedRole,'nonrolling role opens native sheet');
  window.roleListPreview=dialog.content;dialog.close();
  actor.items=[];actor.sheet=undefined;canvas.tokens.controlled=[];
  await statPrompt();holder.innerHTML=promptData.content;check(holder.textContent.includes('LUCK (2)'),'current stat instead of maximum');
  holder.querySelector('[name=stat]').value='ref';actor.system.stats.ref.value=5;
  for(const [die,outcome] of [[4,'success'],[5,'fail'],[10,'fail'],[1,'success']]) {
    facesQueue.push([die]);await promptData.callback([holder]);
    check(created.content.includes('data-stat-outcome="'+outcome+'"')&&created.content.includes('REF 5'),'strict current-stat comparison');
    check(lastRoll.resultTotal===die&&lastRoll.criticalRoll===0&&facesQueue.length===0,'single d10 without Critical Success/Critical Failure');
  }
  canvas.tokens.controlled=[{actor:{isOwner:false}}];let denied=false;try{await statPrompt()}catch{denied=true}check(denied,'unowned selection rejected');
  canvas.tokens.controlled=[{actor},{actor}];denied=false;try{await statPrompt()}catch{denied=true}check(denied,'multiple selection rejected');
  canvas.tokens.controlled=[{actor}];await statPrompt();check(promptData.title==='STAT roll','owned token supported');
  game.user=game.users.get('gm');
  await damagePrompt();holder.innerHTML=promptData.content;promptData.render([holder]);check(!holder.querySelector('[name=halfArmor]').checked,'half armor defaults off');check(holder.querySelector('[name=armor]').checked,'armor default');check(holder.querySelector('[name=dice]').tagName==='SELECT'&&[...holder.querySelector('[name=dice]').options].map(o=>o.text).join(',')==='0d6 (effects only),1d6,2d6,3d6,4d6,5d6,6d6,7d6,8d6','damage dice dropdown');window.damageFormPreview=promptData.content;
  facesQueue.push([6,6,2]);await promptData.callback([holder]);check(lastRoll.resultTotal===14&&created.flags['pneuma-combattools'].manualRoll.damage.result.sixes===2,'native damage and critical');
  holder.querySelector('[name=halfArmor]').checked=true;facesQueue.push([3,2,1]);await promptData.callback([holder]);
  check(lastRoll.rollCardExtraArgs.ignoreArmorPercent===50&&created.flags['pneuma-combattools'].manualRoll.damage.result.values.ignorePercent===50,'dialog half armor saved and passed to native damage');
  holder.querySelector('[name=armor]').checked=false;holder.querySelector('[name=armor]').dispatchEvent(new Event('change'));check(holder.querySelector('[name=halfArmor]').disabled,'half armor disabled when armor bypassed');facesQueue.push([3,2,1]);await promptData.callback([holder]);check(created.flags['pneuma-combattools'].manualRoll.damage.result.values.interactArmor===false&&lastRoll.rollCardExtraArgs.ignoreArmorPercent===0,'no armor or ablation');
  const damage=created.flags['pneuma-combattools'].manualRoll;damage.damage.result.values.ignorePercent=0;damage.damage.result.values.interactArmor=true;
  const dm={...message,id:'damage',flags:{'pneuma-combattools':{manualRoll:damage}}};game.messages.set('damage',dm);
  cards.innerHTML=manualContent(damage);bindManualCard(dm,cards);bindHalfArmor(cards);await new Promise(requestAnimationFrame);check(cards.querySelectorAll('.pneuma-damage-status-slot').length===3,'three effect slots');
  cards.querySelector('.pneuma-half-armor').click();await new Promise(requestAnimationFrame);check(cards.querySelectorAll('.pneuma-damage-status-slot').length===3,'shared three effect slots');check(cards.querySelector('.pneuma-damage-recipient').textContent.trim()==='Selected Token','shared recipient label');cards.querySelector('.pneuma-apply-damage').click();await new Promise(resolve=>setTimeout(resolve,20));check(applied.halfArmor===true,'half armor passed to apply');
  await handleManualRequest({message:'damage',user:'gm',request:{action:'effects',effects:['prone']}});check(dm.flags['pneuma-combattools'].manualRoll.damage.statusEffects[0]==='prone','effects saved');
  cards.insertAdjacentHTML('beforeend','<div class="rollcard" id="native"><a data-action="applyDamage" data-ignore-armor-percent="0">Native apply damage</a></div>');bindHalfArmor(cards);bindHalfArmor(cards);
  const native=document.querySelector('#native');check(native.querySelectorAll('button').length===2,'no duplicate button');native.querySelector('.pneuma-half-armor').click();check(native.querySelector('a').dataset.ignoreArmorPercent==='50','native toggle');native.querySelector('.pneuma-half-armor').click();check(native.querySelector('a').dataset.ignoreArmorPercent==='0','native restore');
  const interact=native.querySelector('.pneuma-interact-armor');check(interact.getAttribute('aria-pressed')==='true','armor default checked');
  interact.click();check(native.querySelector('a').dataset.ignoreArmorPercent==='100'&&native.querySelector('a').dataset.ablation==='0'&&native.querySelector('.pneuma-half-armor').disabled,'native armor bypass and no ablation');
  interact.click();check(native.querySelector('a').dataset.ignoreArmorPercent==='0'&&!native.querySelector('.pneuma-half-armor').disabled,'restore armor interaction');
  registerHalfArmor();
  const armorHook=hooks.renderChatMessageHTML.at(-1);game.settings.get=()=>false;
  cards.innerHTML=manualContent(damage);armorHook(dm,cards);check(cards.querySelector('.pneuma-interact-armor'),'manual keeps controls');
  const normal={flags:{'pneuma-combattools':{exchange:{damage:damage.damage}}}};
  armorHook(normal,cards);check(!cards.querySelector('.pneuma-half-armor')&&!cards.querySelector('.pneuma-interact-armor'),'normal hides both controls');
  cards.innerHTML='<div class="rollcard"><a data-action="applyDamage"></a></div>';armorHook(normal,cards);check(cards.querySelector('details:not([open]) .pneuma-interact-armor'),'native controls available in collapsed disclosure');
  game.settings.get=(_m,key)=>key==='ablateBlockedHits';
  cards.innerHTML=manualContent(damage);armorHook(dm,cards);bindManualCard(dm,cards);await new Promise(requestAnimationFrame);
  const ablate=cards.querySelector('.pneuma-ablate-armor');check(ablate?.textContent==='Always Ablate','toggle label');check(ablate?.getAttribute('aria-pressed')==='true','ablation defaults checked');ablate.click();cards.querySelector('.pneuma-apply-damage').click();await new Promise(resolve=>setTimeout(resolve,20));check(applied.ablateArmor===false,'per-application opt out is sent');
  cards.innerHTML='<div class="rollcard"><a data-action="applyDamage" data-ablation="2" data-ignore-armor-percent="50"></a></div>';bindHalfArmor(cards,false);bindHalfArmor(cards,false);
  check(cards.querySelectorAll('button').length===1,'ablation shown alone when normal armor controls hidden');const toggle=cards.querySelector('.pneuma-ablate-armor'),link=cards.querySelector('a');toggle.click();check(link.dataset.ablation==='2'&&link.dataset.ignoreArmorPercent==='50','unchecked retains native ablation and SP');toggle.click();check(link.dataset.ablation==='2','restores AP ablation');
  cards.innerHTML='<div class="rollcard"><a data-action="applyDamage" data-ablation="0" data-ignore-armor-percent="0"></a></div>';bindHalfArmor(cards,false);cards.querySelector('button').click();cards.querySelector('button').click();check(cards.querySelector('a').dataset.ablation==='0','zero-ablation attack stays zero');
  const injury={uuid:'Compendium.injury',name:'Broken Ribs',type:'criticalInjury',img:'',system:{penalty:5},effects:[{toObject:()=>({name:'Effect'})}]};
  const table={name:'Critical Injuries (Body)',async roll(){return {results:[{name:injury.name}],roll:await new Roll('2d6').evaluate()}}};
  game.packs=new Map([['tables',{getIndex:async()=>{},index:[{name:table.name}]}],['injuries',{getIndex:async()=>{}}]]);
  game.settings.get=(_m,key)=>key==='criticalInjuryRollTableCompendium'?'tables':false;
  window.nativeUtils={GetCompendiumIdByLabel:()=> 'injuries',GetCompendiumDoc:async pack=>pack==='tables'?table:injury};
  facesQueue.push([2,3]);await criticalPrompt();holder.innerHTML=promptData.content;await promptData.callback([holder]);
  check(created.flags['pneuma-combattools'].manualRoll.injury.name==='Broken Ribs','native injury table');
  const im={...message,id:'injury',flags:{'pneuma-combattools':{manualRoll:created.flags['pneuma-combattools'].manualRoll}}};game.messages.set('injury',im);
  const oldFrom=fromUuid;window.fromUuid=async id=>id===injury.uuid?injury:oldFrom(id);
  actor.createEmbeddedDocuments=async(type,items)=>{window.injuryCreated={type,items};};
  await handleManualRequest({message:'injury',user:'gm',request:{action:'injury',target:'Token.1'}});
  check(injuryCreated.type==='Item'&&injuryCreated.items[0].effects[0].name==='Effect'&&!im.flags['pneuma-combattools'].manualRoll.injuryBusy,'native injury item and effects applied');
  cards.insertAdjacentHTML('afterbegin',message.content);bindManualCard(message,cards);
  window.damagePreviewCard=dm;
  return 'Passed: native Critical Success/Critical Failure dice, damage, armor defaults/bypass/half, effect slots, group claims/permissions/results, hidden DV, menu keyboard and native card controls.';
 });
 console.log(result);
 await page.evaluate(async()=>{
  window.beforeTreatment=document.body.innerHTML;
  actor.type='character';const paramedic={id:'paramedic',type:'skill',name:'Paramedic',system:{level:0}},firstAid={id:'firstaid',type:'skill',name:'First Aid',system:{level:0}},medtech={id:'medtech',type:'role',name:'Medtech',system:{abilities:[{name:'Surgery Skill',hasRoll:true}]}};
  for(const item of [paramedic,firstAid,medtech]){item.createRoll=(type,_actor,options)=>{window.treatmentEvent={type,options};return {luck:0,resultTotal:18,handleRollDialog:async()=>true,roll:async()=>{}};};item.confirmRoll=async roll=>roll;}
  actor.items=[paramedic,firstAid,medtech];actor.hasPlayerOwner=true;canvas.tokens.controlled=[{actor,name:'Pex',document:{uuid:'Token.1'}}];
  canvas.tokens.placeables=[...canvas.tokens.controlled,{name:'Patient',isVisible:true,actor:{uuid:'Actor.patient',hasPlayerOwner:true},document:{uuid:'Token.patient'}},{name:'NPC',isVisible:true,actor:{hasPlayerOwner:false},document:{uuid:'Token.npc'}}];
  game.packs=new Map([['cyberpunk-red-core.core_critical-injuries-body',{getDocuments:async()=>[{type:'criticalInjury',name:'Broken Leg',system:{quickFix:{dvParamedic:13},treatment:{type:'paramedicSurgery',dvParamedic:15,dvSurgery:13}}}]}],['cyberpunk-red-core.core_critical-injuries-head',{getDocuments:async()=>[{type:'criticalInjury',name:'Foreign Object',system:{quickFix:{dvFirstAid:13,dvParamedic:13},treatment:{type:'quickFix'}}},{type:'criticalInjury',name:'Lost Eye',system:{treatment:{type:'surgery',dvSurgery:17}}}]}]]);
  await openTreatment();document.body.innerHTML='<div class="pneuma-roll-dialog" id="treatment-preview">'+dialog.content+'</div>';dialog.render([document.querySelector('#treatment-preview')]);
 });
 assert.deepEqual(await page.locator('.pneuma-treatment-section h3').allTextContents(),['On Fire','Stabilize','Body Crits','Head Crits']);
 assert.equal(await page.locator('[data-treatment-location=stabilize] button').count(),6);
 assert.equal(await page.locator('[data-treatment-extinguish]').isDisabled(),true,'No burning patient is selected');
 assert.deepEqual(await page.locator('[data-treatment-patient] option').allTextContents(),['Select patient…','Patient','Pex','Type a patient name…']);
 assert.equal(await page.locator('[data-treatment-patient]').inputValue(),'');
 await page.locator('[data-treatment-patient]').selectOption('Token.patient');
 assert.equal(await page.locator('[data-treatment-location=stabilize] select').count(),0);
 assert.equal(await page.locator('[data-treatment-location=body] button').count(),4);assert.equal(await page.locator('[data-treatment-location=head] button').count(),4);
 assert.deepEqual(await page.locator('[data-treatment-location=stabilize] button').allTextContents(),['First Aid DV10','Paramedic DV10','First Aid DV13','Paramedic DV13','First Aid DV15','Paramedic DV15']);
 await page.locator('[data-treatment-location=head] select').selectOption({label:'Lost Eye'});
 await page.getByRole('button',{name:'Surgery DV17',exact:true}).click();await page.waitForFunction(()=>window.created?.content.includes('Treatment — Lost Eye'));
 assert.deepEqual(await page.evaluate(()=>treatmentEvent),{type:'roleAbility',options:{rollSubType:'subRoleAbility',subRoleName:'Surgery Skill'}});assert.match(await page.evaluate(()=>created.content),/pneuma-roll-winner/);assert.equal(await page.locator('[data-treatment-location=head] button:disabled').count(),3);
 assert.equal(await page.evaluate(()=>created.flags['pneuma-combattools'].medicalParticipants.defender),'Token.patient');
 await page.locator('[data-treatment-patient]').selectOption('custom');await page.locator('[data-treatment-patient-name]').fill('Custom patient');
 await page.getByRole('button',{name:'Surgery DV17',exact:true}).click();await page.waitForFunction(()=>created.flags['pneuma-combattools'].medicalParticipants.defenderName==='Custom patient');
 assert.equal(await page.evaluate(()=>created.flags['pneuma-combattools'].medicalParticipants.defender),undefined);
 await page.setViewportSize({width:760,height:600});
 assert.equal(await page.locator('.pneuma-treatment-list').evaluate(node=>node.scrollWidth<=node.clientWidth),true,'Treatment content fits without horizontal scrolling');
 const columns=await page.locator('[data-treatment-location=body] .pneuma-treatment-columns > div').evaluateAll(nodes=>nodes.map(node=>({x:node.getBoundingClientRect().x,bottom:node.getBoundingClientRect().bottom})));assert.ok(Math.abs(columns[0].bottom-columns[1].bottom)<1,"Treatment groups align at the bottom");assert.ok(Math.abs(columns[1].bottom-columns[2].bottom)<1);assert(columns[0].x<columns[1].x&&columns[1].x<columns[2].x);
 assert.ok(await page.locator('.pneuma-treatment-columns :is(button,select)').evaluateAll(nodes=>nodes.every(node=>Math.abs(node.getBoundingClientRect().height-32)<1)),'Treatment controls use consistent 32px height');
 await page.screenshot({path:process.env.TEMP+'/pct-treatment-menu.png',fullPage:true});
 await page.setViewportSize({width:450,height:800});
 console.log('Treatment browser checks passed: wound DVs, Body/Head sections, permanent Quick Fix and native Surgery delegation.');
 await page.evaluate(()=>{document.body.innerHTML=beforeTreatment;});
 await page.evaluate(()=>{
   const preview=document.createElement('div');preview.id='damage-preview';preview.innerHTML=manualContent(damagePreviewCard.flags['pneuma-combattools'].manualRoll);document.body.prepend(preview);bindManualCard(damagePreviewCard,preview);
 });
 const applyRow=page.locator('#damage-preview .pneuma-damage-recipient'),slots=page.locator('#damage-preview .pneuma-damage-status-effects');
 const rowBox=await applyRow.boundingBox(),slotBox=await slots.boundingBox();
 assert.equal(await page.locator('#damage-preview .pneuma-resolution-damage-roll .pneuma-damage-status-effects').count(),1,'Effects are inside the damage box');

 await page.locator('#damage-preview').screenshot({path:process.env.TEMP+'/pct-shared-damage.png'});
 await page.evaluate(()=>document.getElementById('damage-preview').remove());

 await page.evaluate(()=>{document.querySelector('.pneuma-group-total')?.click();});
 await page.screenshot({path:process.env.TEMP+'/pct-manual-rolls.png',fullPage:true});
 await page.evaluate(()=>{
  document.querySelector('#cards').innerHTML='<div class="pneuma-roll-dialog" style="margin-top:20px;padding:16px;border:1px solid #888;width:350px"><h3>Manual damage roll</h3>'+damageFormPreview+'<button style="width:100%">Roll</button></div>';
  const icon=document.querySelector('[data-pneuma-manual-rolls]');icon.style.position='fixed';icon.style.bottom='20px';icon.style.right='30px';icon.textContent='Dice';openManualRolls(icon);
 });
 await page.screenshot({path:process.env.TEMP+'/pct-roll-menu-layout.png',fullPage:true});
 await page.evaluate(()=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));document.querySelector('#cards').innerHTML='<div class="pneuma-roll-dialog" style="padding:16px;border:1px solid #888;width:350px"><h3>Cyberpunk roll</h3>'+customFormPreview+'<button style="width:100%">Roll</button></div>';});
 await page.screenshot({path:process.env.TEMP+'/pct-custom-roll.png',fullPage:true});
 await page.setViewportSize({width:620,height:600});
 await page.evaluate(()=>{document.body.innerHTML='<div class="pneuma-roll-dialog"><h3>Skills — Pex</h3>'+skillListPreview+'<h3>Role Abilities — Pex</h3>'+roleListPreview+'</div>';});
 await page.screenshot({path:process.env.TEMP+'/pct-character-roll-lists.png',fullPage:true});

 // Inspect every module-owned Roll-menu dialog in native-style light/dark windows.
 await page.evaluate(async()=>{
  const {users: beforeUsers, user: beforeUser, actors: beforeActors} = game;
  const beforeResolve = window.fromUuid;
  const beforeScene = canvas.scene;
  const oldFavorites = ['Accounting','Brawling','Stealth'];
  const groupFlags = {groupSkillShortcuts:[...oldFavorites]};
  const gm = {id:'gm', isGM:true, flags:{'pneuma-combattools':groupFlags}, async update(changes){
   groupFlags.groupSkillShortcuts=changes['flags.pneuma-combattools.groupSkillShortcuts'];
  }};
  const online = {id:'online', name:'Player Online', active:true, isGM:false};
  const offline = {id:'offline', name:'Player Offline', active:false, isGM:false};
  const unassigned = {id:'unassigned', name:'Player Without Default', active:true, isGM:false};
  const makeActor = (name, owner, levels) => ({
    id:name, uuid: 'Actor.'+name, name, type:'character', system:{stats:{int:{value:6}}},
    items:Object.entries(levels).map(([name,level])=>({name,type:'skill',system:{level,stat:'int'}})),
    testUserPermission:user=>user.id===owner.id || user.isGM,
  });
  online.character = makeActor('Solo',online,{Accounting:1,Perception:4,Brawling:2,Stealth:3});
  online.character.testUserPermission=user=>user.id===online.id || user.id===unassigned.id || user.isGM;
  offline.character = makeActor('Fixer',offline,{Perception:3});
  const alternate = makeActor('Tech',online,{Perception:2});
  const ownedOnly = makeActor('Netrunner',unassigned,{Perception:5});
  const offScene = makeActor('World Character',unassigned,{Perception:7});
  const synthetic = makeActor('Tech',online,{Perception:5,Tracking:2});
  synthetic.testUserPermission=user=>user.id===online.id || user.id===unassigned.id || user.isGM;
  const vehicle = makeActor('Vehicle Template',online,{Driving:1});
  vehicle.testUserPermission=()=>true;
  synthetic.uuid = 'Scene.GroupCheck.Token.Unlinked.Actor.Tech';
  game.user = gm;
  game.users = [gm,online,offline,unassigned];
  game.users.get = id => game.users.find(user=>user.id===id);
  game.actors = [online.character,offline.character,alternate,ownedOnly,offScene];
  canvas.scene = {id:'GroupCheck', tokens:[
    {actor:online.character,actorId:online.character.id},
    {actor:online.character,actorId:online.character.id},
    {actor:offline.character,actorId:offline.character.id},
    {actor:synthetic,actorId:alternate.id},
    {actor:ownedOnly,actorId:ownedOnly.id},
    {actor:vehicle,actorId:vehicle.id,flags:{'pneuma-scenetools':{CreatedByVehicleTools:true}}},
  ]};
  window.fromUuid = async uuid => [...game.actors,synthetic].find(actor=>actor.uuid===uuid);
  const check = (result,message) => {if(!result) throw Error(message);};
  try {
   await groupPrompt();
   const holder = document.createElement('div');
   holder.innerHTML=promptData.content;
   promptData.render([holder]);
   const find = selector => holder.querySelector(selector);
   const change = (control,value) => {control.value=value;control.dispatchEvent(new Event('change'));};
   const toggle = (control,state) => {control.checked=state;control.dispatchEvent(new Event('change'));};
   const visible = () => [...holder.querySelectorAll('.pneuma-group-roster tbody tr:not([hidden])')];
   const cells = row => [...row.cells].slice(1).map(cell=>cell.textContent).join(',');
   check([...holder.querySelectorAll('.pneuma-group-roster th')].map(header=>header.textContent).join(',')==='Player / Actor,Online,Skill,Base','roster column headings');
   const defaultActors = find('[name=defaultActors]');
   const onlyOnline = find('[name=onlinePlayers]');
   const sceneOnly = find('[name=currentScene]');
   check([defaultActors,onlyOnline,sceneOnly].map(input=>input.parentElement.textContent.trim()).join(',')==='Only Default Actor,Online Only,Only current scene','compact filter labels');
   check(promptData.options.width===520 && promptData.options.classes.includes('pneuma-group-check-dialog') && defaultActors.checked && onlyOnline.checked && sceneOnly.checked,'wider dialog and all filters enabled');
   check(visible().length===1 && cells(visible()[0])==='Online,1,9','assigned online actor displays level and CPR base');
   change(find('[name=skill]'),'Perception');
   check(cells(visible()[0])==='Online,4,12','skill selection refreshes the roster');
   const favorites = () => [...holder.querySelectorAll('.pneuma-group-shortcut')];
   check(favorites().length===4 && favorites().slice(0,3).map(button=>button.textContent).join(',')===oldFavorites.join(','),'four slots preserve the three saved favorites');
   favorites()[3].click();
   await Promise.resolve();
   check(groupFlags.groupSkillShortcuts[3]==='Perception','fourth favorite saves');
   change(find('[name=skill]'),'Tracking');
   favorites()[3].click();
   check(find('[name=skill]').value==='Perception','fourth favorite still selects the skill');
   window.groupFormPreview=holder.innerHTML;
   toggle(defaultActors,false);
   check(visible().length===3 && cells(visible()[1])==='Online,5,13' && cells(visible()[2])==='Online,5,13','scene roster deduplicates linked tokens and shared actors, skips the vehicle, and uses live unlinked values');
   const firstPicker = visible()[0].querySelector('[data-group-recipient]');
   check(!firstPicker.hidden && firstPicker.value===online.id && firstPicker.options.length===2,'shared actor shows a picker with its assigned player selected');
   const alternatePicker = visible()[1].querySelector('[data-group-recipient]');
   check(!alternatePicker.hidden && alternatePicker.options.length===2,'shared unlinked actor still has one row and two choices');
   toggle(sceneOnly,false);
   check(visible().length===4 && cells(visible()[1])==='Online,2,10' && visible()[3].textContent.includes('World Character'),'clearing the scene filter uses the world roster and world actor values');
   toggle(sceneOnly,true);
   toggle(onlyOnline,false);
   check(visible().length===4 && cells(visible()[2])==='Offline,3,11','offline actor appears when the filter is cleared');
   change(find('[name=skill]'),'Accounting');
   check(visible()[1].querySelector('input').disabled && cells(visible()[1])==='Online,—,—','missing skill disables selection');
   change(find('[name=skill]'),'Perception');
   visible()[1].querySelector('input').checked=true;
   await promptData.callback([holder]);
   const card = created.flags['pneuma-combattools'].manualRoll;
   check(card.rows[1].actor===synthetic.uuid,'request retains the unlinked token actor');
   check(card.rows.length===2 && card.rows.every(row=>row.user===online.id) && card.rows[0].id!==card.rows[1].id,'two actors owned by one user get distinct requests');
   const message={id:'group-roster',whisper:[],flags:created.flags,async update(changes){this.flags['pneuma-combattools'].manualRoll=changes['flags.pneuma-combattools.manualRoll'];}};
   game.messages.set(message.id,message);
   await handleManualRequest({message:message.id,user:online.id,request:{action:'claim',row:card.rows[1].id,nonce:'alternate'}});
   const rows=message.flags['pneuma-combattools'].manualRoll.rows;
   check(rows[0].state==='waiting' && rows[1].state==='rolling','claim updates only the chosen actor');
   game.messages.delete(message.id);
   change(alternatePicker,unassigned.id);
   change(find('[name=skill]'),'Tracking');
   change(find('[name=skill]'),'Perception');
   check(alternatePicker.value===unassigned.id,'the selected player survives skill changes');
   await promptData.callback([holder]);
   const chosenCard = created.flags['pneuma-combattools'].manualRoll;
   check(chosenCard.rows[1].user===unassigned.id && chosenCard.rows[1].actor===synthetic.uuid,'the selected owner receives the shared actor roll');
   check(chosenCard.rows[1].actorName===synthetic.name && !created.content.includes(unassigned.name),'new card shows only the actor name');
   await criticalPrompt();window.criticalFormPreview=promptData.content;
  } finally {
   game.users=beforeUsers;game.user=beforeUser;game.actors=beforeActors;canvas.scene=beforeScene;window.fromUuid=beforeResolve;
  }
 });
 for(const theme of ['light','dark']) {
  const result=await page.evaluate(theme=>{
   const ink=theme==='dark'?'#eee':'#222',surface=theme==='dark'?'#24282d':'#dedede';
   document.body.innerHTML='';document.body.style.background=theme==='dark'?'#14171a':'#eee';document.body.style.color=ink;
   const samples=[['General Roll',customFormPreview,380],['Damage',damageFormPreview,380],['Critical Injury',criticalFormPreview,380],['Group Check',groupFormPreview,520],['Skill / STAT',skillListPreview,630],['Role Ability',roleListPreview,590]];
   return samples.map(([title,content,width])=>{
    const app=document.createElement('section');app.className='window-app pneuma-roll-dialog';app.style.cssText='width:'+width+'px;max-width:calc(100vw - 24px);box-sizing:border-box;margin:12px 0;background:'+surface+';--cpr-text-normal:'+ink+';--cpr-background-window:'+surface+';--color-border-highlight:#a84048';
    app.innerHTML='<header class="window-header" style="padding:6px 10px"><strong>'+title+'</strong></header><div class="window-content"><div class="dialog-content">'+content+'</div><div class="form-footer"><button class="default">Roll</button></div></div>';document.body.append(app);
    const footer=app.querySelector('.form-footer button');return {title,fits:app.scrollWidth<=app.clientWidth,footerHeight:footer.getBoundingClientRect().height,fieldHeight:app.querySelector('select,input:not([type=checkbox]):not([type=radio])')?.getBoundingClientRect().height??32};
   });
  },theme);
  assert.ok(result.every(row=>row.fits),'Roll dialogs fit the viewport in '+theme+': '+JSON.stringify(result));
  assert.ok(result.every(row=>row.footerHeight>=34),'Consistent footer buttons in '+theme);
  await page.screenshot({path:process.env.TEMP+'/pct-roll-dialogs-'+theme+'.png',fullPage:true});
 }
 console.log('Roll dialog polish checked: six forms in light/dark native-style windows, viewport fit and consistent buttons.');

 for (const height of [900, 480]) {
  await page.setViewportSize({width:620,height});
  const layout = await page.evaluate(() => {
   document.body.innerHTML = '';
   const app = document.createElement('section');
   app.className = 'window-app pneuma-combat-dialog pneuma-roll-dialog pneuma-group-check-dialog';
   app.style.cssText = 'width:520px;display:flex;flex-direction:column;--cpr-text-normal:#222;--cpr-background-window:#eee';
   app.innerHTML = '<header class="window-header">Request group check</header><div class="window-content"><form class="dialog-form dialog-sheet"><div class="dialog-content">'
    +groupFormPreview.replace(/^<form[^>]*>|<\/form>$/g,'')+'</div><div class="form-footer"><button>Request rolls</button></div></form></div>';
   document.body.append(app);
   const form = app.querySelector('form');
   const list = form.querySelector('.pneuma-group-list');
   const body = list.querySelector('tbody');
   const sample = body.querySelector('tr:not([hidden])');
   body.replaceChildren(...Array.from({length:15}, () => sample.cloneNode(true)));
   const bounds = element => element.getBoundingClientRect();
   const [options, filters, actors] = form.querySelector(".pneuma-manual-form").children;
   const skill = options.querySelector('[name=skill]');
   const favorites = options.querySelector('.pneuma-group-favorites');
   const dv = options.querySelector('[name=dv]');
   const hide = options.querySelector('[name=hideDV]');
   const visibleBottom = bounds(list).top + list.clientHeight;
   const fullRows = [...body.rows].filter(row=>bounds(row).bottom<=visibleBottom+1).length;
   const fits = [app, app.querySelector('.window-content'), app.querySelector('.dialog-content')].every(node=>node.scrollHeight<=node.clientHeight+1);
   const sameFilterLine = new Set([...filters.querySelectorAll('input')].map(input=>bounds(input).top)).size===1;
   const footer = bounds(app.querySelector('.form-footer button'));
   const ordered = bounds(options).bottom <= bounds(filters).top && bounds(filters).bottom <= bounds(actors).top
    && bounds(skill).right < bounds(favorites).left && bounds(skill).bottom <= bounds(dv).top
    && bounds(dv).bottom <= bounds(hide).top && hide.parentElement.textContent.trim()==='Hide DV from players';
   list.scrollTop = list.scrollHeight;
   return {fullRows, fits, ordered, sameFilterLine, listScroll:list.scrollTop, footerVisible:footer.bottom<=window.innerHeight};
  });
  assert.ok(layout.fits && layout.ordered && layout.sameFilterLine && layout.footerVisible && layout.listScroll>0, JSON.stringify({height,...layout}));
  if (height===900) assert.equal(layout.fullRows,10,JSON.stringify(layout));
  else assert.ok(layout.fullRows>0 && layout.fullRows<10,JSON.stringify(layout));
 }
 console.log('Group check layout: Skill, DV and Hide DV left, four Favorites right, and only the ten-row roster scrolls.');

} finally {await browser.close()}
