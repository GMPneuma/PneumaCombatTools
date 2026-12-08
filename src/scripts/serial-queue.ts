/** Schedule work in order, allowing the next operation to run after a failure. */
export function createSerialQueue() {
  let tail: Promise<unknown> = Promise.resolve();
  return function enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const next = tail.catch(() => {}).then(operation);
    tail = next;
    return next;
  };
}
