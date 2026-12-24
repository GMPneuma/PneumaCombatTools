import {mockFoundry} from "./app-v2-fixture.mjs";
import assert from 'node:assert/strict';
import {test} from 'node:test';
// Exercise document hooks as well as the distance calculation.
globalThis.FormApplication=class {};
globalThis.Hooks={once(){},on(){}};
const {movementEntry}=await import('../dist/scripts/aoe/movement.js');
const {registerMovement,currentMovement,resetMovement,movementReadout}=await import('../dist/scripts/movement.js');
function fixture(){
 const hooks={};globalThis.Hooks={on:(name,fn)=>(hooks[name]??=[]).push(fn),once:(name,fn)=>(hooks[name]??=[]).push(fn)};
 const get=(o,p)=>p.split('.').reduce((v,k)=>v?.[k],o);globalThis.foundry=mockFoundry({utils:{getProperty:get}});
 const scene={id:'scene',grid:{units:'m',distance:2},tokens:[],flags:{}};
 const doc={id:'t',uuid:'Scene.scene.Token.t',x:0,y:0,elevation:5,_source:{x:0,y:0,elevation:5},parent:scene,flags:{},movementHistory:[]};
 doc.clearMovementHistory=async()=>{doc.movementHistory=[];};
 const token={document:doc,isOwner:true,visible:true,getCenterPoint:p=>({x:p.x+50,y:p.y+50}),checkCollision:()=>false};doc.object=token;scene.tokens.push(doc);
 const participant={id:'p',tokenId:'t',token:doc};const combat={id:'c',scene,active:true,started:true,round:1,turn:0,combatants:[participant],turns:[participant]};
 globalThis.canvas={grid:{size:100,type:1,measurePath:([a,b])=>({cost:Math.max(Math.abs(b.x-a.x),Math.abs(b.y-a.y))/50})},scene};globalThis.CONST={GRID_TYPES:{SQUARE:1}};
 globalThis.game={combat,combats:Object.assign(new Map([['c',combat]]),{find(fn){return [...this.values()].find(fn);}}),user:{id:'gm'},users:[{id:'gm',active:true,isGM:true}],settings:{register(){},get:(_m,k)=>k==='areaSettings'?{evadeMove:true}:true}};
 registerMovement();
 function commit(changes,options={}){for(const fn of hooks.preUpdateToken)if(fn(doc,changes,options)===false)return false;for(const [key,value]of Object.entries(changes)){if(key==='flags.pneuma-combattools.movement')doc.flags={'pneuma-combattools':{movement:value}};else {doc[key]=value;if(key in doc._source)doc._source[key]=value;}}return options;}
 doc.update=async(changes,options)=>commit(changes,options)?doc:undefined;
 return {doc,token,combat,hooks,commit};
}

