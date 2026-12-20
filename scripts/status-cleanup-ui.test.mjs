import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const browser = await chromium.launch({headless:true});
try {
  const page = await browser.newPage({viewport:{width:550,height:590}});
  await page.route('http://fixture.test/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({contentType:'text/html',body:'<!doctype html><main></main>'});
    if (!path.startsWith('/scripts/')) return route.abort();
    return readFile('dist'+path).then(body => route.fulfill({contentType:'text/javascript',body}));
  });
  await page.goto('http://fixture.test/');
  await page.addStyleTag({content:await readFile('dist/styles/pneuma-combattools.css','utf8')});
  await page.addStyleTag({content:'body{font:14px Arial;margin:8px}form{display:flex;flex-direction:column;height:530px;max-width:520px}button{padding:6px}'});
  await page.addScriptTag({path:fileURLToPath(import.meta.resolve('handlebars/dist/handlebars.js'))});
  await page.evaluate(async template => {
    const form = document.createElement('form');
    form.className = 'application pneuma-combat-form';
    document.querySelector('main').append(form);
    Handlebars.registerHelper('checked', value => value ? 'checked' : '');
    const render = Handlebars.compile(template);
    const collection = rows => Object.assign(rows,{get:id=>rows.find(row=>row.id===id)});
    const getProperty = (object,path) => path.split('.').reduce((value,key)=>value?.[key],object);
    globalThis.foundry = {
      applications:{api:{
        ApplicationV2:class {
          async render() {
            form.innerHTML = '<div class="window-content">'+render(await this._prepareContext())+'</div>';
            this.bindForm(form.firstElementChild);
          }
        },
        HandlebarsApplicationMixin:Base=>Base,
      }},
      utils:{getProperty},
    };
    globalThis.Hooks = {on(){},once(){}};
    const actor = {id:'solo',uuid:'Actor.solo',name:'Solo <one>',items:[],effects:collection([])};
    const injury = {id:'injury',uuid:'Actor.solo.Item.injury',name:'Broken Arm',type:'criticalInjury'};
    const effect = {id:'prone',uuid:'Actor.solo.ActiveEffect.prone',name:'Prone',parent:actor,statuses:new Set(['prone']),
      flags:{'pneuma-combattools':{endWithCombat:'ended'}}};
    actor.items.push(injury);
    actor.effects.push(effect);
    const templates = collection(Array.from({length:16},(_,i)=>({id:'blast'+i,uuid:'Scene.warehouse.MeasuredTemplate.blast'+i,
      hidden:true,t:'circle',x:i*100,y:150,flags:{'pneuma-combattools':{areaCombat:null}}})));
    templates.push({id:'native',uuid:'Scene.warehouse.MeasuredTemplate.native',t:'circle',x:1600,y:150});
    const region = {id:'stairs',uuid:'Scene.warehouse.Region.stairs',name:'Stairs'};
    const scene = {id:'warehouse',name:'Warehouse',templates,tokens:[],regions:collection([region]),
      async deleteEmbeddedDocuments(type,ids) {
        if (type !== 'MeasuredTemplate') throw Error('Unexpected scene document type');
        return ids.map(id => this.templates.splice(this.templates.findIndex(row=>row.id===id),1)[0]);
      }};
    const net = {id:'net',name:'Architecture',templates:[],tokens:[],regions:[{id:'root',uuid:'Scene.net.Region.root',name:'Root Floor'}],
      flags:{'pneuma-nettools':{sourceArchitecture:'Item.arch'}}};
    globalThis.game = {user:{isGM:true},actors:[actor],scenes:[scene,net],combats:new Map(),time:{worldTime:10}};
    const {StatusCleanup} = await import('/scripts/status-cleanup.js');
    const {CombatForm} = await import('/scripts/combat-form.js');
    form.id = StatusCleanup.DEFAULT_OPTIONS.id;
    const app = new StatusCleanup();
    form.addEventListener('submit',event=>{
      event.preventDefault();
      void CombatForm.DEFAULT_OPTIONS.form.handler.call(app,event,form,{object:{effects:new FormData(form).getAll('effects')}});
    });
    await app.render();
    window.openEncounterCleanup = async () => {
      templates[0].flags['pneuma-combattools'].areaCombat = 'ended';
      await new StatusCleanup({combat:'ended',actors:[actor.uuid],label:'Ended encounter'}).render();
    };
  },await readFile('dist/templates/status-cleanup.hbs','utf8'));

  const submit = page.getByRole('button',{name:'Remove selected'});
  const injury = page.getByRole('checkbox',{name:/Broken Arm/});
  const prone = page.getByRole('checkbox',{name:/Prone/});
  const lastTemplate = page.locator('[value="Scene.warehouse.MeasuredTemplate.blast15"]');
  const effectsTab = page.getByRole('tab',{name:/^Effects/});
  const scenesTab = page.getByRole('tab',{name:/^Scenes/});
  const allForSolo = page.getByRole('checkbox',{name:'Select all for Solo <one>'});
  const allForWarehouse = page.getByRole('checkbox',{name:'Select all for Warehouse'});
  assert.equal(await effectsTab.getAttribute('aria-selected'),'true');
  assert.equal(await page.getByRole('heading',{name:'Solo <one>'}).count(),1);
  assert.equal(await page.getByRole('heading',{name:'Warehouse'}).count(),0);
  assert.equal(await injury.isDisabled(),true);
  assert.equal(await prone.isChecked(),true);
  assert.equal(await allForSolo.isChecked(),true);
  assert.equal(await page.getByRole('status').innerText(),'1 selected');
  await effectsTab.focus();
  await effectsTab.press('ArrowRight');
  assert.equal(await scenesTab.getAttribute('aria-selected'),'true');
  assert.equal(await page.getByRole('heading',{name:'Warehouse'}).count(),1);
  assert.equal(await page.getByText('Stairs').count(),0);
  assert.equal(await page.locator('[value="Scene.warehouse.MeasuredTemplate.native"]').count(),0);
  await allForWarehouse.check();
  assert.equal(await lastTemplate.isChecked(),true);
  assert.equal(await page.getByRole('status').innerText(),'17 selected');
  assert.equal(await page.evaluate(()=>new FormData(document.querySelector('form')).getAll('effects').length),17);
  await lastTemplate.uncheck();
  assert.equal(await allForWarehouse.evaluate(input=>input.indeterminate),true);
  await page.getByRole('button',{name:'Deselect all'}).click();
  assert.equal(await submit.isDisabled(),true);
  await lastTemplate.check();
  await effectsTab.click();
  await page.getByLabel('Allow removal of permanent critical injuries').check();
  assert.equal(await injury.isEnabled(),true);
  assert.equal(await injury.isChecked(),false);
  assert.equal(await prone.isChecked(),false);
  await allForSolo.check();
  assert.equal(await injury.isChecked(),true);
  assert.equal(await prone.isChecked(),true);
  await allForSolo.uncheck();
  assert.equal(await injury.isChecked(),false);
  assert.equal(await prone.isChecked(),false);
  await scenesTab.click();
  await page.getByRole('button',{name:'Refresh list'}).click();
  assert.equal(await scenesTab.getAttribute('aria-selected'),'true');
  assert.equal(await lastTemplate.isChecked(),true);
  await lastTemplate.scrollIntoViewIfNeeded();
  assert.ok((await submit.boundingBox()).y < 590);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await submit.click();
  await page.getByText('Warehouse: cleared Combat Tools attack template (hidden)').waitFor();
  assert.equal(await lastTemplate.count(),0);
  assert.equal(await page.getByRole('status').innerText(),'0 selected');
  await page.evaluate(()=>window.openEncounterCleanup());
  assert.equal(await effectsTab.getAttribute('aria-selected'),'true');
  await scenesTab.click();
  assert.equal(await page.getByRole('checkbox',{name:/Attack template/i}).count(),1);
  console.log('Artifact Cleanup browser fixture passed');
} finally {
  await browser.close();
}
