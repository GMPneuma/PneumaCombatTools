import {mockUsers} from "./users-fixture.mjs";
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {barCombat,barEntries,canEndTurn,movementMode,movementBlocked,registerBarMovement} from '../dist/scripts/combat-bar-state.js';

const getProperty=(object,key)=>key.split('.').reduce((o,k)=>o?.[k],object);
const collection=items=>Object.assign(items,{get(id){return this.find(item=>item.id===id);}});
test('movement warnings have a shared five-second cooldown per reason while every move remains blocked',()=>{
 const f=fixture();registerBarMovement(()=>{});f.settings.combatBarMovement='combat';f.combat.combatant=undefined;
 const original=Date.now;let now=10000;Date.now=()=>now;
 try{
  const block=doc=>f.hooks.preUpdateToken[0](doc,{x:99},{},'p');
  assert.equal(block(f.token.document),false);assert.equal(block({...f.token.document,uuid:'other'}),false);assert.equal(f.warnings.length,1);
  now+=4999;assert.equal(block(f.token.document),false);assert.equal(f.warnings.length,1);
  now++;assert.equal(block(f.token.document),false);assert.equal(f.warnings.length,2);
  f.settings.combatBarMovement='none';assert.equal(block(f.token.document),false);assert.match(f.warnings.at(-1),/paused/);
  assert.equal(block(f.token.document),false);assert.equal(f.warnings.length,3);
 }finally{Date.now=original;}
});
function fixture(){
 const gm={id:'gm',active:true,isGM:true},player={id:'p',active:true,isGM:false},offline={id:'off',active:false,isGM:false};
 const scene={id:'scene'};
 const actor={id:'a',name:'Actor',img:'actor-art.webp',testUserPermission:u=>u.id==='p'};
 player.character=actor;
 const token={id:'t',name:'Token Name',actor,isOwner:true,isVisible:true,isPreview:false,controlled:false};
 token.document={id:'t',uuid:'Scene.scene.Token.t',parent:scene,hidden:false,_source:{x:10,y:20,elevation:0},object:token};
 const participant={id:'c1',name:'Combat Name',actor,token:token.document,sceneId:'scene',visible:true,hidden:false,isDefeated:false,players:[player]};
 const combat={id:'fight',active:true,started:true,scene,round:1,turn:0,turns:[participant],combatant:participant,flags:{},canUserModify:()=>true};
 const settings={combatBar:true,combatBarMovement:'default',combatBarDefaultMovement:'default'};
 const hooks={},configs={},warnings=[];
 globalThis.canvas={ready:true,scene,tokens:{placeables:[token]}};
 const writes=[];
 globalThis.game={user:player,users:mockUsers(collection([gm,player,offline])),combats:collection([combat]),settings:{get:(_m,k)=>settings[k],register:(_m,k,v)=>configs[k]=v,set:async(_m,k,v)=>{writes.push([k,v]);settings[k]=v;}}};
 globalThis.foundry={utils:{getProperty}};
 globalThis.Hooks={on:(h,fn)=>(hooks[h]??=[]).push(fn)};
 globalThis.ui={notifications:{warn:message=>warnings.push(message)}};
 return {gm,player,offline,scene,actor,token,participant,combat,settings,hooks,configs,warnings,writes};
}

test('combat rows use actor portraits and exactly the native tracker visibility',()=>{
 const f=fixture();assert.equal(barEntries()[0].img,'actor-art.webp');assert.equal(barEntries()[0].name,'Combat Name');
 f.participant.hidden=true;f.participant.visible=false;assert.deepEqual(barEntries(),[]);
 game.user=f.gm;f.participant.visible=true;assert.equal(barEntries()[0].hidden,true);
 game.user=f.player;f.participant.hidden=false;f.participant.visible=false;assert.deepEqual(barEntries(),[]);
});