test('Prone blocks player movement and Reset independently of counters; standing and GM corrections work',()=>{
 const f=fixture();
 f.doc.actor={effects:[{statuses:new Set(['prone'])}]};
 f.doc.object=undefined;
 globalThis.ui={notifications:{warn(){}}};
 game.user.isGM=false;
 game.settings.get=()=>false;
 for(const [changes,options] of [[{x:100},{}],[{y:100},{}],[{elevation:10},{}],[{x:100},{pneumaMovementReset:true}],[{x:100},{pneumaAreaMove:true}]]){
   assert.equal(f.commit(changes,options),false);
   assert.deepEqual(f.doc._source,{x:0,y:0,elevation:5});
 }
 assert.notEqual(f.commit({name:'renamed'}),false);
 game.user.isGM=true;assert.notEqual(f.commit({x:100}),false);
 game.user.isGM=false;f.doc.actor.effects=[];assert.notEqual(f.commit({x:200}),false);
 assert.equal(f.doc.x,200);
});
test('reset clears native history only after the token update succeeds',async()=>{
 const f=fixture();f.commit({x:100});f.doc.movementHistory=[{cost:2}];
 const update=f.doc.update;
 f.doc.update=async()=>undefined;
 await resetMovement(f.token);
 assert.equal(f.doc.x,100);assert.equal(f.doc.movementHistory.length,1);
 f.doc.update=update;
 const clear=f.doc.clearMovementHistory;
 f.doc.clearMovementHistory=async()=>{throw Error('History clear failed');};
 await assert.rejects(resetMovement(f.token),/History clear failed/);
 assert.equal(f.doc.x,0);assert.equal(f.doc.movementHistory.length,1);
 f.doc.clearMovementHistory=clear;
 f.doc.update=async()=>assert.fail('Retry must only clear history');
 await resetMovement(f.token);
 assert.equal(f.doc.x,0);assert.deepEqual(f.doc.movementHistory,[]);
});
test('Reset after a corner displaces to the exact start and retains movement if the destination is rejected',async()=>{
 const f=fixture();
 f.commit({x:200});f.commit({y:200});f.commit({elevation:9});
 f.doc.movementHistory=[{x:200,y:0,cost:4},{x:200,y:200,cost:4}];
 const update=f.doc.update;
 let blocked=true;
 f.doc.update=async(changes,options)=>{
   assert.deepEqual(options.movement.t.waypoints,[{x:0,y:0,elevation:5,action:'displace',snapped:false}]);
   if(blocked){const {x,y,elevation,...metadata}=changes;return update(metadata,options);}
   return update(changes,options);
 };
 await resetMovement(f.token);
 assert.deepEqual(f.doc._source,{x:200,y:200,elevation:9});
 assert.equal(currentMovement(f.doc).onFoot,8);
 assert.equal(f.doc.movementHistory.length,2);
 blocked=false;
 await resetMovement(f.token);
 assert.deepEqual(f.doc._source,{x:0,y:0,elevation:5});
 assert.equal(currentMovement(f.doc).onFoot,0);
 assert.deepEqual(f.doc.movementHistory,[]);
});
test('the overhead counter follows native cost and suppresses the token waypoint tags',()=>{
 const f=fixture();
 globalThis.requestAnimationFrame=()=>0;
 f.token.actor={system:{derivedStats:{walk:{value:10}}}};
 f.commit({x:250});
 f.doc.movementHistory=[{cost:2},{cost:3}];
 const nativeContext={cssClass:'native',units:'m',distance:{total:'4'}};
 globalThis.CONFIG={Token:{rulerClass:class {
   constructor(token){this.token=token;}
   _getWaypointLabelContext(waypoint){return waypoint.hidden?undefined:nativeContext;}
   refresh(waypoints){this.labels=waypoints.map(waypoint=>this._getWaypointLabelContext(waypoint,{}));}
   _onVisibleChange(){}
 }}};
 f.hooks.setup[0]();
 const ruler=new CONFIG.Token.rulerClass(f.token);
 const waypoint=(cost,stage='planned')=>({stage,measurement:{cost}});
 const readout=()=>movementReadout(f.token);
 assert.equal(readout().text,'2 / 5');
 ruler.refresh([waypoint(5,'passed'),waypoint(4),waypoint(6),{...waypoint(20),hidden:true}]);
 assert.deepEqual(ruler.labels,[undefined,undefined,undefined,undefined]);
 assert.equal(readout().text,'3 / 5');
 ruler.refresh([waypoint(11.9)]);
 assert.equal(readout().text,'5 / 5');
 ruler.refresh([waypoint(12)]);
 assert.equal(readout().text,'6 / 5');
 assert.equal(readout().running,true);
 ruler.refresh([waypoint(22)]);
 assert.equal(readout().overBudget,true);
 ruler.visible=false;
 ruler._onVisibleChange();
 assert.equal(readout().text,'2 / 5','Cancelling a plan returns to the recorded total');
 ruler.refresh([waypoint(12,'pending')]);
 f.commit({x:0},{pneumaMovementReset:true});
 f.doc.flags={};
 f.doc.movementHistory=[];
 f.hooks.recordToken[0](f.doc);
 assert.equal(readout().text,'0 / 5','Clearing native history also clears the overhead number');
 canvas.scene.grid.distance=3;
 ruler.refresh([waypoint(6)]);
 assert.equal(readout().text,'2 / 4');
 f.token.actor.effects=[{statuses:new Set(['prone'])}];
 assert.equal(readout().text,'0 / 0');
 game.settings.get=()=>false;
 ruler.refresh([waypoint(5)]);
 assert.deepEqual(ruler.labels,[nativeContext],'The disabled setting preserves the native label');
});
test('accepted updates atomically persist movement, signed AoE deltas, reset and turn rollover',async()=>{
 const f=fixture();assert.equal(f.commit({x:100}).pneumaMoveDelta,2);assert.equal(currentMovement(f.doc).onFoot,2);
 assert.equal(f.commit({y:100}).pneumaMoveDelta,2);assert.equal(currentMovement(f.doc).onFoot,4);
 let resetOptions;const original=f.doc.update;f.doc.update=async(data,options)=>{resetOptions=options;return original(data,options);};
 await resetMovement(f.token);assert.equal(f.doc.x,0);assert.equal(f.doc.y,0);assert.equal(f.doc.elevation,5);assert.equal(currentMovement(f.doc).onFoot,0);assert.equal(resetOptions.pneumaMoveDelta,-4);assert.equal(currentMovement(f.doc).hidden,true);
 f.commit({x:100});assert.equal(currentMovement(f.doc).hidden,false);
 f.commit({x:200});f.combat.round=2;assert.equal(currentMovement(f.doc),undefined);f.commit({x:300});assert.equal(currentMovement(f.doc).onFoot,2);assert.equal(currentMovement(f.doc).start.x,200);
 f.combat.started=false;assert.equal(currentMovement(f.doc),undefined);
});
test('cancelled update does not persist and evasion gets its own reset origin',()=>{
 const f=fixture(),changes={x:100};for(const fn of f.hooks.preUpdateToken)fn(f.doc,changes,{});assert.equal(currentMovement(f.doc),undefined);
 f.commit({x:100});f.commit({x:400},{pneumaAreaMove:true});assert.equal(currentMovement(f.doc).start.x,400);assert.equal(currentMovement(f.doc).resetAt,2);
});
test('rapid arrow moves use committed positions while prepared coordinates animate',async()=>{
 const f=fixture();
 assert.equal(f.commit({x:-100}).pneumaMoveDelta,2);
 f.doc.x=-23;f.doc.y=7;f.doc.elevation=2;
 assert.equal(f.commit({x:-200}).pneumaMoveDelta,2);
 assert.equal(currentMovement(f.doc).onFoot,4);
 f.doc.x=-141;f.doc.y=-12;
 assert.equal(f.commit({y:-100}).pneumaMoveDelta,2);
 assert.equal(currentMovement(f.doc).onFoot,6);
 f.doc.x=-160;f.doc.y=-40;
 const unchanged={x:-200};for(const fn of f.hooks.preUpdateToken)fn(f.doc,unchanged,{});
 assert.equal(unchanged['flags.pneuma-combattools.movement'],undefined);
 f.combat.round=2;
 f.commit({x:-300});
 assert.deepEqual(currentMovement(f.doc).start,{x:-200,y:-100,elevation:5});
 await resetMovement(f.token);
 assert.equal(f.doc.x,-200);assert.equal(f.doc.y,-100);assert.equal(f.doc.elevation,5);
 assert.equal(currentMovement(f.doc).onFoot,0);
});

