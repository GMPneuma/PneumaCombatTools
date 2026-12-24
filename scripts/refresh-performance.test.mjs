import {movementRound} from "../dist/scripts/movement-rules.js";
import {netCommandOnly,tokenPositionOnly} from "../dist/scripts/update-path.js";
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {test} from 'node:test';
function fixture(file, extra={}) {
 const hooks={},frames=[];const ctx={console,Map,Set,requestAnimationFrame:fn=>frames.push(fn),Hooks:{on:(n,f)=>(hooks[n]??=[]).push(f),once(){}},...extra};vm.createContext(ctx);
 let code=readFileSync(file,'utf8').replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'');
 ctx.netCommandOnly=netCommandOnly;
 vm.runInContext(code,ctx);
 return {ctx,fire:(n,...args)=>{for(const fn of hooks[n]??[])fn(...args);},flush:()=>{while(frames.length)frames.shift()();},frames};
}
const get=(o,p)=>p.split('.').reduce((v,k)=>v?.[k],o);
test('QuickHack refresh uses only mounted cards for the changed connection',async()=>{
 let on=true,settingsChange,hudRenders=0,checks=0,lookups=0;
 const updated=[],mounted=[],popout=[],ready=[];
 const log=roots=>({getElementsByClassName:name=>{lookups++;return roots.filter(root=>root.classList.has(name));}});
 const source={document:{uuid:'s'}},target={document:{uuid:'t'}},view={source,target,self:false};
 const states={a:true,b:true};
 const f=fixture('dist/scripts/quickhack/integration.js',{
   MODULE:'m',enabled:()=>on,registerQuickhackSheet(){},registerQuickhackSettings:fn=>settingsChange=fn,
   clearForceOut(){},ActorSheet:class{},canvas:{scene:{id:'scene'}},tokenHUD:()=>({rendered:true,render:()=>hudRenders++,close(){}}),
   refreshChatMessage:m=>updated.push(m.id),game:{user:{isGM:false},ready:false,
     messages:{[Symbol.iterator](){assert.fail('QuickHack traversed chat history');}},combats:new Map([['c',{uuid:'Combat.c',links:[{id:'seen',awareness:{alerted:true}}]}]]),modules:new Map([['m',{}]])},
   ui:{windows:{},chat:{element:log(mounted),popout:{element:log(popout)}}},
   foundry:{utils:{getProperty:get,flattenObject:o=>o}},resultFlag:m=>m.flags.m.quickhack,
   resultConnectionValid:(_a,r)=>{checks++;return on&&states[r.connectionId];},connectionKey:(_source,target)=>target,
   executeQuickhack(){},connectionFor(){},combatConnections:combat=>combat.links,fromUuid:async()=>({}),registerConnections(){},registerQuickhackEffects(){},registerForceOut(){},primaryGM:()=>false
 });
 f.ctx.Hooks.once=(name,fn)=>{if(name==='ready')ready.push(fn);};
 f.ctx.registerQuickhack(()=>view);
 const message=(id,targetActorUuid)=>({id,visible:true,flags:{m:{quickhack:{combatId:'c',type:'jackIn',
   sourceActorUuid:'as',targetActorUuid,sourceTokenUuid:'s',targetTokenUuid:'t'}}}});
 const render=(m,where)=>{const root={classList:new Set(),addEventListener(){},querySelectorAll:()=>[]};
   root.classList.add=(...names)=>names.forEach(n=>Set.prototype.add.call(root.classList,n));
   where.push(root);f.fire('renderChatMessageHTML',m,root);return root;};
 const a=message('a','one'),b=message('b','two');
 for(const fn of ready)await fn();
 f.ctx.game.ready=true;
 const seen=message("seen","one");Object.assign(seen.flags.m.quickhack,{alerted:true,combatUuid:"Combat.c"});
 f.ctx.canvas.tokens={get placeables(){assert.fail("Previously detected connection repeated after reconnect");}};
 f.fire("createChatMessage",seen);
 for(let i=0;i<10000;i++)f.fire('createChatMessage',message('old'+i,'one'));
 assert.equal(checks,0);
 render(a,mounted);render(a,popout);render(b,mounted);f.flush();checks=0;hudRenders=0;
 f.fire('updateToken',{uuid:'unrelated'},{x:1});f.fire('updateToken',source.document,{name:'new'});f.flush();assert.equal(hudRenders,0);
 f.fire('updateToken',source.document,{x:1});f.fire('updateToken',target.document,{elevation:2});f.fire('updateWall',{parent:{id:'scene'}});f.flush();assert.equal(hudRenders,1);
 view.self=true;f.fire('updateWall',{parent:{id:'scene'}});f.flush();assert.equal(hudRenders,1);view.self=false;
 const update=changes=>f.fire('updateCombat',{id:'c'},changes);
 update({round:3});update({'flags.m.quickhackConnections.one.awareness.alerted':true});f.flush();
 assert.equal(checks,0);assert.equal(lookups,0);
 states.a=false;update({'flags.m.quickhackConnections.one.state':'ejected'});update({'flags.m.quickhackConnections.one.state':'ejected'});f.flush();
 assert.deepEqual(updated,['a']);assert.equal(checks,2);assert.equal(lookups,2);
 mounted.splice(0,1);popout.length=0;checks=0;
 update({'flags.m.quickhackConnections.-=one':null});f.flush();assert.equal(checks,0);
 on=false;settingsChange();f.flush();assert.deepEqual(updated,['a','b']);
});
test('movement batches repeated token refreshes and filters combat flags; reordering checks turn identities',()=>{
 const draws=[];const tokens=['a','b'].map(id=>({id,document:{id},visible:false}));
 const scene={id:'scene'},combat={id:'c',started:true,scene,round:1,turn:0,turns:tokens.map(t=>({id:t.id,tokenId:t.id}))};
 const f=fixture('dist/scripts/movement.js',{movementRound, netCombatContext:()=>undefined, displayedEncounter:()=>combat,game:{combat,settings:{register(){},get:()=>true}},canvas:{scene,tokens:{placeables:tokens}},CONST:{GRID_TYPES:{SQUARE:1}},rememberPassedCost(){},draws});
 vm.runInContext('draw = token => draws.push(token.id);registerMovement();',f.ctx);
 f.fire('canvasReady');f.flush();assert.deepEqual(draws,['a','b']);draws.length=0;
 f.fire('updateUser',{}, {_id:'u',flags:{'pneuma-nettools':{request:'request'}}});
 f.fire('updateUser',{}, {'flags.pneuma-nettools.reply':'reply'});
 assert.equal(f.frames.length,0);
 f.fire('updateUser',{}, {'flags.pneuma-nettools.reply':'reply',role:2});
 f.flush();assert.deepEqual(draws,['a','b']);draws.length=0;
 f.fire('updateCombat',combat,{flags:{empRequests:{}}});f.flush();assert.deepEqual(draws,[]);
 f.fire('refreshToken',tokens[0]);f.fire('updateToken',{object:tokens[0]});f.fire('controlToken',tokens[0]);f.flush();assert.deepEqual(draws,['a']);draws.length=0;
 combat.turn=1;f.fire('updateCombat',combat,{turn:1});f.flush();assert.deepEqual(draws,['a','b']);draws.length=0;
 combat.turns.reverse();f.fire('updateCombatant',{parent:combat,token:{object:tokens[0]}},{initiative:20});f.flush();assert.deepEqual(draws,['a','b']);draws.length=0;
 f.fire('refreshToken',tokens[1]);f.fire('canvasTearDown');f.flush();assert.deepEqual(draws,[]);
});


