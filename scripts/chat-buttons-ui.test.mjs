import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
function assertSameBox(actual, expected, message) {
 for (const key of ['width','height']) {
  assert.ok(Math.abs(actual[key]-expected[key])<0.5, message+' ('+key+')');
 }
}
const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage({viewport:{width:760,height:740}});
 await page.setContent(`<main class="chat-message"><section class="pneuma-trap-card"><button data-trap-action="apply">Resolve damage</button><a id="hazard-chat-link" class="content-link" data-uuid="ChatMessage.attack"><i class="fas fa-comments"></i>Combat Tools attack</a><a id="hazard-journal-link" class="content-link" data-uuid="JournalEntry.notes">Journal</a></section><section class="pneuma-scene-effect-card"><button data-scene-effect-action="roll">Roll damage</button><button data-scene-effect-action="avoid">Roll Evasion</button></section><h3>Chat button states</h3>
 <section class="pneuma-result-gm-actions"><button class="pneuma-evasion-override" data-gm-only="true">Allow evasion</button><button data-gm-only="true" data-chat-action="allowDamageOnMiss" data-chat-icon="fa-wrench">Allow damage on miss</button></section>
 <section class="pneuma-defense-controls"><button>Evade</button><button>Do not Evade</button><button class="pneuma-cancel-exchange" data-gm-only="true">Cancel exchange</button></section>
 <section class="pneuma-manual-controls"><button id="apply">Apply to selected token</button><button data-gm-only="true" data-chat-action="review">Mark resolved after GM review</button><button disabled title="Waiting for damage roll">Apply injury</button><button class="pneuma-damage-status-slot">+</button></section>
 <section><button id="half" class="pneuma-half-armor" aria-pressed="false">Half Armor SP</button><button class="pneuma-half-armor" aria-pressed="true">Half Armor SP</button></section>
 <section class="pneuma-aoe-card"><button data-aoe-action="apply" title="Apply shared damage"><i class="test-bolt"></i></button><button data-aoe-action="apply" data-chat-state="applied" disabled title="Damage applied"><i class="test-bolt"></i></button><button data-aoe-action="reset" title="Release roll"><i class="test-reset"></i></button></section>
 <section class="pneuma-grapple-controls"><button>Roll Brawling</button><button data-gm-only="true" data-chat-action="cancel">End (GM)</button></section>
 <section class="pneuma-quickhack-actions"><button>Force Out</button></section>
 <section><button data-emp-select data-gm-only="true">Choose affected items</button><button data-instant-action="roll">Resist DV15</button><button data-ribs-apply>Apply 5 damage</button></section>
 <section class="pneuma-group-action"><button>Roll</button></section><a class="pneuma-group-total">15</a><button id="native">Native control</button></main>`);
 await page.addStyleTag({content:await readFile('dist/styles/pneuma-combattools.css','utf8')});
 const nativeCSS = process.env.PNEUMA_FOUNDRY_V13_CSS;
 await page.addStyleTag({content:nativeCSS ? await readFile(nativeCSS,"utf8") : "@layer native { button { --button-border-color:#777; display:flex; align-items:center; justify-content:center; gap:4px; min-height:26px; padding:0 8px; background:#eee; border:1px solid var(--button-border-color); border-radius:4px; font:14px Arial; } button:hover { background:#ddd; } button:focus-visible { outline:1px solid currentColor; } }"});
 if (process.env.PNEUMA_CPR_CSS) await page.addStyleTag({content:await readFile(process.env.PNEUMA_CPR_CSS,"utf8")});
 await page.addStyleTag({content:".content-link{background:white;color:cyan}body{font:14px Arial;padding:20px}section{margin:12px 0}.test-bolt::before,.test-reset::before{content:\"*\"}.pneuma-defense-controls{display:flex;gap:4px}"});
 await page.addScriptTag({type:'module',content:(await readFile('dist/scripts/chat-buttons.js','utf8'))+'\nwindow.styleChatButtons=styleChatButtons;window.registerChatButtons=registerChatButtons;'});
 await page.addScriptTag({type:'module',content:(await readFile('dist/scripts/card-structure.js','utf8'))+'\nwindow.bindCardAction=bindCardAction;'});
 await page.waitForFunction(()=>!!window.styleChatButtons && !!window.bindCardAction);
 await page.evaluate(()=>{
  let render;
  window.Hooks={on:(hook,callback)=>{if(hook==='renderChatMessageHTML')render=callback;}};
  window.foundry={utils:{getProperty:(obj,key)=>key.split('.').reduce((v,k)=>v?.[k],obj)}};
  registerChatButtons();
  const message={visible:true,isContentVisible:true};
  render(message,document.querySelector('main'));render(message,document.querySelector('main'));
  document.querySelector('#half').onclick=event=>event.currentTarget.setAttribute('aria-pressed',event.currentTarget.getAttribute('aria-pressed')==='true'?'false':'true');
  const apply=document.querySelector('#apply');
  window.applied=0;
  const handleApply=event=>{window.applied++;event.currentTarget.disabled=true;};
  bindCardAction(apply,handleApply);
  bindCardAction(apply,handleApply);
 });
 await page.evaluate(()=>{
   const row=document.createElement('div');row.className='pneuma-armor-controls';row.style.width='280px';row.id='armor-layout';
   row.innerHTML='<button class="pneuma-interact-armor" aria-pressed="true">Interact With Armor</button><button class="pneuma-half-armor" aria-pressed="false">Half Armor SP</button>';
   document.querySelector('main').append(row);styleChatButtons(row);
 });
 const aoeCard = await page.evaluateHandle(() => {
   const card = document.createElement('article');
   card.innerHTML = '<div class="message-content"><div class="pneuma-aoe-card"><div class="pneuma-aoe-actions"><button data-aoe-action="show" data-aoe-hidden="false">Hide area</button></div><section data-pneuma-section="damage-roll"><label>Bonus<input type="number"></label></section></div></div>';
   document.body.append(card);
   styleChatButtons(card);
   return card;
 });
 const card = page.locator('.pneuma-chat-type-aoe');
 assert.equal(await card.locator('.pneuma-chat-section-damage-roll input').count(), 1);
 assert.equal(await card.locator('.pneuma-chat-element, .pneuma-chat-element-input').count(), 0);
 const visibility = card.locator('.pneuma-chat-section-area-controls .pneuma-chat-button-toggle-aoe-visibility');
 assert.equal(await visibility.count(), 1);
 await visibility.evaluate(button => {button.dataset.aoeHidden = 'true'; button.textContent = 'Show area';});
 assert.equal(await visibility.getAttribute('data-aoe-hidden'), 'true');
 await card.locator('.pneuma-chat-section-damage-roll').evaluate(section => {
   section.insertAdjacentHTML('beforeend', '<div class="pneuma-damage-editor"><button class="pneuma-armor-toggle" data-chat-action="halve-armor" aria-pressed="true">Halve Armor<span class="pneuma-armor-toggle-state">✓</span></button></div>');
 });
 const halve = card.locator('.pneuma-chat-section-damage-editor .pneuma-chat-button-halve-armor[data-chat-kind="toggle"]');
 await halve.waitFor();
 assert.equal(await halve.evaluate(button => getComputedStyle(button, '::before').content), 'none');
 await aoeCard.evaluate(card => card.remove());
 await aoeCard.dispose();
 const hazardRoles=await page.locator('[data-trap-action],[data-scene-effect-action]').evaluateAll(nodes=>nodes.map(n=>[n.classList.contains('pneuma-chat-button'),n.dataset.chatRole]));
 assert.deepEqual(hazardRoles,[[true,'gm'],[true,'gm'],[true,'player']]);
 await page.locator('main').evaluate(root=>root.style.setProperty('--pneuma-chat-button-background','#123456'));
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('#hazard-chat-link')).backgroundColor==='rgb(18, 52, 86)');
 assert.equal(await page.locator('#hazard-chat-link').getAttribute('data-uuid'),'ChatMessage.attack');
 assert.equal(await page.locator('#hazard-chat-link i').count(),1);
 assert.equal(await page.locator('#hazard-journal-link').evaluate(link=>link.classList.contains('pneuma-chat-button')),false);
 await page.evaluate(()=>{window.linkClicks=0;document.querySelector('#hazard-chat-link').addEventListener('click',()=>linkClicks++);});
 await page.locator('#hazard-chat-link').click();assert.equal(await page.evaluate(()=>linkClicks),1);
 await page.locator('main').evaluate(root=>root.style.removeProperty('--pneuma-chat-button-background'));

 const armorButtons=page.locator('#armor-layout button');
 await armorButtons.nth(0).scrollIntoViewIfNeeded();
 const left=await armorButtons.nth(0).boundingBox(),right=await armorButtons.nth(1).boundingBox();
 assert.equal(left.y,right.y,'Armor controls stay side by side at chat width');
 assert.ok(left.x+left.width<=right.x&&right.x+right.width<=left.x+281,'Both controls fit without overlap or overflow');
 await armorButtons.nth(0).hover();assertSameBox(await armorButtons.nth(0).boundingBox(),left,'armor hover');
 assert.equal(await page.locator('#native').getAttribute('class'),null);
 assert.equal(await page.locator('.pneuma-group-total').getAttribute('class'),'pneuma-group-total');
 assert.equal(await page.locator('[data-chat-kind=recovery]').count(),2);
 assert.equal(await page.locator('[data-chat-kind=cancel]').count(),2);
 const half=page.locator('#half');await half.scrollIntoViewIfNeeded();const before=await half.boundingBox();
 const off=await half.evaluate(n=>getComputedStyle(n).backgroundColor);
 await half.hover();assertSameBox(await half.boundingBox(),before,'hover preserves dimensions');
 await half.click();assertSameBox(await half.boundingBox(),before,'selected state preserves dimensions');
 await page.waitForFunction(before=>getComputedStyle(document.getElementById('half')).backgroundColor!==before,off);
 assert.notEqual(await half.evaluate(n=>getComputedStyle(n).backgroundColor),off);
 assert.equal(await half.evaluate(n=>getComputedStyle(n,'::before').content),'"☑"');
 await half.focus();assertSameBox(await half.boundingBox(),before,'focus preserves dimensions');
 const apply=page.locator('#apply');await apply.scrollIntoViewIfNeeded();const applyBox=await apply.boundingBox();await apply.click();
 assert.equal(await page.evaluate(()=>window.applied),1);
 await page.waitForFunction(()=>document.querySelector('#apply').getAttribute('aria-busy')==='true');
 assertSameBox(await apply.boundingBox(),applyBox,'busy state must keep dimensions');
 await page.evaluate(()=>document.querySelector('#apply').disabled=false);
 await page.waitForFunction(()=>!document.querySelector('#apply').hasAttribute('aria-busy'));
 assert.equal(await page.locator('[data-aoe-action=apply][disabled]').getAttribute('aria-label'),'Applied');
 await page.evaluate(()=>{const b=document.createElement('button');b.dataset.instantAction='review';b.textContent='GM: mark resolved';document.querySelector('main').append(b)});
 await page.waitForFunction(()=>document.querySelector('[data-instant-action=review]').classList.contains('pneuma-chat-button'));
 const gmButtons=page.locator('[data-chat-role="gm"]');
 assert.equal(await gmButtons.count(),10,'GM controls across card families and asynchronous controls share the role');
 await page.mouse.move(740,720);await page.locator('#apply').blur();
 const metrics=node=>{const s=getComputedStyle(node);return [s.fontSize,s.fontFamily,s.padding,s.alignItems,s.justifyContent,s.borderRadius];};
 const native=await page.locator("#native").evaluate(metrics);
 const overrides=page.locator(".pneuma-result-gm-actions button");
 assert.deepEqual(await overrides.evaluateAll((nodes)=>nodes.map(n=>{const s=getComputedStyle(n);return [s.fontSize,s.fontFamily,s.padding,s.alignItems,s.justifyContent,s.borderRadius];})),[native,native]);
 for(const button of await gmButtons.all())assert.equal(await button.evaluate(n=>getComputedStyle(n,"::before").content),'"GM"');
 assert.equal(await page.locator('[data-instant-action="roll"] i.fa-shield-halved').count(),1);
 await page.locator(".pneuma-result-gm-actions").evaluate(row=>row.style.width="240px");
 const [first,second]=await overrides.evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()));
 assert.ok(second.y>first.y && second.x===first.x && second.width<=240,"GM overrides wrap at narrow chat widths");
 await page.locator("main").evaluate(root=>{root.classList.add("pneuma-chat-card");root.style.setProperty("--pneuma-chat-button-gm-background","#123456");});
 await page.waitForFunction(()=>getComputedStyle(document.querySelector(".pneuma-result-gm-actions button")).backgroundColor==="rgb(18, 52, 86)");
 assert.deepEqual(await overrides.first().evaluate(metrics),native);
 await page.addStyleTag({content:":root {--pneuma-chat-button-selected:rgb(70,30,100)}"});
 await page.waitForFunction(()=>getComputedStyle(document.querySelector("#half")).backgroundColor==="rgb(70, 30, 100)");
 await page.mouse.move(740,720);
 console.log('Chat button checks passed: all managed chat families, native metrics, the wrapping GM override row, action states, and skin tokens.');
} finally {await browser.close()}
