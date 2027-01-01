import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage({viewport:{width:740,height:1000}});
 await page.route('http://fixture.test/**',async route=>{
   const pathname=new URL(route.request().url()).pathname;
   if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><main></main>'});
   if(!pathname.startsWith('/scripts/'))return route.abort();
   return route.fulfill({contentType:'text/javascript',body:await readFile('dist'+pathname)});
 });
 await page.goto('http://fixture.test/');
 await page.setContent('<main><div class="form-group"><label>Close Combat Armor Rules</label><button data-key="pneuma-combattools.closeArmorMenu"></button></div><div class="form-group"><label>DeathSave Homebrew</label><button data-key="pneuma-combattools.homebrewMenu"></button></div></main>');
 await page.addStyleTag({content:await readFile('dist/styles/homebrew-badge.css','utf8')});
 await page.evaluate(async()=>{
   window.foundry={applications:{api:{ApplicationV2:class {_attachPartListeners(){}},HandlebarsApplicationMixin:Base=>Base}},utils:{getRoute:path=>path}};
   const {groupModuleSettings}=await import('/scripts/settings-layout.js');
   for(let render=0;render<2;render++) groupModuleSettings(document.querySelector('main'));
 });
 assert.match(await page.getByRole('img',{name:"Pneuma's Homebrew"}).getAttribute('src'),/pneuma-homebrew.png$/);
 assert.equal(await page.locator('label:has-text("DeathSave Homebrew") .fa-beer-mug-empty').count(),1);
 await page.setContent('<style>body{font:14px Arial;background:#eee;padding:16px}section{width:620px;margin-bottom:20px}input,select,button{box-sizing:border-box;height:28px}button{cursor:pointer}.form-group{display:flex;flex-wrap:wrap;align-items:center;margin:8px 0}.form-group>label{flex:3}.form-fields{display:flex;flex:2}.notes{color:#555;font-size:12px}.sheet-footer>*{flex:1}</style><section class="pneuma-combat-settings"><fieldset><legend>Evasion</legend><div class="form-group"><label>Hide attack weapon names for NPCs</label><input type="checkbox"></div><div class="form-group"><label>Ranged Evasion</label><div class="form-fields pneuma-evasion-controls"><select><option>Homebrew</option></select><button><i>≡</i> Homebrew</button></div></div></fieldset></section><section id="pneuma-quickhack-settings"></section><section id="pneuma-custom-statuses"></section>');
 await page.addStyleTag({content:await readFile('dist/styles/pneuma-combattools.css','utf8')});
 await page.addScriptTag({path:fileURLToPath(import.meta.resolve('handlebars/dist/handlebars.js'))});
 await page.evaluate(async({quick,custom})=>{
   window.foundry={applications:{api:{ApplicationV2:class {_attachPartListeners(){}},HandlebarsApplicationMixin:Base=>Base}},data:{fields:{ObjectField:class {}}}};
   const menus=new Map();
   window.saved={};
   window.game={user:{isGM:true},settings:{register(){},registerMenu:(_m,key,menu)=>menus.set(key,menu),
     get:(_m,k)=>k==='quickhackMode'?'raw':false,set:async(_m,k,v)=>{saved[k]=v;}},i18n:{format:k=>k}};
   Handlebars.registerHelper('checked',v=>v?'checked':'');
   Handlebars.registerHelper('localize',s=>s);
   Handlebars.registerHelper('selectOptions',(choices,options)=>new Handlebars.SafeString(Object.entries(choices).map(([v,t])=>'<option value="'+v+'"'+(v===options.hash.selected?' selected':'')+'>'+t+'</option>').join('')));
   const {registerQuickhackSettings}=await import('/scripts/quickhack/settings.js');
   const {CombatForm}=await import('/scripts/combat-form.js');
   registerQuickhackSettings(()=>{});
   const Form=menus.get('quickhackMessages').type,app=new Form();
   const form=document.createElement('form');
   form.id=Form.DEFAULT_OPTIONS.id;
   form.className='application pneuma-combat-form';
   form.style.cssText='display:flex;flex-direction:column;height:220px;width:480px';
   document.querySelector('#pneuma-quickhack-settings').replaceWith(form);
   form.innerHTML='<div class="window-content">'+Handlebars.compile(quick)(await app._prepareContext())+'</div>';
   app._attachPartListeners('content',form.firstElementChild,{});
   form.addEventListener('click',event=>{if(event.target.closest('button[type=submit]'))event.preventDefault();});
   form.addEventListener('submit',async event=>{
     event.preventDefault();
     const values=Object.fromEntries(new FormData(form));
     values.requireNeuroport=form.elements.requireNeuroport.checked;
     await CombatForm.DEFAULT_OPTIONS.form.handler.call(app,event,form,{object:values});
   });
   document.querySelector('#pneuma-custom-statuses').innerHTML=Handlebars.compile(custom)({tabs:[{id:'custom',active:true,isCustom:true,rows:[{id:'jail',name:'In Jail',img:'modules/pneuma-combattools/styles/in-jail.svg'}]}]});
 },{quick:await readFile('dist/templates/quickhack-settings.hbs','utf8'),custom:await readFile('dist/templates/custom-statuses.hbs','utf8')});
 const form=page.locator('form.application'),body=form.locator('.pneuma-form-body'),save=form.getByRole('button',{name:'Save'});
 await form.locator('[name=mode]').selectOption('owned');
 await form.locator('[name=requireNeuroport]').check();
 const before=await save.boundingBox();
 assert.ok(await body.evaluate(node=>{node.scrollTop=node.scrollHeight;return node.scrollTop>0;}));
 assert.deepEqual(await save.boundingBox(),before);
 await save.focus();
 assert.ok(await save.evaluate(node=>{
   const button=node.getBoundingClientRect(),window=node.form.getBoundingClientRect();
   return button.bottom+2<=window.bottom && button.right+2<=window.right;
 }));
 await save.press('Enter');
 await page.waitForFunction(()=>saved.quickhackMode==='owned' && saved.quickhackRequireNeuroport===true && saved.quickhackRouting);
 assert.equal(await page.locator('#pneuma-quickhack-settings fieldset').count(),3);
 assert.equal(await page.locator('#pneuma-quickhack-settings select').count(),7);
 assert.equal(await page.getByLabel('Status name',{exact:true}).inputValue(),'In Jail');
 const button=await page.locator('.pneuma-evasion-controls button').boundingBox();assert.equal(button.height,28);
 const label=await page.locator('.pneuma-combat-settings label').first().boundingBox();assert.ok(label.height<25,'Long checkbox label stays on one line with available space');
 await page.evaluate(()=>{
 const group=document.querySelector('.pneuma-combat-settings fieldset');
 group.insertAdjacentHTML('beforeend','<div class="form-group"><label>Critical injuries</label><button data-key="pneuma-combattools.criticalInjuries"><i>▦</i> Configure damage types</button><p class="notes">Choose which damage types allow critical injuries.</p></div><div class="form-group"><label>Injury damage: turn-end HUD reminder</label><div class="form-fields"><input type="checkbox"></div><p class="notes">Remind owners and GM about unpaid damage cards.</p></div><div class="form-group"><label>Custom Cyberpunk statuses</label><button data-key="pneuma-combattools.customStatusesMenu"><i>☷</i> Edit custom statuses</button></div>');
 });
 for(const width of [620,480]) {
 await page.locator('.pneuma-combat-settings').evaluate((el,width)=>el.style.width=width+'px',width);
 for(const button of await page.locator('.pneuma-combat-settings button[data-key]').all()) {
  const box=await button.boundingBox();assert.equal(box.height,28);
  assert.ok(await button.evaluate(el=>el.scrollWidth<=el.clientWidth),'Button text fits');
 }
 const aligned=await page.locator('.pneuma-combat-settings .form-group').evaluateAll(rows=>rows.every(row=>{
  const label=row.querySelector(':scope > label').getBoundingClientRect();
  const control=row.querySelector(':scope > button, :scope > input, :scope > .form-fields').getBoundingClientRect();
  return Math.abs((label.y+label.height/2)-(control.y+control.height/2))<2;
 }));assert.ok(aligned,'Controls remain on the label row');
 }
 await page.locator('.pneuma-combat-settings').evaluate(el=>el.style.width='620px');

 await page.evaluate(async template=>{
   customElements.define('file-picker',class extends HTMLElement {
     static formAssociated=true;
     #internals=this.attachInternals();
     get name(){return this.getAttribute('name');}
     connectedCallback(){
       this.#internals.setFormValue(this.getAttribute('value') ?? '');
       this.append(document.createElement('input'));
       this.firstElementChild.value=this.getAttribute('value') ?? '';
       this.firstElementChild.addEventListener('input',event=>this.#internals.setFormValue(event.target.value));
     }
   });
   const {CustomQuickhackSettings}=await import('/scripts/quickhack/custom-settings.js');
   let id=0;
   foundry.utils={randomID:()=>String(++id)};
   window.notices=[];window.writes=0;
   window.ui={notifications:{info:text=>notices.push(text),error:text=>notices.push(text)}};
   const get=game.settings.get;
   game.settings.get=(module,key)=>key==='customQuickhacks' ? saved[key] : get(module,key);
   game.settings.set=async(module,key,value)=>{
     writes++;
     if(window.cancelWrite)return;
     if(window.rejectWrite)throw Error('World update rejected');
     saved[key]=structuredClone(value);
   };
   window.renderCustomQuickhacks=async()=>{
     document.querySelector('#pneuma-custom-quickhacks')?.remove();
     const app=new CustomQuickhackSettings(),form=document.createElement('form');
     form.id=CustomQuickhackSettings.DEFAULT_OPTIONS.id;
     form.innerHTML=Handlebars.compile(template)(await app._prepareContext());
     document.body.append(form);
     app.element=form;
     app.close=async()=>form.remove();
     app.bindForm(form.firstElementChild);
     // Exercise the real button without supplying a substitute form handler.
     form.addEventListener('submit',event=>event.preventDefault());
   };
   await renderCustomQuickhacks();
 },await readFile('dist/templates/custom-quickhacks.hbs','utf8'));
 const manager=page.locator('#pneuma-custom-quickhacks');
 await manager.getByRole('button',{name:'Add',exact:true}).click();
 await manager.getByRole('textbox',{name:'Name',exact:true}).fill('Cold Boot');
 await manager.getByRole('spinbutton',{name:'DV'}).fill('9');
 await manager.getByRole('textbox',{name:'Description'}).fill('Restart the display.');
 await manager.locator('file-picker input').fill('icons/cold-boot.webp');
 await manager.getByRole('button',{name:'Save Changes'}).click();
 await manager.waitFor({state:'detached'});
 assert.equal(await page.evaluate(()=>writes),1);
 assert.deepEqual(await page.evaluate(()=>saved.customQuickhacks),[
   {id:'custom-1',name:'Cold Boot',dv:9,description:'Restart the display.',img:'icons/cold-boot.webp'},
 ]);
 await page.evaluate(()=>renderCustomQuickhacks());
 assert.equal(await manager.getByRole('textbox',{name:'Name',exact:true}).inputValue(),'Cold Boot');
 assert.equal(await manager.locator('file-picker').getAttribute('value'),'icons/cold-boot.webp');
 const saveHacks=manager.getByRole('button',{name:'Save Changes'});
 const name=manager.getByRole('textbox',{name:'Name',exact:true});
 const dv=manager.getByRole('spinbutton',{name:'DV'});
 await manager.getByRole('button',{name:'Add',exact:true}).click();
 await name.fill('cold boot');
 await dv.fill('8');
 await manager.getByRole('searchbox').fill('Cold');
 await manager.locator('[data-hack-list] button').first().click();
 await saveHacks.click();
 assert.match(await page.evaluate(()=>notices.at(-1)),/already exists/);
 assert.equal(await name.inputValue(),'cold boot');
 await name.fill('Screen Freeze');
 await dv.fill('');
 await manager.getByRole('searchbox').fill('Boot');
 await saveHacks.click();
 assert.match(await page.evaluate(()=>notices.at(-1)),/DV.*Screen Freeze/);
 assert.equal(await page.evaluate(()=>writes),1);
 await dv.fill('10');
 await manager.getByRole('searchbox').fill('Boot');
 await page.evaluate(()=>window.cancelWrite=true);
 await saveHacks.click();
 assert.match(await page.evaluate(()=>notices.at(-1)),/did not confirm/);
 await page.evaluate(()=>{window.cancelWrite=false;window.rejectWrite=true;});
 await saveHacks.click();
 assert.match(await page.evaluate(()=>notices.at(-1)),/World update rejected/);
 await page.evaluate(()=>window.rejectWrite=false);
 await saveHacks.press('Enter');
 await manager.waitFor({state:'detached'});
 assert.deepEqual(await page.evaluate(()=>saved.customQuickhacks.map(h=>[h.name,h.dv,h.img??''])),[
   ['Cold Boot',9,'icons/cold-boot.webp'],['Screen Freeze',10,'']
 ]);
 await page.evaluate(()=>renderCustomQuickhacks());
 await manager.getByRole('button',{name:'Remove selected'}).click();
 await manager.getByRole('button',{name:'Remove selected'}).click();
 await manager.getByRole('button',{name:'Save Changes'}).click();
 await manager.waitFor({state:'detached'});
 assert.deepEqual(await page.evaluate(()=>saved.customQuickhacks),[]);
 await page.setContent(`<div class="form-group"><div class="form-fields">
   <select name="pneuma-combattools.evasionEligibility"><option value="raw">RAW</option><option value="custom">Homebrew</option><option value="none">None</option></select>
   </div></div><div class="form-group"><button data-key="pneuma-combattools.configureEvasion">Configure</button></div>
   <input type="checkbox" name="pneuma-combattools.npcAutoEvasion">`);
 await page.evaluate(async()=>{
   window.Hooks={on(name,fn){if(name==='renderSettingsConfig')fn({},document.body);}};
   const {registerEvasionSettings}=await import('/scripts/evasion-settings.js');
   registerEvasionSettings();
 });
 const npc=page.getByRole('checkbox'),mode=page.getByRole('combobox');
 assert.equal(await npc.isEnabled(),true);
 await mode.selectOption('custom');
 await npc.check({timeout:2000});
 await mode.selectOption('none');
 assert.equal(await npc.isDisabled(),true);
 await mode.selectOption('custom');
 assert.equal(await npc.isEnabled(),true);
 assert.equal(await npc.isChecked(),true);
 await page.setContent(`<div class="pneuma-bar-settings-body"><select name="pneuma-combattools.combatBarArtwork">
   <option value="actor">Actor</option><option value="token">Token</option></select>
   <div class="form-group"><input type="checkbox" name="pneuma-combattools.combatBarUnlinkedTokenArt"></div></div>`);
 await page.evaluate(async template=>{
   Handlebars.registerHelper('eq',(a,b)=>a===b);
   document.body.insertAdjacentHTML('beforeend',Handlebars.compile(template)({
     rootId:'test',settings:[{field:{name:'pneuma-combattools.combatBarTurnGlow',label:'Current turn glow'},value:'#ffcf33'}]
   }));
   const {CombatBarSettings}=await import('/scripts/combat-bar-settings.js');
   game.settings.settings=new Map([
    ['pneuma-combattools.combatBarTurnGlow',{scope:'user',type:String}],
    ['pneuma-combattools.combatBarArtwork',{scope:'user',type:String,choices:{actor:'Actor',token:'Token'}}],
    ['pneuma-combattools.combatBarUnlinkedTokenArt',{scope:'user',type:Boolean}]
   ]);
   game.settings.get=(_m,key)=>saved[key];
   game.settings.set=async(_m,key,value)=>{saved[key]=value;};
   new CombatBarSettings().bindForm(document.body);
 },await readFile('dist/templates/combat-bar-settings.hbs','utf8'));
 const glow=page.getByLabel('Current turn glow');
 assert.equal(await glow.inputValue(),'#ffcf33');
 await glow.fill('#00ccff');
 assert.equal(await page.evaluate(()=>saved.combatBarTurnGlow),'#00ccff');
 const source=page.getByRole('combobox'),unlinked=page.locator('input[type=checkbox]');
 await unlinked.check();
 await source.selectOption('token');
 assert.equal(await unlinked.isVisible(),false);
 assert.deepEqual(await page.evaluate(()=>[saved.combatBarArtwork,saved.combatBarUnlinkedTokenArt]),['token',true]);
 await source.selectOption('actor');
 assert.equal(await unlinked.isVisible(),true);
 assert.equal(await unlinked.isChecked(),true);
 console.log('Settings subform browser checks passed.');
} finally {await browser.close();}
