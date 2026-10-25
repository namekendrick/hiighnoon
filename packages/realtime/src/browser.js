import { useEffect, useRef, useState } from "react";

/**
 * @typedef {object} LiveEvent
 * @property {string} name
 * @property {unknown} data
 */

/**
 * @typedef {object} LiveChannel
 * @property {string | null} channel The channel to follow, or `null` for none.
 * @property {() => Promise<import("./server").Token | null>} requestToken
 *   Asks the server for a token, to connect and again to renew it before it
 *   expires. It resolves `null` to refuse, which stops the hook, and rejects
 *   on a failure worth trying again.
 * @property {(event: LiveEvent) => void} onEvent Called with each event
 *   published to the channel.
 * @property {() => void} onResync Called once the hook first connects, and
 *   whenever it reconnects without the events it missed, so that the caller
 *   reads again whatever the events describe.
 */

const ignore = () => {};

/** @type {string[]} */
const NOBODY = [];

/**
 * Follows a channel live until the channel changes or `requestToken` refuses,
 * present on it meanwhile as the token's client.
 *
 * @param {LiveChannel} options
 * @returns {string[]} The ids of the clients present on the channel now, each
 *   once however many tabs it has the channel open in.
 */
export function useLiveChannel({ channel, requestToken, onEvent, onResync }) {
  const [presentIds, setPresentIds] = useState(NOBODY);

  // The latest callbacks, so that a render passing new ones keeps the
  // connection.
  const callbacks = useRef({ requestToken, onEvent, onResync });
  useEffect(() => {
    callbacks.current = { requestToken, onEvent, onResync };
  });

  useEffect(() => {
    if (!channel) return;

    let isStopped = false;
    /** @type {import("ably").Realtime | undefined} */
    let realtime;

    // Loaded here, so that only a page following a channel downloads the SDK.
    import("ably").then(({ ErrorInfo, Realtime }) => {
      if (isStopped) return;

      realtime = new Realtime({
        authCallback: (_tokenParams, callback) => {
          // A 403 fails the connection for good. Ably retries any other error.
          const refusal = new ErrorInfo("Live updates refused", 40300, 403);
          callbacks.current.requestToken().then(
            (token) =>
              token ? callback(null, token) : callback(refusal, null),
            (error) => callback(String(error), null),
          );
        },
      });

      const followed = realtime.channels.get(channel);
      // Only an attach that resumes brings the events published while the
      // channel was detached. The first attach has nothing to resume.
      followed.on((change) => {
        if (change.current === "attached" && !change.resumed)
          callbacks.current.onResync();
      });
      followed
        .subscribe(({ name, data }) =>
          callbacks.current.onEvent({ name, data }),
        )
        // It rejects when the connection fails, as on a refusal, or closes.
        .catch(ignore);

      // A client is a member once for each tab it has open, so it can still be
      // present after a leave. Every change therefore reads all of Ably's
      // members again, rather than applying the change.
      const readPresence = () =>
        followed.presence.get().then((members) => {
          if (isStopped) return;
          setPresentIds([...new Set(members.map(({ clientId }) => clientId))]);
        }, ignore);
      followed.presence.subscribe(readPresence).catch(ignore);
      followed.presence.enter().catch(ignore);
      // Ably forgets its members, without a leave for any of them, once the
      // channel detaches or fails, as on a refusal.
      followed.on(["detached", "failed"], () => {
        if (!isStopped) setPresentIds(NOBODY);
      });
    });

    return () => {
      isStopped = true;
      realtime?.close();
      setPresentIds(NOBODY);
    };
  }, [channel]);

  return presentIds;
}