test('on-foot distance follows counter diagonals, resets, and actual escape rather than MOVE debt',async()=>{
 const f=fixture();f.commit({x:100});assert.equal(currentMovement(f.doc).onFoot,2);
 f.commit({y:100});assert.equal(currentMovement(f.doc).onFoot,4);
 f.commit({x:200});assert.equal(currentMovement(f.doc).onFoot,6);
 f.commit({x:300});assert.equal(currentMovement(f.doc).onFoot,8);
 await resetMovement(f.token);assert.equal(currentMovement(f.doc).onFoot,0);
 f.commit({x:400},{pneumaAreaMove:true,pneumaAreaDistance:8});assert.equal(currentMovement(f.doc).onFoot,8);assert.equal(currentMovement(f.doc).resetAt,8);
 f.commit({x:500});assert.equal(currentMovement(f.doc).onFoot,10);await resetMovement(f.token);assert.equal(currentMovement(f.doc).onFoot,8);
 f.combat.round=2;f.commit({x:500});assert.equal(currentMovement(f.doc).onFoot,2);
});

test('sidebar preview cannot replace the scene active movement record or reset origin',async()=>{
 const f=fixture();f.commit({x:100});f.commit({x:200});
 const preview={...f.combat,id:'preview',active:false,round:7};
 game.combats.set(preview.id,preview);game.combat=preview;
 f.commit({x:300});
 assert.equal(currentMovement(f.doc).combat,'c');assert.equal(currentMovement(f.doc).onFoot,6);assert.equal(currentMovement(f.doc).start.x,0);
 await resetMovement(f.token);assert.equal(f.doc.x,0);
 f.combat.scene=null;f.commit({x:100});assert.equal(currentMovement(f.doc).combat,'c','Unlinked active encounter also tracks scene tokens');
});

