import {cprModuleURL} from "./cpr-module-url.js";
import {registerNativeWrapper} from "./native-wrappers.js";

const recipients=new WeakMap<object,string>();
export const selfOperationUser=(operation:unknown):string|undefined=>
  operation&&typeof operation==="object"?recipients.get(operation):undefined;
export function tagSelfOperation(operation:object,user:string):void {recipients.set(operation,user);}
export function selfUserFromContent(content:unknown):string|undefined {
  return typeof content==="string"?content.match(/data-pneuma-self-user="([a-zA-Z0-9_-]+)"/)?.[1]:undefined;
}
export function markSelfContent(html:string,operation:unknown):string {
  const user=selfOperationUser(operation);
  return user?html.replace(/^(\s*<[\w-]+)/,`$1 data-pneuma-self-user="${user}"`):html;
}

/** Carry SELF through asynchronous native chat rendering using the individual roll. */
export function installSelfOperationCapture(rollPrototype:object,chat:object,held:()=>boolean):void {
  const capture = (roll:object) => { if (held() && game.user?.id) tagSelfOperation(roll, game.user.id); };
  for (const method of ["handleRollDialog", "roll"]) {
    registerNativeWrapper(rollPrototype, method, function(wrapped, ...args:unknown[]) {
      capture(this);
      return wrapped(...args);
    }, "WRAPPER");
  }
  for (const hook of ["renderCPRRollDialog", "renderCPRRoleRollDialog"] as const) {
    Hooks.on(hook, (app, html) => {
      const confirm = html.querySelector('button[data-action="confirm"]');
      confirm?.addEventListener("click", () => { if (app.rollData) capture(app.rollData); }, {capture:true});
    });
  }
  registerNativeWrapper(chat, "RenderRollCard", async function(wrapped,roll: {render:()=>Promise<string>; _tableRoll?:Roll}) {
    const user = selfOperationUser(roll);
    if (!user) return wrapped(roll);
    const renderedRoll = roll._tableRoll ?? roll;
    const descriptor = Object.getOwnPropertyDescriptor(renderedRoll, "render");
    const render = renderedRoll.render.bind(renderedRoll);
    // CPR puts the result of render() inside the card before creating the message.
    Object.defineProperty(renderedRoll, "render", {configurable:true, value:async () => markSelfContent(await render(), roll)});
    try { return await wrapped(roll); }
    finally {
      if (descriptor) Object.defineProperty(renderedRoll, "render", descriptor);
      else Reflect.deleteProperty(renderedRoll, "render");
    }
  }, "WRAPPER");
}

export async function registerSelfOperationCapture(held:()=>boolean):Promise<void> {
  const [rolls,chat] = await Promise.all([import(cprModuleURL("modules/rolls/cpr-rolls.js")),import(cprModuleURL("modules/chat/cpr-chat.js"))]);
  installSelfOperationCapture(rolls.CPRRoll.prototype,chat.default,held);
}
