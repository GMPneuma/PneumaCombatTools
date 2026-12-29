import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import Handlebars from "handlebars";

test("GM thresholds apply to existing and re-prepared automatic attacks", async () => {
  let ready, menu, rules, wrapper, warnings = 0;
  const actor = {uuid:"Actor.a", items:[], system:{stats:{body:{value:10}}}, itemTypes:{cyberware:[]}};
  const item = {actor, system:{weaponType:"unarmed",unarmedAutomaticCalculation:true},getWeaponDamage:()=>"native"};
  actor.items.push(item);
  globalThis.game = {actors:[actor],user:{isGM:true},settings:{
    register(_module,key,config) {
      assert.equal(config.scope,"world");
      rules = config.default;
    },
    registerMenu(_module,key,config) { assert.ok(config.restricted); menu = config; },
    get:()=>rules, set:(_module,key,value)=>{rules=value;},
  }};
  globalThis.foundry = {data:{fields:{ObjectField:class {}}},applications:{api:{
    ApplicationV2:class {close(){this.closed=true;}},HandlebarsApplicationMixin:base=>base,
  }}};
  globalThis.ui = {notifications:{warn(){warnings++;}}};
  globalThis.Hooks = {once:(_event,callback)=>{ready=callback;}};
  globalThis.CONFIG = {Item:{documentClass:class {loadMixins(){}}}};
  globalThis.libWrapper = {register:(_module,path,fn)=>{wrapper=fn;}};
  const {registerUnarmedDamage} = await import("../dist/scripts/unarmed-damage.js");
  registerUnarmedDamage();
  ready();
  assert.equal(item.getWeaponDamage(),"native");
  const form = new menu.type();
  for (const two of [0,5.5,6,7]) await form.saveForm({}, {two,three:6,four:9});
  assert.equal(warnings,4);
  assert.ok(!form.closed);
  assert.deepEqual(rules,{two:5,three:7,four:11});
  await form.saveForm({}, {two:"4",three:"6",four:"9"});
  assert.ok(form.closed);
  const template = Handlebars.compile(await readFile("dist/templates/unarmed-damage.hbs","utf8"));
  const html = template(await new menu.type()._prepareContext());
  for (const [key,value] of Object.entries({two:4,three:6,four:9}))
    assert.match(html,new RegExp('name="'+key+'"[^>]*value="'+value+'"'));
  for (const type of ["unarmed","martialArts"]) {
    item.system.weaponType = type;
    for (const [body,dice] of [[3,1],[4,2],[5,2],[6,3],[8,3],[9,4]]) {
      actor.system.stats.body.value = body;
      assert.equal(item.getWeaponDamage(),dice+"d6");
    }
    wrapper.call(item,()=>{item.getWeaponDamage=()=>"refreshed";});
  }
  actor.system.stats.body.value = 3;
  actor.itemTypes.cyberware.push({system:{type:"cyberArm",isInstalled:true,isFoundational:true}});
  assert.equal(item.getWeaponDamage(),"1d6");
  item.system.weaponType = "unarmed";
  assert.equal(item.getWeaponDamage(),"2d6");
  rules = {two:7,three:10,four:13};
  actor.system.stats.body.value = 6;
  assert.equal(item.getWeaponDamage(),"2d6");
  actor.itemTypes.cyberware[0].system.isInstalled=false;
  assert.equal(item.getWeaponDamage(),"1d6");
  item.system.unarmedAutomaticCalculation=false;
  assert.equal(item.getWeaponDamage(),"refreshed");
  item.system.unarmedAutomaticCalculation=true;
  item.system.weaponType="heavyMelee";
  assert.equal(item.getWeaponDamage(),"refreshed");
});
