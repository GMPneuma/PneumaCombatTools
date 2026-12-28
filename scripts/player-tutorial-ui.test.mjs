import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {chromium} from "playwright";
import Handlebars from "handlebars";

const browser = await chromium.launch({headless: true});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("http://fixture.test/**", async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/") return route.fulfill({contentType: "text/html", body: '<main id="pneuma-player-tutorial" class="pneuma-combat-form" style="width:480px;height:490px;display:flex;flex-direction:column"></main>'});
    if (/^\/modules\/pneuma-combattools\/styles\/tutorial\/[a-z]+\.png$/.test(path)) {
      return route.fulfill({contentType: "image/png", body: await readFile(path.replace("/modules/pneuma-combattools", "dist"))});
    }
    if (!["/scripts/player-tutorial.js", "/scripts/combat-form.js"].includes(path)) return route.abort();
    await route.fulfill({contentType: "text/javascript", body: await readFile("dist" + path)});
  });
  await page.goto("http://fixture.test/");
  // Simulate conflicting sheet and control colors from a surrounding theme.
  await page.addStyleTag({content: `
    body { margin: 0; font: 14px Arial; }
    * { box-sizing: border-box; }
    main, h3, p, small, legend, select, option, button, button:hover, .sheet-footer span {
      color: white; background: white;
    }
  `});
  await page.addStyleTag({path: "dist/styles/pneuma-combattools.css"});
  await page.addStyleTag({content: `
    button[data-demo]:not([data-demo="repeat"]):is(:hover, :focus, :active) {
      background: #ccc !important; box-shadow: inset 0 0 0 100px #ccc !important;
    }
  `});
  // Only the current user's completion flag is available.
  const context = await page.evaluate(async () => {
    window.writes = [];
    window.game = {user: {isGM: false, getFlag: () => false, setFlag: async (...args) => writes.push(args)}};
    window.foundry = {utils: {getRoute: path => "/" + path}, applications: {api: {
      ApplicationV2: class {close() {document.querySelector("main").remove();}},
      HandlebarsApplicationMixin: base => base,
    }}};
    const {PlayerTutorial} = await import("/scripts/player-tutorial.js");
    window.app = new PlayerTutorial();
    return app._prepareContext();
  });
  const template = Handlebars.compile(await readFile("dist/templates/player-tutorial.hbs", "utf8"));
  await page.evaluate(html => {
    const root = document.querySelector("main");
    root.innerHTML = html;
    app.bindForm(root.firstElementChild);
  }, template(context));
  const button = name => page.getByRole("button", {name, exact: true});
  const click = name => button(name).click({timeout: 2000});

  const visible = page.locator("[data-lesson]:visible");
  assert.equal(await page.locator("img").count(), 15);
  const checkContrast = () => page.evaluate(() => {
    function luminance(rgb) {
      const [r, g, b] = rgb.match(/[\d.]+/g).map(value => {
        const c = Number(value) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return r * 0.2126 + g * 0.7152 + b * 0.0722;
    }
    for (const el of document.querySelectorAll("h3,p,legend,small,select,option,[data-progress],button")) {
      if (el.closest("[hidden]")) continue;
      if (el.closest(".lesson-shot")) {
        if (getComputedStyle(el).opacity !== "0" || getComputedStyle(el.parentElement).boxShadow === "none") throw Error(el.title);
        continue;
      }
      let parent = el;
      while (getComputedStyle(parent).backgroundColor === "rgba(0, 0, 0, 0)") parent = parent.parentElement;
      const ink = luminance(getComputedStyle(el).color);
      const bg = luminance(getComputedStyle(parent).backgroundColor);
      const ratio = (Math.max(ink, bg) + 0.05) / (Math.min(ink, bg) + 0.05);
      if (!(ratio >= 4.5)) throw Error(el.tagName + " " + el.textContent + " contrast " + ratio);
    }
  });
  await page.evaluate(async () => {
    await Promise.all(Array.from(document.images, image => image.decode()));
    for (const width of [480, 350]) {
      document.querySelector("main").style.width = width + "px";
      for (const example of document.querySelectorAll("[data-example]")) {
        const lesson = example.closest("[data-lesson]");
        const hidden = lesson.hidden;
        lesson.hidden = false;
        const image = example.querySelector("img").getBoundingClientRect();
        for (const button of example.querySelectorAll("button")) {
          const rect = button.getBoundingClientRect();
          if (!rect.width || rect.left < image.left || rect.right > image.right ||
              rect.top < image.top || rect.bottom > image.bottom) throw Error(button.title);
        }
        lesson.hidden = hidden;
      }
    }
  });
  for (const theme of ["light", "dark"]) {
    await page.evaluate(theme => {
      document.body.style.setProperty("--color-scheme", theme);
      Object.assign(document.querySelector("main").style, {width: "516px", height: "624px"});
    }, theme);
    for (let index = 0; index < 14; index++) {
      await page.locator("select").selectOption({index});
      await checkContrast();
      for (const target of await visible.locator(".lesson-shot button").all()) {
        await target.focus();
        await target.hover();
        if (theme === "light" && [2, 3].includes(index) && process.env.PNEUMA_TUTORIAL_PREVIEW) {
          await visible.locator(".lesson-shot").screenshot({path: process.env.PNEUMA_TUTORIAL_PREVIEW + "hover-" + index + ".png"});
        }
        const box = await target.boundingBox();
        const clip = {x: Math.ceil(box.x) + 4, y: Math.ceil(box.y) + 4, width: Math.floor(box.width) - 9, height: Math.floor(box.height) - 9};
        const hovered = await page.screenshot({clip});
        const bare = await page.screenshot({clip, style: ".lesson-highlight { visibility: hidden !important; }"});
        // Chromium may resample antialiased edges when a layer disappears.
        const difference = await page.evaluate(async sources => {
          const pixels = await Promise.all(sources.map(async src => {
            const img = new Image();
            img.src = src;
            await img.decode();
            const canvas = document.createElement("canvas");
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0);
            return ctx.getImageData(0, 0, img.width, img.height).data;
          }));
          return pixels[0].reduce((sum, n, i) => sum + Math.abs(n - pixels[1][i]), 0) / pixels[0].length;
        }, [hovered, bare].map(png => "data:image/png;base64," + png.toString("base64")));
        assert.ok(difference < 1, "Screenshot color difference at step " + (index + 1) + " was " + difference);
        await page.mouse.move(0, 0);
        await target.blur();
      }
      if (index === 3 && process.env.PNEUMA_TUTORIAL_PREVIEW) {
        await page.locator("main").screenshot({path: process.env.PNEUMA_TUTORIAL_PREVIEW + theme + ".png"});
      }
      if (index === 6) {
        if (theme === "dark" && process.env.PNEUMA_TUTORIAL_PREVIEW) {
          await page.locator("main").screenshot({path: process.env.PNEUMA_TUTORIAL_PREVIEW + "preview.png"});
        }
        await button("Evade").hover();
        await checkContrast();
        await click("Evade");
        await checkContrast();
      }
    }
  }
  await page.locator("select").selectOption({index: 0});
  assert.ok(await button("Back").isDisabled());
  assert.equal(await page.locator("[data-action],[data-message-id],[data-chat-action]").count(), 0);
  // Reading alone must reach the end without any simulated action.
  for (let step = 1; step <= 14; step++) {
    assert.equal(await visible.count(), 1);
    assert.equal(await page.locator("[data-progress]").innerText(), step + " / 14");
    assert.ok(await visible.locator("p").first().innerText());
    assert.ok(await visible.evaluate(el => el.scrollWidth <= el.clientWidth));
    if (step < 14) await click("Next");
  }
  await click("Back");
  assert.ok(await button("End Turn").isVisible());
  await page.locator("select").selectOption({index: 0});
  await click("Vega");
  await button("Guard").click({button: "right", timeout: 2000});
  for (const name of ["Ranged", "Heavy Pistol", "Confirm roll"]) await click(name);
  const caption = () => visible.locator("img:visible").getAttribute("alt");
  assert.match(await caption(), /Waiting for defense choice/);
  await click("Next");
  await click("Evade");
  assert.match(await caption(), /Misses/);
  await click("Review defense options");
  await click("Do not Evade");
  assert.match(await caption(), /Hits/);
  await click("Roll Damage");
  assert.match(await caption(), /12/);
  await click("Apply damage");
  assert.match(await caption(), /5 damage/);
  for (const name of ["Next", "Evade", "Move outside AoE", "End Turn"]) await click(name);
  assert.deepEqual(await page.evaluate(() => writes), []);
  await click("Done");
  assert.deepEqual(await page.evaluate(() => writes), [["pneuma-combattools", "playerTutorialComplete", true]]);
  assert.equal(await page.locator("main").count(), 0);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