test('artwork preference and unlinked override use the placed token without changing names',()=>{
 const f=fixture(),doc=f.token.document;
 doc.texture={src:'placed.webp'};doc.actorLink=false;
 assert.equal(barEntries()[0].img,'actor-art.webp');
 f.settings.combatBarArtwork='actor';f.settings.combatBarUnlinkedTokenArt=true;
 assert.equal(barEntries()[0].img,'placed.webp');
 doc.actorLink=true;
 assert.equal(barEntries()[0].img,'actor-art.webp');
 f.settings.combatBarArtwork='token';
 assert.equal(barEntries()[0].img,'placed.webp');
 assert.equal(barEntries()[0].name,'Combat Name');
 assert.equal(barEntries()[0].fallbackImg,'actor-art.webp');
 doc.texture.src=null;
 assert.equal(barEntries()[0].img,'actor-art.webp');
 f.settings.combatBarArtwork='actor';f.actor.img='icons/svg/mystery-man.svg';
 doc.texture.src='alternate.webp';
 assert.equal(barEntries()[0].img,'alternate.webp');
});

test('shared image paths retain the document only when token art is selected',()=>{
 const f=fixture(),doc=f.token.document;
 doc.texture={src:f.actor.img};doc.actorLink=false;
 f.settings.combatBarArtwork='actor';
 assert.equal(barEntries()[0].artworkToken,undefined);
 f.settings.combatBarUnlinkedTokenArt=true;
 assert.equal(barEntries()[0].artworkToken,doc);
 doc.actorLink=true;
 assert.equal(barEntries()[0].artworkToken,undefined);
 f.settings.combatBarArtwork='token';
 assert.equal(barEntries()[0].artworkToken,doc);
 f.combat.started=false;
 assert.equal(barEntries()[0].artworkToken,doc);
 doc.hidden=true;
 assert.equal(barEntries()[0].artworkToken,undefined);
});

test('outside combat only matching visible scene tokens supply player artwork',()=>{
 const f=fixture();f.combat.started=false;
 f.settings.combatBarArtwork='token';f.token.document.texture={src:'placed.webp'};
 assert.equal(barEntries()[0].img,'placed.webp');
 f.token.document.hidden=true;
 assert.equal(barEntries()[0].img,'actor-art.webp');
 canvas.tokens.placeables=[];
 assert.equal(barEntries()[0].img,'actor-art.webp');
});

