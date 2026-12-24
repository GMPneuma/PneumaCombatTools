import {CombatForm} from "../combat-form.js";
import {MODULE} from "./availability.js";
import {customQuickhacks, QUICKHACKS, type CustomQuickhack} from "./catalog.js";

export class CustomQuickhackSettings extends CombatForm {
  constructor(){super({});}
  static override get DEFAULT_OPTIONS() { return { id: "pneuma-custom-quickhacks", window: { title: "Custom Quickhacks", resizable: true }, position: { width: 640, height: 440 }, form: { closeOnSubmit: true } }; }
  static override PARTS = { content: { template: "modules/"+MODULE+"/templates/custom-quickhacks.hbs", scrollable: [".pneuma-form-body", ".qh-workspace section"] } };
  protected override async _prepareContext(){return {hacks:customQuickhacks()};}
  #revealInvalid?: (id:string,field:"name"|"dv")=>void;
  #readEntries?: () => Record<string,unknown>;
  protected override bindForm(root: HTMLElement) {
    super.bindForm(root);
    const form = root.closest("form");
    if (form) form.noValidate = true;
    const list=root.querySelector<HTMLElement>("[data-hack-list]")!;
    const details=root.querySelector<HTMLElement>("[data-details]")!;
    const search=root.querySelector<HTMLInputElement>("[data-search]")!;
    const remove=root.querySelector<HTMLButtonElement>("[data-delete-hack]")!;
    const empty=details.querySelector<HTMLElement>("[data-empty-list]")!;
    const entries=()=>Array.from(details.querySelectorAll<HTMLFieldSetElement>("[data-entry]"));
    const nameOf=(row:HTMLElement)=>row.querySelector<HTMLInputElement>("[data-name]")!;
    let selected:HTMLFieldSetElement|undefined;
    function refresh(){
      const rows=entries();
      const query=search.value.trim().toLowerCase();
      const matches=rows.filter(row=>nameOf(row).value.toLowerCase().includes(query));
      if(!selected || !matches.includes(selected))selected=matches[0];
      rows.forEach(row=>{row.hidden=row!==selected;});
      empty.hidden=!!selected;
      empty.textContent=rows.length?"No matching quickhacks.":"Add a quickhack to get started.";
      remove.disabled=!selected;
      list.replaceChildren(...matches.map(row=>{
        const button=document.createElement("button");
        button.type="button";button.textContent=nameOf(row).value.trim()||"New quickhack";
        button.setAttribute("aria-pressed",String(row===selected));
        button.addEventListener("click",()=>{selected=row;refresh();list.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();});
        return button;
      }));
    }
    search.addEventListener("input",refresh);
    details.addEventListener("input",event=>{
      if((event.target as Element).matches("[data-name]")){search.value="";refresh();}
    });
    root.querySelector("[data-add-hack]")!.addEventListener("click",()=>{
      const template=root.querySelector<HTMLTemplateElement>("template")!;
      selected=template.content.firstElementChild!.cloneNode(true) as HTMLFieldSetElement;
      const id="custom-"+foundry.utils.randomID();
      selected.dataset.entry=id;
      selected.querySelectorAll("[name]").forEach(field => {
        field.setAttribute("name", field.getAttribute("name")+id);
      });
      details.append(selected);search.value="";refresh();nameOf(selected).focus();
    });
    remove.addEventListener("click",()=>{selected?.remove();refresh();});
    const save=root.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    this.#revealInvalid=(id,field)=>{
      selected=entries().find(row=>row.dataset.entry===id);
      search.value="";refresh();
      selected?.querySelector<HTMLInputElement>(field==="name" ? "[data-name]" : 'input[type="number"]')?.focus();
    };
    // Read all rows even when search hides them or a file picker is omitted from form data.
    this.#readEntries=()=>{
      const data:Record<string,unknown>={};
      for (const row of entries()) {
        const id=row.dataset.entry!;
        data["hackName-"+id]=nameOf(row).value;
        data["hackDV-"+id]=row.querySelector<HTMLInputElement>('input[type="number"]')!.value;
        data["hackDescription-"+id]=row.querySelector("textarea")!.value;
        const picker=row.querySelector<HTMLElement & {value?:string}>("file-picker")!;
        data["hackIcon-"+id]=picker.querySelector("input")?.value ?? picker.value;
      }
      return data;
    };
    save.addEventListener("click",async event=>{
      event.preventDefault();
      if (save.disabled) return;
      save.disabled=true;
      try {
        await this.saveForm(event,{});
      } catch (error) {
        ui.notifications!.error(error instanceof Error ? error.message : String(error));
        return;
      } finally {
        save.disabled=false;
      }
      ui.notifications!.info("Custom quickhacks saved.");
      await this.close();
    });
    refresh();
  }

  protected override async saveForm(_event:Event,data:Record<string,unknown>){
    if(!game.user?.isGM)throw Error("Only a GM can save custom quickhacks.");
    data=this.#readEntries?.() ?? data;
    const next:CustomQuickhack[]=[];
    const names=new Set(QUICKHACKS.map(h=>h.name.toLowerCase()));
    for(const key of Object.keys(data).filter(k=>k.startsWith("hackName-"))) {
      const id=key.slice("hackName-".length);
      const name=String(data[key]??"").trim(), description=String(data["hackDescription-"+id]??"").trim();
      const dv=Number(data["hackDV-"+id]);
      if(!name || names.has(name.toLowerCase())){
        this.#revealInvalid?.(id,"name");
        throw Error(name ? `A quickhack named "${name}" already exists. Choose another name.` : "Enter a name for the selected quickhack.");
      }
      if(!Number.isSafeInteger(dv) || dv<=0){
        this.#revealInvalid?.(id,"dv");
        throw Error(`Enter a positive whole-number DV for "${name}".`);
      }
      names.add(name.toLowerCase());
      const img=String(data["hackIcon-"+id]??"").trim();
      next.push({id,name,dv,description,...(img?{img}:{})});
    }
    const manager=this.element?.querySelector<HTMLElement>(".pneuma-quickhack-manager");
    if (manager) manager.inert=true;
    try {
      await game.settings!.set(MODULE,"customQuickhacks",next);
    } finally {
      if (manager) manager.inert=false;
    }
    const saved=game.settings!.get(MODULE,"customQuickhacks");
    if (!Array.isArray(saved) || saved.length!==next.length || next.some((hack,i)=>{
      const row=saved[i];
      return !row || row.id!==hack.id || row.name!==hack.name || row.dv!==hack.dv ||
        row.description!==hack.description || row.img!==hack.img;
    })) throw Error("Foundry did not confirm the saved quickhacks. Your edits are still open.");
  }
}
