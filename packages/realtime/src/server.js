import "server-only";

import * as Ably from "ably";

/**
 * What `issueToken` gives a browser for the hook: Ably's signed token request,
 * which the hook exchanges with Ably for the token itself. Each one is good for
 * a single exchange soon after it's signed, so it's never cached.
 *
 * @typedef {Ably.TokenRequest} Token
 */

/** @type {Ably.Rest | null | undefined} */
let client;

/**
 * Ably's REST client, or `null` without a usable key. It's made on first use,
 * so a build never reads the key, and a key that's missing or unusable is
 * reported once per process.
 *
 * @returns {Ably.Rest | null}
 */
function ablyClient() {
  if (client === undefined) client = makeClient();
  return client;
}

/** @returns {Ably.Rest | null} */
function makeClient() {
  const key = process.env.ABLY_API_KEY;
  if (!key) {
    reportMissingKey();
    return null;
  }

  try {
    return new Ably.Rest({
      key,
      // A publish is awaited after the write it describes, so these bound how
      // long an Ably outage holds up the write's reply, down from Ably's 15
      // seconds of retries.
      httpRequestTimeout: 2_000,
      httpMaxRetryDuration: 4_000,
    });
  } catch (error) {
    // Ably's constructor throws for a key it can't parse.
    console.error("ABLY_API_KEY isn't a usable key, so live updates are off.", {
      error_message: error?.message,
    });
    return null;
  }
}

/** Development runs without a key on purpose. Anywhere else, it's a mistake. */
function reportMissingKey() {
  const message = "ABLY_API_KEY isn't set, so live updates are off.";
  if (process.env.NODE_ENV === "development") console.warn(message);
  else console.error(message);
}

/**
 * Whether live updates are on, which takes a usable key.
 *
 * @returns {boolean}
 */
export function liveUpdatesAreOn() {
  return ablyClient() !== null;
}

/**
 * Publishes `event` to `channel` after the write it describes. It never
 * throws, because that write has landed: a failure is reported, and without a
 * usable key it does nothing.
 *
 * @param {string} channel
 * @param {{ name: string, data: unknown }} event `data` is a small JSON value.
 * @returns {Promise<void>}
 */
export async function publish(channel, { name, data }) {
  const ably = ablyClient();
  if (!ably) return;

  try {
    await ably.channels.get(channel).publish(name, data);
  } catch (error) {
    console.error("Publishing a live event failed", {
      channel,
      event_name: name,
      error_message: error?.message,
      status_code: error?.statusCode,
    });
  } finally {
    // The client keeps every channel it's handed until it's released.
    ably.channels.release(channel);
  }
}

/**
 * A token that lets a browser subscribe to `channels` and be present on them
 * as `clientId`, but never publish, or `null` without a usable key.
 *
 * @param {string} clientId
 * @param {string[]} channels At least one.
 * @returns {Promise<Token | null>}
 */
export async function issueToken(clientId, channels) {
  const ably = ablyClient();
  if (!ably) return null;

  return ably.auth.createTokenRequest({
    clientId,
    // Without a capability, the token would carry every right the key has.
    capability: Object.fromEntries(
      channels.map((channel) => [channel, ["presence", "subscribe"]]),
    ),
  });
}
