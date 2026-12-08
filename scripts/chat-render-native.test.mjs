
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {installChatRenderGuard} from "../dist/scripts/chat-render-guard.js";
import {installMockLibWrapper} from "./lib-wrapper-fixture.mjs";

const path = process.env.PNEUMA_FOUNDRY_V13_CHAT_SOURCE;
const source = path && await readFile(path, "utf8");
const options = {skip: !source && "Set PNEUMA_FOUNDRY_V13_CHAT_SOURCE to v13 client/applications/sidebar/tabs/chat.mjs"};

function fixture() {
  const method = name => {
    const start = source.indexOf("  async " + name + "(");
    assert.ok(start >= 0, "Missing native method " + name);
    return source.slice(start, source.indexOf("\n  /* -------------------------------------------- */", start));
  };
  globalThis.CSS = {escape:String};
  const game = {user:{id:"player"},messages:{contents:[]}};
  const Log = Function("game", [
    "return class Log {",
    "  rendered=true; isAtBottom=false; cards=[]; tail=Promise.resolve();",
    "  #lastId; #lastWhisper; #notificationsElement={querySelector:()=>null};",
    "  #overflowingDebounce() {}",
    "  #renderingQueue={add:(work,...args)=>{const next=this.tail.then(()=>work(...args));this.tail=next.catch(()=>{});return next;}};",
    "  element={querySelector:selector=>this.query(selector)};",
    "  query(selector){",
    "    if (selector==='.chat-log' || selector==='.chat-scroll .chat-log') return {append:row=>this.cards.push(row),querySelector:s=>this.query(s)};",
    "    const id=selector.match(/data-message-id=\"([^\"]+)\"/)?.[1];",
    "    return this.cards.find(card=>card.id===id);",
    "  }",
    "  scrollBottom(){}",
    "  static renderMessage(message){return message.renderHTML();}",
    "  async #rerenderMessage(message,row){const next=await message.renderHTML();this.cards.splice(this.cards.indexOf(row),1,next);}",
    ...["postOne", "updateMessage", "#postOne", "#updateMessage"].map(method),
    "}",
  ].join("\n"))(game);
  installMockLibWrapper();
  installChatRenderGuard(Log.prototype);
  const log = new Log();
  log.popout = new Log();
  let release;
  const pause = new Promise(resolve => release=resolve);
  const message = {id:"attack",visible:true,author:{id:"gm"},content:"waiting",
    async renderHTML(){await pause;return {id:this.id,html:this.content};}};
  game.messages.contents.push(message);
  return {release, log, message};
}

for (const updateFirst of [false, true]) test("v13 native chat queue keeps one latest card in the log and popout, update first="+updateFirst, options, async () => {
  const {release, log, message} = fixture();
  const first = updateFirst ? log.updateMessage(message) : log.postOne(message);
  await new Promise(setImmediate);
  message.content="resolved";
  const second = updateFirst ? log.postOne(message) : log.updateMessage(message);
  const third = log.updateMessage(message);
  release();
  await Promise.all([first, second, third]);
  for (const surface of [log, log.popout]) assert.deepEqual(surface.cards, [{id:"attack",html:"resolved"}]);
});