test('vehicle seat placement preserves walking expenditure and rebases reset without charging MOVE',()=>{
 const f=fixture();f.commit({x:100});assert.equal(currentMovement(f.doc).onFoot,2);
 for(let i=0;i<10;i++){const options=f.commit({x:237,y:154},{vehicleSeats:true});assert.equal(options.pneumaMoveDelta,0);assert.equal(currentMovement(f.doc).onFoot,2);assert.equal(currentMovement(f.doc).resetAt,2);}
 assert.deepEqual(currentMovement(f.doc).start,{x:237,y:154,elevation:5});
 f.commit({x:337});assert.equal(currentMovement(f.doc).onFoot,4);
});

test('persisted seat assignment prevents movement charges even without seat update options',()=>{
 const f=fixture();f.commit({x:100});
 const seat={vehicleId:'car',seatId:'driver'};
 for(const changes of [{'flags.pneuma-scenetools.vehicleSeat':seat},{flags:{'pneuma-scenetools':{vehicleSeat:seat}}}]){
   const move={...changes,x:200};for(const fn of f.hooks.preUpdateToken)fn(f.doc,move,{});assert.equal(move['flags.pneuma-combattools.movement'].onFoot,2);
 }
 for(let i=0;i<10;i++){
   f.doc.flags['pneuma-scenetools']={vehicleSeat:seat};
   const options=f.commit({x:300+i*100,y:200});assert.equal(options.pneumaMoveDelta,0);assert.equal(currentMovement(f.doc).onFoot,2);assert.equal(currentMovement(f.doc).resetAt,2);
 }
 f.commit({x:1300});assert.equal(currentMovement(f.doc).onFoot,4);
});

test('committed detour and loop use the passed path cost, excluding pending waypoints',()=>{
 const f=fixture();
 const options={};
 f.hooks.preMoveToken[0](f.doc,{passed:{cost:8},pending:{cost:6}},options);
 assert.equal(f.commit({x:100},options).pneumaMoveDelta,8);
 assert.equal(currentMovement(f.doc).onFoot,8);
 f.commit({x:100},options);
 assert.equal(currentMovement(f.doc).onFoot,16);
});

test('HUD, injury distance and remaining AoE MOVE read the same token commit',async()=>{
 const f=fixture(),actor={system:{derivedStats:{walk:{value:12}}}};
 f.doc.actor=f.token.actor=actor;
 const remaining=()=>movementEntry(f.doc,f.combat).remaining;
 const options={};f.hooks.preMoveToken[0](f.doc,{passed:{cost:6},pending:{cost:4}},options);
 f.commit({x:100},options);
 f.doc.movementHistory=[{cost:20}];
 assert.equal(movementReadout(f.token).text,'3 / 6');
 assert.equal(currentMovement(f.doc).onFoot,6);
 assert.equal(remaining(),6);
 f.commit({x:300},{vehicleSeats:true});f.commit({x:400});
 await resetMovement(f.token);
 assert.equal(f.doc.x,300);assert.equal(remaining(),6);
 assert.equal(currentMovement(f.doc).onFoot,6);
});
test('mid-turn legacy spending stays charged once when the shared record takes over',async()=>{
 const f=fixture();f.doc.actor={system:{stats:{move:{value:6}}}};
 f.doc.flags={'pneuma-combattools':{movement:{combat:'c',turn:'p:1',start:{x:0,y:0,elevation:5},spent:2,onFoot:4}}};
 f.combat.combatants[0].flags={'pneuma-combattools':{aoeMovement:{turn:'1',spent:5,debt:0}}};
 const remaining=()=>movementEntry(f.doc,f.combat).remaining;
 assert.equal(remaining(),7);f.commit({x:100});assert.equal(remaining(),5);
 await resetMovement(f.token);assert.equal(remaining(),11);
});
