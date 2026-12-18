import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const {chromium}=await import(process.env.PNEUMA_PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({channel:'msedge',headless:true});
try {
 const page=await browser.newPage({viewport:{width:800,height:900}});
 await page.route('http://controls.test/**',async route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><html><body></body></html>'});
  if(!path.startsWith('/scripts/'))return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18"><path fill="white" d="M2 2h14v14H2z"/></svg>'});
  const root=resolve('dist'),file=resolve(root,'.'+path);assert.ok(file.startsWith(root));
  return route.fulfill({contentType:'text/javascript',body:await readFile(file)});
 });
 await page.goto('http://controls.test/');
 await page.addStyleTag({content:await readFile('dist/styles/pneuma-combattools.css','utf8')});
 if(process.env.PNEUMA_NATIVE_CSS)await page.addStyleTag({path:process.env.PNEUMA_NATIVE_CSS});
 await page.evaluate(async()=>{

  window.FormApplication=class {};
  window.foundry={applications:{api:{ApplicationV2:class {},HandlebarsApplicationMixin:base=>base}},utils:{getProperty:(o,p)=>p.split('.').reduce((v,k)=>v?.[k],o)}};
  window.CONFIG={statusEffects:[]};window.canvas={};
  let render;
  window.Hooks={on(name,callback){if(name==='renderChatInput')render=callback;},once(){}};
  window.game={user:{isGM:true},keybindings:{register(){}},settings:{register(){},get:()=>true}};
  const {registerManualRolls}=await import('/scripts/manual-rolls.js');
  registerManualRolls();
  document.body.innerHTML='<div class="chat-sidebar"></div><div id="chat-notifications" class="flexcol"><div id="chat-controls"><div id="roll-privacy" class="split-button vertical"></div></div></div>';
  const controls=document.querySelector('#chat-controls');
  for(const compact of [true,false,true]){
   document.querySelector(compact?'#chat-notifications':'.chat-sidebar').append(controls);
   render(null,{'#chat-controls':controls});
   const dice=controls.querySelector('[data-pneuma-manual-rolls]').getBoundingClientRect();
   const group=controls.querySelector('[data-pneuma-group-check]').getBoundingClientRect();
   if(controls.querySelectorAll('button').length!==2)throw Error('Duplicate chat buttons');
   if(compact ? group.top<dice.bottom || Math.abs(group.left+group.width/2-dice.left-dice.width/2)>1 : group.left<dice.right)
    throw Error('Incorrect chat button layout, compact='+compact);
  }
 });
 console.log('Chat toolbar passed compact, embedded and compact again.');
 await page.evaluate(async()=>{
  const {openManualRolls,bindManualCard,handleManualRequest}=await import('/scripts/manual-rolls.js');
  const check=(condition,label)=>{if(!condition)throw Error(label);};
  const moduleId='pneuma-combattools';
  const actor={name:'Test target',uuid:'Actor.test',isOwner:true,testUserPermission:()=>true};
  const token={name:'Target',actor,uuid:'Scene.one.Token.test',parent:{id:'one'}};
  window.canvas={tokens:{controlled:[{actor,document:token}]}};
  window.fromUuid=async uuid=>uuid===token.uuid?token:null;
  const gm={id:'gm',isGM:true,active:true};
  Object.assign(game,{user:gm,users:Object.assign([gm],{activeGM:gm,get:id=>id===gm.id?gm:undefined}),messages:new Map(),
   modules:new Map(),i18n:{localize:key=>key},settings:{get:(_,key)=>key==='rollMode'?'gmroll':false}});
  CONFIG.statusEffects=[{id:'prone',name:'Prone'}];
  let count=0;
  Object.assign(foundry.utils,{deepClone:data=>structuredClone(data),randomID:()=>String(++count)});
  let message,error;
  window.ui={notifications:{error:reason=>{error=reason;}}};
  window.ChatMessage={getSpeaker:()=>({}),applyRollMode:(msg,mode)=>{msg.mode=mode;},create:async data=>{
    message={...data,id:'message',visible:true,whisper:['gm'],async update(changes){
     for(const [path,value] of Object.entries(changes)){
      const parts=path.split('.'),key=parts.pop();
      parts.reduce((obj,key)=>obj[key]??={},this)[key]=value;
     }
    }};
    game.messages.set(message.id,message);return message;
  }};
  foundry.applications.api.DialogV2={prompt:async config=>{
   const element=document.createElement('div');
   element.innerHTML='<form class="dialog-form">'+config.content+'</form>';
   config.render(null,{element});
   const form=element.querySelector('form');
   if(form.elements.dice){
    const {dice,armor,halfArmor,modifier,location,critical}=form.elements;
    const select=value=>{dice.value=value;dice.dispatchEvent(new Event('change'));};
    check(dice.value==='3'&&dice.options[0].text==='0d6 (effects only)','3d6 default and effects-only option');
    modifier.value='7';location.value='head';armor.checked=false;
    select('0');
    check([armor,halfArmor,modifier,location,critical].every(field=>field.disabled),'damage settings disabled');
    select('8');
    check(!modifier.disabled&&modifier.value==='7'&&!armor.disabled&&halfArmor.disabled&&location.value==='head'&&!critical.disabled,'restored damage settings');
    select('0');form.elements.title.value='Knockdown';
   } else form.querySelector('[value="prone"]').checked=true;
   config.ok.callback(null,null,{element});
  }};
  const wait=async done=>{
   for(let n=0;n<30&&!error&&!done();n++)await new Promise(resolve=>setTimeout(resolve,5));
   check(!error&&done(),error||'manual damage action timed out');
  };
  openManualRolls();document.querySelector('[data-roll-choice="damage"]').click();
  await wait(()=>!!message);
  const flags=message.flags[moduleId],card=()=>flags.manualRoll.damage;
  check(message.mode==='gmroll'&&flags.manualRoll.title==='Knockdown'&&card().effectsOnly&&!card().result,'no dice result, title and roll mode preserved');
  const host=document.createElement('div');document.body.append(host);
  const render=()=>{host.innerHTML=message.content;bindManualCard(message,host);};
  render();
  check(!host.querySelector('.pneuma-armor-controls,.pneuma-apply-critical,[data-pneuma-control="roll-critical-injury"]'),'no armor or injury controls');
  check(host.querySelector('.pneuma-apply-damage').disabled,'empty card cannot be applied');
  const apply=()=>handleManualRequest({message:message.id,user:gm.id,request:{action:'damage',target:token.uuid,damage:{action:'damageApply',applicationId:'empty'}}});
  await apply().then(()=>{throw Error('Empty card applied');},e=>check(e.message.includes('at least one effect'),e.message));
  check(!card().effectsLocked,'empty attempt leaves picker editable');
  host.querySelector('.pneuma-damage-status-slot').click();
  await wait(()=>card().statusEffects?.[0]==='prone');
  render();
  host.querySelector('.pneuma-apply-damage').dispatchEvent(new MouseEvent('click',{shiftKey:true}));
  await wait(()=>card().status==='applied');
  const attached=Object.values(flags.attachedEffects);
  check(attached.length===1&&attached[0].effect.statusId==='prone'&&attached[0].effect.targetToken===token.uuid,'effect attached to the selected target');
  render();
  check(host.querySelector('.pneuma-damage-status-locked')&&host.textContent.includes('Target')&&!card().applications,'effect selection locks and target is recorded without a damage receipt');
 });
 console.log('Manual 0d6 effects-only dialog, card and application passed.');
}finally{await browser.close();}
