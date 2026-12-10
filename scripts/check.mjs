import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { resolve, dirname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

export const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const v13Version = /^2\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function checkFeedAdvance(current, next) {
  assert.match(next, v13Version, "Foundry v13 requires a 2.x package version.");
  // An existing feed may still contain a prerelease from before the major-version split.
  if (/^1\.9\.\d+-v13\.\d+$/.test(current)) return;
  assert.match(current, v13Version, "Unrecognized version in the Foundry v13 feed.");
  const [, currentMinor, currentPatch] = current.split(".").map(BigInt);
  const [, nextMinor, nextPatch] = next.split(".").map(BigInt);
  assert.ok(nextMinor > currentMinor || (nextMinor === currentMinor && nextPatch > currentPatch),
    "Prerelease version must advance the v13 feed.");
}

export async function check(base = root) {
  const manifest = JSON.parse(await readFile(resolve(base, "module.json"), "utf8"));
  const pkg = JSON.parse(await readFile(resolve(root, "package.json"), "utf8"));
  assert.equal(manifest.id, "pneuma-combattools");
  assert.equal(manifest.version, pkg.version);
  assert.equal(manifest.compatibility.minimum, "13");
  assert.equal(manifest.compatibility.verified, "13");
  assert.equal(manifest.compatibility.maximum, "13");
  assert.match(manifest.version, v13Version, "Foundry v13 requires a 2.x package version.");
  assert.equal(manifest.manifest, "https://raw.githubusercontent.com/GMPneuma/PneumaCombatTools/foundry-v13-feed/module.json");
  assert.equal(manifest.download, "https://github.com/GMPneuma/PneumaCombatTools/releases/download/v" + manifest.version + "/pneuma-combattools.zip");
  assert.ok(manifest.relationships.requires.some(module => module.id === "lib-wrapper"));
  assert.ok(manifest.relationships.systems.some(system => system.id === "cyberpunk-red-core"));
  for (const asset of [...manifest.esmodules, "templates/combat-hud.hbs", ...manifest.styles, ...manifest.languages.map(lang => lang.path)]) {
    const sourceAsset = asset.endsWith(".js") ? asset.replace(/\.js$/, ".ts") : asset;
    const path = base === root ? resolve(root, "src", sourceAsset) : resolve(base, asset);
    assert.ok(path.startsWith(resolve(base) + sep), `Asset outside module: ${asset}`);
    assert.ok((await stat(path)).isFile(), `Missing asset: ${asset}`);
    if (base !== root && asset.endsWith(".js")) execFileSync(process.execPath, ["--check", path], { stdio: "inherit" });
    if (asset.endsWith(".json")) JSON.parse(await readFile(path, "utf8"));
  }
  console.log(`Validated ${manifest.id} v${manifest.version}`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await check();
