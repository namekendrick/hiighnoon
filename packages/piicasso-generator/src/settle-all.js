/**
 * Waits for every promise to settle, then gives their values in order, or
 * throws the first one's failure. Unlike `Promise.all`, nothing is still
 * running once it throws, so a failed puzzle can't upload a painting after its
 * uploads are deleted.
 *
 * @template T
 * @param {Promise<T>[]} promises
 * @returns {Promise<T[]>}
 */
export async function settleAll(promises) {
  const results = await Promise.allSettled(promises);
  const failure = results.find((result) => result.status === "rejected");
  if (failure) throw failure.reason;
  return results.map((result) => result.value);
}
