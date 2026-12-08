import assert from "node:assert/strict";
import test from "node:test";
import { checkFeedAdvance } from "./check.mjs";

test("the v13 prerelease feed can advance from its old numbering and through 2.x", () => {
  checkFeedAdvance("1.9.0-v13.1", "2.0.0");
  checkFeedAdvance("2.0.9", "2.0.10");
  checkFeedAdvance("2.9.99", "2.10.0");
});

test("the v13 feed rejects 1.x candidates, downgrades, repeats and unrecognized feed versions", () => {
  for (const [current, next] of [
    ["1.9.0-v13.1", "1.9.0-v13.2"], ["2.0.0", "1.0.7"],
    ["2.0.1", "2.0.0"], ["2.1.0", "2.0.99"], ["2.0.0", "2.0.0"],
    ["1.0.6", "2.0.0"], ["3.0.0", "2.0.0"],
  ]) assert.throws(() => checkFeedAdvance(current, next));
});
