import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PNEUMA_PLAYWRIGHT_MODULE);
const browser=await chromium.launch({channel:'msedge',headless:true});
try {
 const page=await browser.newPage({viewport:{width:900,height:700}});
 page.on('pageerror',error=>{throw error;});
 // Document hooks coalesce rendering into the next animation frame.
 const evaluate=page.evaluate.bind(page);
 page.evaluate=async (...args)=>{const result=await evaluate(...args);await evaluate(()=>new Promise(requestAnimationFrame));return result;};
 await page.setContent('<style>body{margin:0}#hud{position:absolute;inset:0;pointer-events:none;transform-origin:0 0;--control-bg-color:#203040;--control-border-color:#456789;--control-icon-color:#eef0ee}.ui-control{--control-size:32px;box-sizing:border-box;width:var(--control-size);height:var(--control-size);background:var(--control-bg-color);border:1px solid var(--control-border-color);color:var(--control-icon-color);border-radius:3px}</style><div id="hud"></div>');
 await page.addStyleTag({content:await readFile('dist/styles/pneuma-combattools.css','utf8')});
 await page.addScriptTag({content:await readFile(process.env.PNEUMA_PIXI_SOURCE,'utf8')});
 await page.evaluate(()=>{
  const app=new PIXI.Application({width:900,height:700,backgroundColor:0x777777});document.body.prepend(app.view);
  app.stage.eventMode='static';app.stage.hitArea=new PIXI.Rectangle(0,0,900,700);
  const layer=new PIXI.Container();layer.eventMode='static';app.stage.addChild(layer);
  const token=new PIXI.Container();token.eventMode='static';token.interactiveChildren=false;token.hitArea=new PIXI.Rectangle(0,0,100,100);token.position.set(400,300);layer.addChild(token);
  token.addChild(new PIXI.Graphics().beginFill(0x224466).drawRect(0,0,100,100).endFill());
  const nativeArrow=new PIXI.Text('↶');nativeArrow.eventMode='static';nativeArrow.position.set(105,-30);token.addChild(nativeArrow);
  app.renderer.render(app.stage);const boundary=new PIXI.EventBoundary(app.stage);
  window.oldArrowReachable=boundary.hitTest(510,280)===nativeArrow;
  token.removeChild(nativeArrow);nativeArrow.destroy();
  window.hooks={};window.Hooks={on:(n,f)=>(hooks[n]??=[]).push(f),once(){}};
  window.foundry={utils:{getProperty:(o,p)=>p.split('.').reduce((v,k)=>v?.[k],o)}};
  const scene={id:'scene',grid:{distance:2,units:'m'},tokens:[],flags:{}};
  const participant={id:'p',tokenId:'t'};const combat={id:'c',scene,active:true,started:true,round:1,turn:0,turns:[participant],combatants:[participant]};
  const record={combat:'c',turn:'p:1',start:{x:100,y:200,elevation:5},onFoot:6,resetAt:0,budgetExempt:0,resetExempt:0};
  const doc={id:'t',uuid:'Scene.scene.Token.t',parent:scene,x:400,y:300,elevation:5,flags:{'pneuma-combattools':{movement:record}}};
  // This HUD fixture applies positions immediately; animation/source divergence is covered in movement.test.mjs.
  Object.defineProperty(doc,'_source',{get:()=>({x:doc.x,y:doc.y,elevation:doc.elevation})});
  token.id=doc.id;token.document=doc;token.actor={uuid:"Actor.mover",effects:[],system:{derivedStats:{walk:{value:12}}}};doc.actor=token.actor;token.w=100;token.h=100;token.isOwner=true;token.isPreview=false;
  token.tooltip={text:'',style:{}};token.getCenterPoint=p=>({x:p.x+50,y:p.y+50});token.checkCollision=()=>false;doc.object=token;
  window.movementEnabled=true;window.movementSetting=undefined;window.writes=[];doc.update=async(data,options)=>{
   writes.push({data,options});if(window.rejectNext){window.rejectNext=false;throw Error('Update rejected');}
   for(const fn of hooks.preUpdateToken)if(fn(doc,data,options)===false)return;
   for(const [key,value]of Object.entries(data)){if(key==='flags.pneuma-combattools.movement')doc.flags['pneuma-combattools'].movement=value;else doc[key]=value;}
   token.position.set(doc.x,doc.y);for(const fn of hooks.updateToken)fn(doc);return doc;
  };
  doc.movementHistory=[{cost:6}];doc.clearMovementHistory=async()=>{
   doc.movementHistory=[];for(const fn of hooks.recordToken)fn(doc);
  };
  scene.tokens.push(doc);window.token=token;window.doc=doc;window.app=app;
  window.canvas={app,stage:app.stage,activeLayer:layer,tokens:layer,hud:{element:[document.getElementById('hud')]},grid:{type:1,size:100,measurePath:([a,b])=>({cost:Math.hypot(b.x-a.x,b.y-a.y)/50})},scene};layer.placeables=[token];
  window.CONST={GRID_TYPES:{SQUARE:1}};window.ui={notifications:{error:text=>window.error=text,warn:text=>window.error=text}};
  window.game={combat,combats:Object.assign(new Map([['c',combat]]),{find(fn){return [...this.values()].find(fn);}}),user:{id:'gm',isGM:true},users:[{id:'gm',active:true,isGM:true}],settings:{register:(_module,key,config)=>{if(key==='movementTracking')window.movementSetting=config;},get:(_module,key)=>key==="hudScale"?1:window.movementEnabled}};
 });
 const rules=await readFile('dist/scripts/encounter.js','utf8')+'\n'+(await readFile('dist/scripts/combat-bar-state.js','utf8')).replace(/^import .*;\s*/gm,'').replace('const MODULE = '+JSON.stringify('pneuma-combattools')+';','')+'\n'+await readFile('dist/scripts/movement-rules.js','utf8');
 const movement=await readFile('dist/scripts/update-path.js','utf8')+'\n'+await readFile('dist/scripts/status-catalog.js','utf8')+'\n'+(await readFile('dist/scripts/prone.js','utf8')).replace(/^import .*;\s*/gm,'')+'\n'+(await readFile('dist/scripts/movement.js','utf8')).replace(/^import .*;\s*/gm,'');
 await page.addScriptTag({type:'module',content:rules+'\nconst electedGM=()=>game.users.find(user=>user.active&&user.isGM);const grappleFor=()=>undefined;\n'+movement+'\nregisterMovement();hooks.refreshToken.forEach(fn=>fn(token));'});
 const controls=page.locator('.pneuma-movement-hud'),reset=page.getByRole('button',{name:'Reset',exact:true});
 const counter=controls.locator('output');
 const run=controls.locator('.pneuma-movement-run');
 await reset.waitFor();assert.equal(await page.evaluate(()=>oldArrowReachable),false,'Original token-child arrow must reproduce the missed hit');
 assert.deepEqual(await page.evaluate(()=>({name:movementSetting.name,scope:movementSetting.scope,default:movementSetting.default})),{name:'Enable movement counters',scope:'world',default:true});
 await page.evaluate(()=>{movementEnabled=false;movementSetting.onChange();});assert.equal(await page.locator('.pneuma-movement-hud').count(),0);
 await page.evaluate(()=>{movementEnabled=true;movementSetting.onChange();});
 assert.equal(await counter.count(),1,'The token has one overhead MOVE readout');
 assert.equal(await counter.textContent(),'3 / 6');
 const counterBox=await counter.boundingBox();
 assert.ok(counterBox.y+counterBox.height<300,'The MOVE readout sits above the token');
 assert.equal(counterBox.height,22,'The box is smaller than the native default control size');
 assert.equal(await counter.evaluate(element=>getComputedStyle(element).backgroundColor),'rgb(32, 48, 64)');
 await page.evaluate(()=>{
  window.netBudget={text:'NET Actions 2 / 3',description:'NET Actions · 2/3 remaining',blocked:false,empty:false};
  game.modules=new Map([['pneuma-nettools',{active:true,api:{
   getNetActionReadout:document=>document===doc?netBudget:undefined,
   getCombatContext:()=>({combatId:game.combat.id}),
  }}]]);
  hooks.updateScene.forEach(fn=>fn(canvas.scene,{'flags.pneuma-nettools.run':{}}));
 });
 assert.equal(await counter.textContent(),'NET Actions 2 / 3');
 assert.equal(await reset.isVisible(),false);
 assert.equal(await page.evaluate(()=>canvas.tokens.children.find(child=>child.name==='pneuma-movement').visible),false);
 const netBox=await counter.boundingBox();
 assert.equal(netBox.y,counterBox.y,'NET Actions uses the MOVE height');
 assert.equal(netBox.x+netBox.width/2,counterBox.x+counterBox.width/2,'NET Actions uses the MOVE center');
 await page.evaluate(()=>{
  netBudget={text:'NET Actions 1 / 3',description:'One action remaining',blocked:false,empty:false};
  hooks.updateCombatant.forEach(fn=>fn({parent:game.combat,token:{parent:{id:'meatspace'}}},{'flags.pneuma-nettools.actions':{}}));
 });
 assert.equal(await counter.textContent(),'NET Actions 1 / 3','Linked meatspace budget updates refresh the NetSpace readout');
 await page.evaluate(()=>{
  movementEnabled=false;movementSetting.onChange();
  netBudget={...netBudget,blocked:true};
  hooks.updateToken.forEach(fn=>fn(doc,{'flags.pneuma-nettools.iceEngagement.pending':{}}));
 });
 assert.equal(await controls.locator('output').textContent(),'NET Actions 1 / 3','NET Actions remains visible with physical MOVE tracking off');
 assert.equal(await controls.evaluate(element=>element.classList.contains('pneuma-move-running')),true,'Pending ICE updates reach the runner counter');
 await page.evaluate(()=>{netBudget={...netBudget,docked:true};hooks.updateToken.forEach(fn=>fn(doc,{'flags.pneuma-nettools.iceEngagement.pending':{}}));});
 await controls.waitFor({state:'detached'});
 await page.evaluate(()=>{movementEnabled=true;game.modules.clear();hooks.updateScene.forEach(fn=>fn(canvas.scene,{'flags.-=pneuma-nettools':null}));});
 assert.equal(await counter.textContent(),'3 / 6');
 assert.equal(await reset.textContent(),'Reset');
 assert.equal(await run.textContent(),'');
 const runBox=await run.boundingBox();
 const resetBox=await reset.boundingBox();
 assert.ok(resetBox.y>=counterBox.y+counterBox.height && runBox.x>=resetBox.x+resetBox.width);
 await page.evaluate(()=>{doc.flags['pneuma-combattools'].movement.onFoot=14;hooks.refreshToken.forEach(fn=>fn(token));});
 assert.equal(await counter.textContent(),'7 / 6');
 assert.equal(await run.textContent(),'Run');
 assert.deepEqual(await counter.boundingBox(),counterBox,'The Run slot does not shift the count box');
 assert.deepEqual(await reset.boundingBox(),resetBox,'The Run slot does not shift Reset');
 await page.evaluate(()=>{doc.flags['pneuma-combattools'].movement.onFoot=6;hooks.refreshToken.forEach(fn=>fn(token));});
 await page.evaluate(()=>{token.actor.effects=[{statuses:new Set(['prone'])}];hooks.createActiveEffect.forEach(fn=>fn({parent:token.actor}));});
 assert.equal(await reset.isVisible(),false);
 await page.evaluate(async()=>{game.user.isGM=false;token.actor.hasPlayerOwner=true;await doc.update({x:500},{});});
 assert.equal(await page.evaluate(()=>doc.x),400);
 await page.evaluate(()=>{game.user.isGM=true;token.actor.effects=[];hooks.deleteActiveEffect.forEach(fn=>fn({parent:token.actor}));writes.length=0;});
 assert.equal(await reset.isVisible(),true);
 // Inspect rendered bounds before the deferred redraw: animation must never carry the origin along.
 assert.deepEqual(await page.evaluate(()=>{
  const marker=canvas.tokens.children.find(c=>c.name==='pneuma-movement');
  const bounds=()=>{const b=marker.getBounds();return [b.x,b.y,b.width,b.height];};
  const initial=bounds(),samples=[];
  for(let x=410;x<=700;x+=10){token.x=x;hooks.refreshToken.forEach(fn=>fn(token));samples.push(JSON.stringify(bounds())===JSON.stringify(initial));}
  token.position.set(400,300);
  app.stage.position.set(30,20);app.stage.scale.set(1.2);
  const zoomed=bounds();app.stage.position.set(0,0);app.stage.scale.set(1);
  return {fixed:samples.every(Boolean),panZoom:Math.abs(zoomed[0]-(initial[0]*1.2+30))<0.01&&Math.abs(zoomed[1]-(initial[1]*1.2+20))<0.01,interactive:marker.eventMode};
 }),{fixed:true,panZoom:true,interactive:'none'});
 // Drag previews rely on Foundry's ruler and reuse the original token's marker.
 await page.evaluate(()=>{
  const preview=new PIXI.Container();
  Object.assign(preview,{document:{...doc,x:600,y:400},actor:token.actor,w:100,h:100,isOwner:true,isPreview:true,_original:token,tooltip:token.tooltip,getCenterPoint:token.getCenterPoint,checkCollision:()=>false});
  preview.position.set(600,400);canvas.tokens.addChild(preview);window.preview=preview;
  hooks.refreshToken.forEach(fn=>fn(preview));
 });
 assert.equal(await page.evaluate(()=>canvas.tokens.children.filter(c=>c.name==='pneuma-movement').length),1);
 await page.evaluate(()=>{hooks.destroyToken.forEach(fn=>fn(preview));preview.destroy();});
 assert.equal(await page.evaluate(()=>canvas.tokens.children.filter(c=>c.name==='pneuma-movement').length),1);
 const initialResetBox=await reset.boundingBox();
 await reset.click();
 await page.waitForFunction(()=>doc.x===100&&doc.y===200&&doc.flags['pneuma-combattools'].movement.onFoot===0&&doc.movementHistory.length===0
   &&!canvas.tokens.children.find(c=>c.name==='pneuma-movement').visible);
 assert.equal(await reset.isVisible(),true);
 assert.equal(await page.evaluate(()=>writes.length),1);
 assert.equal(await counter.textContent(),'0 / 6');
 assert.equal(await page.evaluate(()=>writes[0].options.pneumaMoveDelta),-6);
 // Reset remains clickable and the same screen size as the canvas zooms.
 await page.evaluate(()=>{doc.x=400;token.x=400;doc.flags['pneuma-combattools'].movement.onFoot=4;doc.flags['pneuma-combattools'].movement.hidden=false;app.stage.scale.set(2.4);document.getElementById('hud').style.transform='translate(-260px,-100px) scale(2.4)';hooks.refreshToken.forEach(fn=>fn(token));});
 const zoomed=await reset.boundingBox();assert.ok(Math.abs(zoomed.height-initialResetBox.height)<0.5);assert.ok(Math.abs(zoomed.width-initialResetBox.width)<0.5);
 await reset.click();await page.waitForFunction(()=>doc.x===100&&doc.flags['pneuma-combattools'].movement.onFoot===0);
 await page.evaluate(async()=>{await doc.update({x:200},{});});
 await page.evaluate(()=>{rejectNext=true;});await reset.click();await page.waitForFunction(()=>window.error?.includes('Update rejected'));assert.equal(await reset.isEnabled(),true);
 await page.evaluate(()=>{token.isOwner=false;hooks.refreshToken.forEach(fn=>fn(token));});assert.equal(await reset.isVisible(),false);
 await page.evaluate(()=>{game.user={id:'viewer',isGM:false};token.actor.uuid='Actor.pc';token.actor.hasPlayerOwner=true;hooks.refreshToken.forEach(fn=>fn(token));});
 assert.equal(await reset.isVisible(),false,'Only owners can reset');
 await page.evaluate(()=>{token.actor.hasPlayerOwner=false;hooks.updateActor.forEach(fn=>fn(token.actor));});
 await page.evaluate(()=>{game.user.isGM=true;hooks.updateUser.forEach(fn=>fn(game.user));});
 await page.evaluate(()=>{game.user.isGM=false;token.actor.hasPlayerOwner=true;token.isOwner=true;hooks.updateActor.forEach(fn=>fn(token.actor));});
 assert.equal(await reset.isVisible(),true,'Owner retains reset');
 assert.equal(await page.evaluate(()=>{const marker=canvas.tokens.children.find(c=>c.name==='pneuma-movement');token.visible=false;hooks.refreshToken.forEach(fn=>fn(token));return marker.visible;}),false,'Visibility updates synchronously before queued drawing');
 assert.equal(await page.locator('.pneuma-movement-hud').count(),0,'Invisible tokens never reveal counters');
 await page.evaluate(()=>{token.visible=true;hooks.refreshToken.forEach(fn=>fn(token));});
 // Only the current turn and GM selection may reveal a counter. Tracking remains intact while hidden.
 await page.evaluate(()=>{
  const other=new PIXI.Container(),otherDoc={id:'other',uuid:'Scene.scene.Token.other',parent:canvas.scene,x:600,y:400,elevation:0,movementHistory:[],
   _source:{x:600,y:400,elevation:0},flags:{'pneuma-combattools':{movement:{combat:'c',turn:'q:0',start:{x:500,y:400,elevation:0},spent:5}}}};
  Object.assign(other,{id:otherDoc.id,document:otherDoc,actor:{...token.actor,uuid:'Actor.other'},w:100,h:100,isOwner:true,isPreview:false,controlled:false,tooltip:token.tooltip,
   getCenterPoint:token.getCenterPoint,checkCollision:()=>false});otherDoc.actor=other.actor;otherDoc.object=other;other.position.set(600,400);
  canvas.tokens.addChild(other);canvas.tokens.placeables.push(other);canvas.scene.tokens.push(otherDoc);window.other=other;
  const q={id:'q',tokenId:'other'};game.combat.turns.push(q);game.combat.combatants.push(q);
  hooks.canvasReady.forEach(fn=>fn());
 });
 assert.equal(await controls.count(),1,'Unselected off-turn token with saved movement stays hidden');
 await page.evaluate(()=>{other.controlled=true;hooks.controlToken.forEach(fn=>fn(other,true));});
 assert.equal(await controls.count(),1,'Player selection never reveals an off-turn controls');
 await page.evaluate(()=>{game.user.isGM=true;hooks.updateUser.forEach(fn=>fn(game.user));});
 assert.equal(await controls.count(),2,'GM selection shows the off-turn token alongside the current-turn token');
 await page.evaluate(()=>{other.controlled=false;hooks.controlToken.forEach(fn=>fn(other,false));});
 assert.equal(await controls.count(),1,'GM deselection removes its off-turn controls');
 await page.evaluate(()=>{game.user.isGM=false;token.controlled=true;game.combat.turn=1;hooks.updateCombat.forEach(fn=>fn(game.combat,{turn:1}));});
 assert.equal(await controls.count(),1,'Turn advance removes the previous controls despite player selection');
 assert.equal(await page.evaluate(()=>doc.flags['pneuma-combattools'].movement.onFoot),2,'Hidden counters retain tracking');
 await page.evaluate(()=>{game.user.isGM=true;hooks.updateUser.forEach(fn=>fn(game.user));});
 assert.equal(await controls.count(),2,'GM selection retains the previous-turn counter');
 await page.evaluate(()=>{token.controlled=false;hooks.controlToken.forEach(fn=>fn(token,false));});
 assert.equal(await controls.count(),1);
 await page.evaluate(()=>{game.combat.started=false;hooks.updateCombat.forEach(fn=>fn(game.combat,{round:0}));});
 assert.equal(await controls.count(),0,'Ending combat removes all movement controls');
 await page.evaluate(()=>{
  game.combat.started=true;game.combat.turn=0;game.combat.turns.pop();game.combat.combatants.pop();canvas.tokens.placeables.pop();canvas.scene.tokens.pop();
  hooks.destroyToken.forEach(fn=>fn(other));other.destroy();game.user.isGM=false;hooks.updateCombat.forEach(fn=>fn(game.combat,{turn:0}));
 });
 await page.evaluate(()=>hooks.destroyToken.forEach(fn=>fn(token)));assert.equal(await page.locator('.pneuma-movement-hud').count(),0);
 assert.equal(await page.evaluate(()=>canvas.tokens.children.some(c=>c.name==='pneuma-movement')),false);
 await page.evaluate(()=>hooks.refreshToken.forEach(fn=>fn(token)));
 await page.evaluate(()=>hooks.canvasTearDown.forEach(fn=>fn()));
 assert.equal(await page.evaluate(()=>canvas.tokens.children.some(c=>c.name==='pneuma-movement')),false,'Scene teardown removes detached markers');
 console.log('Movement UI checks passed: turn and GM-selection visibility, Reset and native history clearing, pan and zoom, failed-update retry and cleanup.');
} finally {await browser.close();}
