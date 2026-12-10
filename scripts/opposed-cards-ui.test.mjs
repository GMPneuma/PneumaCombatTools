import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import {chromium} from "playwright";

test("physical and companion exchanges share roll styling and damage controls",async()=>{
  const browser=await chromium.launch({channel:process.platform==="win32"?"msedge":undefined});
  try {
    const page=await browser.newPage();
    await page.route("http://combat.test/**",async route=>{
      const path=new URL(route.request().url()).pathname;
      if (path==="/") return route.fulfill({contentType:"text/html",body:"<main></main>"});
      return route.fulfill({contentType:"application/javascript",body:await readFile(new URL("../dist"+path,import.meta.url))});
    });
    await page.goto("http://combat.test/");
    const result=await page.evaluate(async()=>{
      window.foundry={applications:{api:{ApplicationV2:class {},HandlebarsApplicationMixin:base=>base}}};
      const {exchangeContent}=await import("/scripts/combat-resolution.js");
      const {opposedCards}=await import("/scripts/card-structure.js");
      const root=document.querySelector("main");
      const attack={state:"resolved",title:"Heavy Pistol",weaponId:"pistol",html:"<b>14</b>",
        defense:{html:"<b>12</b>",total:12},hit:true};
      root.innerHTML=exchangeContent(attack);
      const nativeRoll=root.querySelector('[data-action="pneumaRollDamage"]');
      const nativeClass=nativeRoll.className;
      const nativeIcon=nativeRoll.firstElementChild.className;
      const sectionOrder=()=>Array.from(root.querySelectorAll("[data-pneuma-section]"),s=>s.dataset.pneumaSection);
      const physicalSections=sectionOrder();
      root.innerHTML=exchangeContent({...attack,hit:false});
      const missRoll=!!root.querySelector(".pneuma-result-damage");
      root.innerHTML=opposedCards.render({attack:{html:"<b>14</b>"},defense:{html:"<b>12</b>"},hit:true,
        result:'<p class="pneuma-combat-outcome">Hits</p>'});
      const sections=sectionOrder();
      let shifted=false;
      const roll={kind:"roll",label:"Roll Brain Damage",run:async event=>{shifted=event.shiftKey;return false;}};
      opposedCards.mountActions(root,[roll]);
      opposedCards.mountActions(root,[roll]);
      const buttons=root.querySelectorAll(".pneuma-result-damage");
      buttons[0].dispatchEvent(new MouseEvent("click",{shiftKey:true}));
      await Promise.resolve();
      const sameControl=buttons[0].className===nativeClass && buttons[0].firstElementChild.className===nativeIcon;
      const enabled=!buttons[0].disabled;
      opposedCards.mountActions(root,[{kind:"apply",label:"Apply 3 Brain Damage to Callie",run:async()=>{}}]);
      const apply=root.querySelector(".pneuma-resolution-damage-apply-body .pneuma-apply-damage");
      opposedCards.mountActions(root,[]);
      return {physicalSections,sections,missRoll,sameControl,count:buttons.length,shifted,enabled,
        apply:apply?.getAttribute("aria-label"),remaining:root.querySelectorAll("button,[data-pneuma-section=damage-apply]").length};
    });
    assert.deepEqual(result,{physicalSections:["attack","evade","result"],sections:["attack","evade","result"],
      missRoll:false,sameControl:true,count:1,shifted:true,enabled:true,apply:"Apply 3 Brain Damage to Callie",remaining:0});
  } finally {await browser.close();}
});