test('containers never appear for players or GMs, inside or outside combat',()=>{
 const f=fixture();f.actor.type='container';f.token.document.actor=f.actor;
 for(const user of [f.player,f.gm]){
  game.user=user;
  f.combat.started=true;assert.deepEqual(barEntries(),[]);
  f.participant.actor=null;assert.deepEqual(barEntries(),[],'token actor fallback excludes containers');
  f.participant.actor=f.actor;
  f.combat.started=false;assert.deepEqual(barEntries(),[]);
 }
 f.actor.type='character';assert.equal(barEntries().length,1);
});
test('hidden or unseen scene tokens remain listed when native tracker permits them',()=>{
 const f=fixture();f.token.document.hidden=true;assert.equal(barEntries().length,1);
 f.token.document.hidden=false;f.token.isVisible=false;assert.equal(barEntries().length,1);
 game.user=f.gm;assert.equal(barEntries().length,1);
 game.user=f.player;f.participant.token=null;assert.equal(barEntries().length,1);assert.equal(barEntries()[0].token,undefined);
 f.participant.actor=null;assert.equal(barEntries()[0].img,'icons/svg/mystery-man.svg');
});
test('players see visible combatants owned by others, in native turn order',()=>{
 const f=fixture();const second={...f.participant,id:'c2',name:'Enemy',players:[]};
 f.token.isOwner=false;f.combat.turns=[second,f.participant];f.combat.combatant=second;
 assert.deepEqual(barEntries().map(e=>[e.name,e.active]),[['Enemy',true],['Combat Name',false]]);
});
test('outside combat uses assigned actors without requiring scene tokens',()=>{
 const f=fixture();f.combat.started=false;
 assert.equal(barEntries()[0].name,'Actor');game.user=f.gm;assert.equal(barEntries().length,1);
 f.player.active=false;assert.equal(barEntries().length,0);
 game.user=f.player;assert.equal(barEntries().length,1);
 f.token.isOwner=false;f.token.document.hidden=true;assert.equal(barEntries().length,1);assert.equal(barEntries()[0].token,undefined);
 canvas.tokens.placeables=[];assert.equal(barEntries()[0].actor,f.actor);
 f.player.character=undefined;assert.deepEqual(barEntries(),[]);
});
test('GM lists only online non-GM assigned actors and deduplicates shared characters',()=>{
 const f=fixture();f.combat.started=false;game.user=f.gm;canvas.tokens.placeables=[];
 f.gm.character={id:'gmActor'};f.offline.character={id:'offlineActor'};
 game.users.push({id:'second',isGM:false,active:true,character:f.actor},{id:'unassigned',isGM:false,active:true});
 assert.deepEqual(barEntries().map(e=>e.actor.id),['a']);
});
test('selected sidebar encounter cannot redirect the bar or movement of another scene',()=>{
 const f=fixture();game.combat={id:'preview'};
 assert.equal(barCombat(),f.combat);assert.equal(barCombat('elsewhere'),undefined);
 f.settings.combatBarMovement='none';
 const offscene={...f.token.document,parent:{id:'elsewhere'}};
 assert.equal(movementBlocked(offscene,{x:50},'p'),true);
 assert.equal(movementBlocked(f.token.document,{x:50},'p'),true);
 f.settings.combatBarMovement='free';assert.equal(movementBlocked(offscene,{x:50},'p'),false);
});
test('NET view follows only the active encounter on its linked meatspace scene',()=>{
 const f=fixture();
 f.scene.uuid='Scene.scene';
 const netScene={id:'net',uuid:'Scene.net'};
 canvas.scene=netScene;
 const local={...f.combat,id:'local',scene:netScene};
 game.combats.push(local);
 const context={meatspaceSceneUuid:f.scene.uuid,combatId:f.combat.id};
 const module={active:true,api:{getCombatContext:scene=>scene===netScene?context:undefined}};
 game.modules=new Map([['pneuma-nettools',module]]);
 game.combat=local;
 assert.equal(barCombat(),f.combat);
 assert.equal(barEntries()[0].token,undefined);
 assert.equal(canEndTurn(barCombat()),true);
 for (const id of [null,'deleted',local.id]) {
  context.combatId=id;
  assert.equal(barCombat(),undefined,'never substitutes another fight');
 }
 context.combatId=f.combat.id;
 f.combat.active=false; assert.equal(barCombat(),undefined);
 f.combat.active=true; f.combat.started=false; assert.equal(barCombat(),undefined);
 context.awaitingInitiative=true;
 assert.equal(barCombat(),f.combat,'show the roster before initiative completes');
 assert.equal(canEndTurn(barCombat()),false);
 f.combat.scene=null;
 f.participant.sceneId=f.scene.id;
 f.combat.combatants=[f.participant];
 assert.equal(barCombat(),f.combat,'unlinked encounters use their Meatspace combatant scene');
 f.combat.started=true;
 assert.equal(barCombat(),f.combat);
 module.active=false; assert.equal(barCombat(),local);
});
test('End Turn shows for the current actor owner even without Combat document update permission',()=>{
 const f=fixture();assert.equal(canEndTurn(f.combat),true);
 f.combat.canUserModify=()=>false;
 assert.equal(canEndTurn(f.combat),true);
 f.combat.turns=[f.participant,f.participant,f.participant];f.combat.turn=1;
 assert.equal(canEndTurn(f.combat),true);
 f.actor.testUserPermission=()=>false;assert.equal(canEndTurn(f.combat),false);
 game.user=f.gm;assert.equal(canEndTurn(f.combat),true);
 f.combat.started=false;assert.equal(canEndTurn(f.combat),false);
});
test('No Movement blocks position and elevation, while allowing GM and nonmovement edits',()=>{
 const f=fixture();f.settings.combatBarMovement='none';
 for(const change of [{x:0},{y:0},{elevation:5}]){assert.equal(movementBlocked(f.token.document,change,'p'),true);assert.equal(movementBlocked(f.token.document,change,'gm'),false);}
 for(const change of [{x:10,y:20,elevation:0},{rotation:90},{hidden:true}])assert.equal(movementBlocked(f.token.document,change,'p'),false);
 f.combat.started=false;f.settings.combatBarMovement='none';assert.equal(movementBlocked(f.token.document,{x:0},'p'),true);
});
test('Combat Move allows only the current token, not another token of the same actor or a noncombatant',()=>{
 const f=fixture();f.settings.combatBarMovement='combat';
 assert.equal(movementBlocked(f.token.document,{x:0},'p'),false);
 const twin={...f.token.document,uuid:'Scene.scene.Token.twin'};
 assert.equal(movementBlocked(twin,{x:0},'p'),true);
 assert.equal(movementBlocked({...twin,parent:{id:'another-scene'}},{x:0},'p'),true);
 f.combat.combatant=undefined;assert.equal(movementBlocked(f.token.document,{x:0},'p'),true);
 f.combat.started=false;assert.equal(movementBlocked(twin,{x:0},'p'),false);
});
test('Combat Move honors only the connected NET avatar on the body owner’s active turn', () => {
 const f = fixture(), change = {x: 99};
 const avatar = {...f.token.document, uuid: 'Scene.net.Token.avatar', parent: {id: 'net'}};
 f.participant.parent = f.combat;
 const integration = {active: true, api: {getAvatarCombatant: doc => doc === avatar ? f.participant : undefined}};
 game.modules = new Map([['pneuma-nettools', integration]]);
 f.settings.combatBarMovement = 'combat';
 assert.equal(movementBlocked(avatar, change, 'p'), false);
 assert.equal(movementBlocked({...avatar, uuid: 'Scene.net.Token.copy'}, change, 'p'), true);
 assert.equal(movementBlocked(avatar, change, 'off'), true, 'a non-owner does not gain movement');
 f.combat.combatant = {id: 'solo'};
 assert.equal(movementBlocked(avatar, change, 'p'), true);
 f.settings.combatBarMovement = 'default';
 assert.equal(movementBlocked(avatar, change, 'p'), false);
 f.combat.combatant = f.participant;
 f.settings.combatBarMovement = 'none';
 assert.equal(movementBlocked(avatar, change, 'p'), true);
 assert.equal(movementBlocked(avatar, change, 'gm'), false);
 f.settings.combatBarMovement = 'combat';
 integration.active = false;
 assert.equal(movementBlocked(avatar, change, 'p'), true);
 assert.equal(movementBlocked(f.token.document, change, 'p'), false);
});
test('legacy Free-Move resolves to Default; disabling bar does not lift a lock',()=>{
 const f=fixture();f.combat.combatant=undefined;
 for(const mode of ['default','free']){f.settings.combatBarMovement=mode;assert.equal(movementMode(),'default');assert.equal(movementBlocked(f.token.document,{x:0},'p'),false);}
 f.settings.combatBar=false;f.settings.combatBarMovement='none';assert.equal(movementBlocked(f.token.document,{x:0},'p'),true);
});
test('successful combat start applies GM default once; manual modes survive settings changes and combat end',()=>{
 const f=fixture();game.user=f.gm;registerBarMovement(()=>{});
 assert.equal(f.configs.combatBarDefaultMovement.scope,'world');assert.equal(f.configs.combatBarDefaultMovement.default,'default');
 assert.deepEqual(Object.keys(f.configs.combatBarDefaultMovement.choices),['default','none','combat']);
 f.settings.combatBarDefaultMovement='combat';f.combat.started=false;
 const changes={round:1,turn:0},options={};f.hooks.preUpdateCombat[0](f.combat,changes,options);assert.equal(options.pneumaBarCombatStarted,true);assert.equal(f.writes.length,0,'Uncommitted start does not change movement');
 f.combat.started=true;game.user=f.player;f.hooks.updateCombat[0](f.combat,changes,options);assert.equal(f.writes.length,0,'Player client never writes world setting');
 game.user=f.gm;f.hooks.updateCombat[0](f.combat,changes,options);assert.deepEqual(f.writes,[['combatBarMovement','combat']]);
 f.settings.combatBarDefaultMovement='free';assert.equal(movementMode(),'combat');const turn={turn:1},turnOptions={};f.hooks.preUpdateCombat[0](f.combat,turn,turnOptions);f.hooks.updateCombat[0](f.combat,turn,turnOptions);assert.equal(f.writes.length,1);
 f.settings.combatBarMovement='none';assert.equal(f.hooks.preUpdateToken[0](f.token.document,{x:0},{},'p'),false);assert.match(f.warnings[0],/paused/);
 f.combat.started=false;assert.equal(movementMode(),'none');assert.equal(movementBlocked(f.token.document,{x:0},'p'),true);
 f.settings.combatBarMovement='combat';assert.equal(movementMode(),'default');
 const restart={};f.hooks.preUpdateCombat[0](f.combat,changes,restart);f.combat.started=true;
 f.hooks.updateCombat[0](f.combat,changes,restart);assert.deepEqual(f.writes.at(-1),['combatBarMovement','default']);
});
