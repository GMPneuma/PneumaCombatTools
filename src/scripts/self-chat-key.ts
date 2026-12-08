import {registerNativeWrapper} from "./native-wrappers.js";
import {registerSelfOperationCapture,selfUserFromContent} from "./self-chat-operation.js";

const MODULE="pneuma-combattools";
const pressed=new Set<string>();
export const selfChatHeld=():boolean=>pressed.size>0;
function isPrivateAreaMessage(row:object):boolean {
  const state=(row as {flags?:Record<string,{aoePrivate?:{source?:string};aoePrivateRequest?:unknown}>}).flags?.[MODULE];
  return !!(state?.aoePrivate?.source || state?.aoePrivateRequest);
}

function display():void {
  document.getElementById("pneuma-self-chat-held")?.remove();
  if(!selfChatHeld())return;
  const label=document.createElement("span");
  label.id="pneuma-self-chat-held";label.textContent="SELF chat — key held";
  label.className="pneuma-chat-button";
  label.dataset.chatRole="gm";label.dataset.chatKind="action";
  label.setAttribute("role","status");
  // Card-scoped themes do not inherit into the body-level overlay. Reuse their
  // public button tokens on each press instead of copying theme colors.
  const sample=document.querySelector<HTMLElement>('.chat-message .pneuma-chat-button[data-chat-role="gm"]')
    ??document.querySelector<HTMLElement>('.chat-message.pneuma-chat-card');
  if(sample){
    const skin=getComputedStyle(sample);
    for(const property of Array.from(skin))if(property.startsWith("--pneuma-chat-button-"))
      label.style.setProperty(property,skin.getPropertyValue(property));
  }
  document.body.append(label);
}
function clear():void {pressed.clear();display();}

/** Local creation-time override. Saved audiences on existing messages remain authoritative. */
export function registerSelfChatKey():void {
  game.keybindings!.register(MODULE,"holdSelfChat",{
    name:"Hold for SELF chat",hint:"While holding this key, new chat output from this client goes to Self. Hold through confirmation. Existing shared cards retain their audience.",
    editable:[{key:"AltLeft"},{key:"AltRight"}],restricted:false,
    reservedModifiers:["Alt","Control","Shift"],
    onDown:context=>{pressed.add(context.event.code);display();return false;},
    onUp:context=>{pressed.delete(context.event.code);display();return false;}
  });
  Hooks.once("ready",()=>{
    if(game.system?.id==="cyberpunk-red-core")void registerSelfOperationCapture(selfChatHeld).catch(error=>ui.notifications!.error("Self chat roll capture: "+String(error)));
    // Foundry ignores keybindings in text inputs. Track configured bindings there
    // too so ALT+Enter chat submission works, without swallowing native shortcuts.
    window.addEventListener("keydown",event=>{
      if(event.repeat)return;
      const bindings=game.keybindings!.get(MODULE,"holdSelfChat");
      if(bindings.some(binding=>binding.key===event.code&&(binding.modifiers??[]).every(modifier=>
        modifier==="Alt"?event.altKey:modifier==="Control"?event.ctrlKey||event.metaKey:modifier==="Shift"?event.shiftKey:false))){
        pressed.add(event.code);display();
      }
    },true);
    window.addEventListener("keyup",event=>{if(pressed.delete(event.code))display();},true);
    window.addEventListener("blur",clear);
    document.addEventListener("visibilitychange",()=>{if(document.hidden)clear();});
    registerNativeWrapper(game.settings!,"get",function(wrapped,namespace:string,key:string,options?:{document?:boolean}){
      if (!options?.document && selfChatHeld() && namespace === "core" && key === "rollMode") return "selfroll";
      return wrapped(namespace, key, options);
    },"MIXED");
    registerNativeWrapper(CONFIG.ChatMessage.documentClass,"createDocuments",function(wrapped,rows:object[]=[],options:object={}){
      const heldUser=selfChatHeld()?game.user?.id:undefined;
      const captured=rows.map(row=>{
        if(isPrivateAreaMessage(row))return row;
        const user=selfUserFromContent((row as {content?:unknown}).content)??heldUser;
        if(!user)return row;
        const copy=foundry.utils.deepClone(row) as Record<string,unknown>;
        copy.whisper=[user];copy.blind=false;
        const flags=(copy.flags as Record<string,any>|undefined)?.[MODULE];
        for(const state of [flags?.exchange,flags?.aoe?.exchange,flags?.manualRoll])if(state)state.rollMode="selfroll";
        return copy;
      });
      // Explicit audiences survive native creation even if ALT was released.
      return wrapped(captured,heldUser&&!rows.some(isPrivateAreaMessage)?{...options,rollMode:"selfroll"}:options);
    },"WRAPPER");
    Hooks.on("preCreateChatMessage",(message:ChatMessage,data:unknown,_options:unknown,userId:string)=>{
      if(isPrivateAreaMessage(message)) {
        const addressed=data as {whisper?:string[];blind?:boolean}|null;
        if(addressed?.whisper?.length)message.updateSource({whisper:addressed.whisper,blind:!!addressed.blind});
        return;
      }
      const recipient=selfUserFromContent(message.content)??(selfChatHeld()&&userId===game.user?.id?userId:undefined);
      if(recipient)message.updateSource({whisper:[recipient],blind:false});
    });
  });
}
