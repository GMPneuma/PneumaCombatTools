import assert from "node:assert/strict";
import {test} from "node:test";
import {createSerialQueue} from "../dist/scripts/serial-queue.js";

test("a failed write releases its queue, and independent work can finish while it waits", async () => {
  const enqueue = createSerialQueue();
  const otherQueue = createSerialQueue();
  const gate = Promise.withResolvers();
  const order = [];
  const first = enqueue(async () => {
    order.push("first");
    await gate.promise;
    throw Error("write failed");
  });
  const second = enqueue(async () => { order.push("second"); return 17; });
  await otherQueue(async () => order.push("independent"));
  assert.deepEqual(order, ["first", "independent"]);
  gate.resolve();
  await assert.rejects(first, /write failed/);
  assert.equal(await second, 17);
  assert.deepEqual(order, ["first", "independent", "second"]);
});