test('combat bar ignores position/accounting refreshes while retaining visibility and document changes',()=>{
 let renders=0;const f=fixture('dist/scripts/combat-bar.js',{
  tokenPositionOnly,WeakMap,window:{addEventListener(){},matchMedia:()=>({addEventListener(){}})},game:{settings:{register(){}}},
  registerBarMovement(){},registerBarTurns(){},invalidateBarStatuses(){},count:()=>renders++
 });
 vm.runInContext('render=()=>{frame=0;count();};registerCombatBar();',f.ctx);
 const token={isVisible:true};f.fire('refreshToken',token);f.flush();renders=0;
 f.fire('updateUser',{}, {'flags.pneuma-nettools':{reply:'reply'}});
 assert.equal(f.frames.length,0);
 f.fire('updateUser',{}, {flags:{'pneuma-nettools':{request:'request',other:1}}});
 f.flush();assert.equal(renders,1);renders=0;
 for(let i=0;i<100;i++){
  f.fire('updateToken',{}, {x:i,flags:{'pneuma-combattools':{movement:{spent:i}}}});
  f.fire('refreshToken',token);
 }
 f.flush();assert.equal(renders,0);
 token.isVisible=false;f.fire('refreshToken',token);f.flush();assert.equal(renders,1);
 f.fire('updateToken',{}, {hidden:true});f.flush();assert.equal(renders,2);
 f.fire('updateToken',{}, {'delta.items':[]});f.flush();assert.equal(renders,3);
});
