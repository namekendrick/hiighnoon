/**
 * @typedef {import("@workspace/database/queries/iicebreaker").RevealColumns} RevealColumns
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").ViewedRoom} ViewedRoom
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").RoomPlayer} RoomPlayer
 * @typedef {import("@/features/iicebreaker/lib/room-refusal").RoomRefusal} RoomRefusal
 */

/**
 * A room's reveal as its players see it, and as its `reveal` event carries it.
 *
 * @typedef {object} Reveal
 * @property {number} version Moves on by one with every change to the reveal
 *   or its host.
 * @property {string | null} hostId The host, while they hold a place in the
 *   room, or `null` while nobody hosts.
 * @property {boolean} isRunning
 * @property {string | null} authorId The author of the answer it shows, or
 *   `null` while it shows none.
 * @property {boolean} isAuthorRevealed
 * @property {boolean} isAnswerHidden Whether the room's creator has hidden the
 *   answer it shows. Unlike the players' rows, it tells every player, so that
 *   the reveal can say so.
 * @property {number} answersLeft How many of the room's answers are neither
 *   hidden nor shown yet in this reveal.
 */

/**
 * A room as read, with what its reveal needs: its host and reveal, and its
 * places in the order they joined.
 *
 * @typedef {RevealColumns & { places: { player: { id: string }, answer: { isHidden: boolean, shownAt: Date | null } | null }[] }} RevealRoom
 */

/**
 * A move on a room's reveal, by its name in {@link REVEAL_MOVES}.
 *
 * @typedef {"start-reveal" | "reveal-author" | "next-answer" | "end-reveal" | "take-over" | "host-reveal"} RevealMove
 */

/**
 * @typedef {(array: Uint32Array) => Uint32Array} RandomSource Fills an array
 *   with random values and returns it, as `crypto.getRandomValues` does.
 */

/**
 * What a running reveal shows the viewer: the answer it's showing, from its
 * author's row, or that the answer has been hidden, has gone with its author,
 * or is waiting for its text, or no answer, as once it has shown every one.
 *
 * @typedef {{ kind: "answer", author: RoomPlayer & { answer: string }, authorIndex: number }
 *   | { kind: "hidden" }
 *   | { kind: "gone" }
 *   | { kind: "waiting" }
 *   | { kind: "none" }} RevealShowing
 */

/**
 * A move's writes, and the reveal they leave.
 *
 * @typedef {object} RevealChange
 * @property {RevealColumns} room The room's new host and reveal.
 * @property {boolean} clearsShown Whether every answer's shown moment is
 *   cleared.
 * @property {string | null} shows The author whose answer is shown now, and
 *   so marked shown.
 * @property {Reveal} reveal
 */

/**
 * @typedef {object} RevealState
 * @property {string | null} hostId As {@link hostOf} gives it.
 * @property {boolean} isRunning
 * @property {string | null} authorId
 * @property {boolean} isAuthorRevealed
 * @property {number} version
 * @property {{ authorId: string, isHidden: boolean, isShown: boolean }[]} answers
 *   In the order their authors joined.
 */

/**
 * What a move does to the reveal's state, before it's stamped with its host
 * and version.
 *
 * @typedef {Pick<RevealState, "isRunning" | "authorId" | "isAuthorRevealed"> & { clearsShown: boolean, shows: string | null }} Step
 */

/**
 * @typedef {object} RevealMoveRule
 * @property {boolean} hostOnly Whether only the host makes it, while they
 *   hold a place.
 * @property {boolean} starts Whether it starts the reveal, which needs an
 *   answer to show.
 * @property {string} moved What its reply says once it has changed the
 *   reveal.
 * @property {string} failed What its failure is reported as.
 * @property {(state: RevealState, mover: { playerId: string, randomSource: RandomSource }) => Step | null} step
 *   What it does to the reveal, or `null` when it has nothing to do.
 */

/** @type {RoomRefusal} */
const NO_ANSWERS_TO_SHOW = {
  status: 409,
  message: "There are no answers to show yet.",
};

// One past the largest value a `Uint32Array` holds.
const RANDOM_RANGE = 2 ** 32;

/**
 * Every move on a room's reveal. Taking it over makes the player host where it
 * stands, and hosting a reveal takes it over and starts it in one move.
 *
 * @type {Record<RevealMove, RevealMoveRule>}
 */
export const REVEAL_MOVES = {
  "start-reveal": {
    hostOnly: true,
    starts: true,
    moved: "Reveal started",
    failed: "Starting a reveal failed",
    step: startStep,
  },
  "reveal-author": {
    hostOnly: true,
    starts: false,
    moved: "Author revealed",
    failed: "Revealing an author failed",
    step: (state) => {
      if (!state.isRunning || state.isAuthorRevealed || !showsAnAnswer(state))
        return null;
      return {
        isRunning: true,
        authorId: state.authorId,
        isAuthorRevealed: true,
        clearsShown: false,
        shows: null,
      };
    },
  },
  "next-answer": {
    hostOnly: true,
    starts: false,
    moved: "Next answer shown",
    failed: "Showing the next answer failed",
    step: (state, { randomSource }) => {
      const pool = poolOf(state);
      if (!state.isRunning || (pool.length === 0 && state.authorId === null))
        return null;
      const authorId = pool.length > 0 ? pickFrom(pool, randomSource) : null;
      return {
        isRunning: true,
        authorId,
        isAuthorRevealed: false,
        clearsShown: false,
        shows: authorId,
      };
    },
  },
  "end-reveal": {
    hostOnly: true,
    starts: false,
    moved: "Reveal ended",
    failed: "Ending a reveal failed",
    step: (state) => {
      if (!state.isRunning) return null;
      // Shown moments belong to the reveal running, so they go when it ends,
      // and every answer is left to show in the next.
      return {
        isRunning: false,
        authorId: null,
        isAuthorRevealed: false,
        clearsShown: true,
        shows: null,
      };
    },
  },
  "take-over": {
    hostOnly: false,
    starts: false,
    moved: "Reveal taken over",
    failed: "Taking over a reveal failed",
    step: (state, { playerId }) => {
      if (state.hostId === playerId) return null;
      return {
        isRunning: state.isRunning,
        authorId: state.authorId,
        isAuthorRevealed: state.isAuthorRevealed,
        clearsShown: false,
        shows: null,
      };
    },
  },
  "host-reveal": {
    hostOnly: false,
    starts: true,
    moved: "Reveal taken over and started",
    failed: "Hosting a reveal failed",
    step: startStep,
  },
};

/**
 * The room's host while they hold a place in it, or `null`, so that a host
 * who leaves the room, or is deleted, leaves nobody hosting.
 *
 * @param {{ hostId: string | null, places: { player: { id: string } }[] }} room
 *   As read.
 * @returns {string | null}
 */
export function hostOf({ hostId, places }) {
  return places.some(({ player }) => player.id === hostId) ? hostId : null;
}

/**
 * The room's reveal as its players see it.
 *
 * @param {RevealRoom} room As read.
 * @returns {Reveal}
 */
export function revealOf(room) {
  return revealIn(stateOf(room));
}

/**
 * What the room's reveal shows the viewer, or `null` while none is running for
 * them. It's read from the room as they see it, so it follows a hide or a
 * leave as soon as their room does.
 *
 * @param {ViewedRoom} room As the viewer sees it.
 * @returns {RevealShowing | null}
 */
export function revealShowing(room) {
  if (!room.reveal?.isRunning) return null;
  const { authorId } = room.reveal;
  if (authorId === null) return { kind: "none" };

  const authorIndex = room.players.findIndex(({ id }) => id === authorId);
  const author = room.players[authorIndex];
  if (!author?.hasAnswered) return { kind: "gone" };
  if (room.reveal.isAnswerHidden || author.isHidden) return { kind: "hidden" };
  // An answer given moments ago reaches the screen with the read that follows
  // its event, which can land after the step that shows it.
  if (author.answer === null) return { kind: "waiting" };
  return { kind: "answer", author, authorIndex };
}

/**
 * The reveal after `playerId` makes `move`, acting from the version
 * `fromVersion`, with the writes that make it so. The player becomes host by
 * making a move, so it's for a player the room's refusal lets through.
 *
 * @param {RevealRoom} room As read.
 * @param {RevealMove} move
 * @param {object} options
 * @param {string} options.playerId
 * @param {unknown} options.fromVersion
 * @param {RandomSource} [options.randomSource] The platform's cryptographic
 *   source by default.
 * @returns {{ refusal: RoomRefusal | null, change: RevealChange | null }}
 */
export function revealAfter(
  room,
  move,
  {
    playerId,
    fromVersion,
    randomSource = (array) => crypto.getRandomValues(array),
  },
) {
  const { starts, step: stepOf } = REVEAL_MOVES[move];
  const before = stateOf(room);
  if (fromVersion !== before.version) return { refusal: null, change: null };
  if (starts && before.answers.every(({ isHidden }) => isHidden))
    return { refusal: NO_ANSWERS_TO_SHOW, change: null };

  const step = stepOf(before, { playerId, randomSource });
  if (!step) return { refusal: null, change: null };
  const after = {
    ...before,
    hostId: playerId,
    version: before.version + 1,
    isRunning: step.isRunning,
    authorId: step.authorId,
    isAuthorRevealed: step.isAuthorRevealed,
    answers: before.answers.map((answer) => ({
      ...answer,
      isShown:
        answer.authorId === step.shows || (answer.isShown && !step.clearsShown),
    })),
  };

  return {
    refusal: null,
    change: {
      room: {
        hostId: playerId,
        revealIsRunning: after.isRunning,
        revealAuthorId: after.authorId,
        revealIsAuthorRevealed: after.isAuthorRevealed,
        revealVersion: after.version,
      },
      clearsShown: step.clearsShown,
      shows: step.shows,
      reveal: revealIn(after),
    },
  };
}

/**
 * The player who took the room's reveal over from the viewer as the room goes
 * from `before` to `after`, or `null` when the viewer wasn't its host, or
 * still is.
 *
 * @param {ViewedRoom} before
 * @param {ViewedRoom} after
 * @returns {RoomPlayer | null}
 */
export function takenOverBy(before, after) {
  if (!before.reveal || !after.reveal) return null;
  const hostBefore = before.players.find(
    ({ id }) => id === before.reveal.hostId,
  );
  const hostAfter = after.players.find(({ id }) => id === after.reveal.hostId);
  if (!hostBefore?.isViewer || !hostAfter || hostAfter.isViewer) return null;
  return hostAfter;
}

/**
 * @param {RevealState} state
 * @param {{ randomSource: RandomSource }} mover
 * @returns {Step}
 */
function startStep(state, { randomSource }) {
  const authorId = pickFrom(
    state.answers.filter(({ isHidden }) => !isHidden),
    randomSource,
  );
  return {
    isRunning: true,
    authorId,
    isAuthorRevealed: false,
    clearsShown: true,
    shows: authorId,
  };
}

/**
 * @param {RevealRoom} room
 * @returns {RevealState}
 */
function stateOf(room) {
  return {
    hostId: hostOf(room),
    isRunning: room.revealIsRunning,
    authorId: room.revealAuthorId,
    isAuthorRevealed: room.revealIsAuthorRevealed,
    version: room.revealVersion,
    answers: room.places.flatMap(({ player, answer }) =>
      answer
        ? [
            {
              authorId: player.id,
              isHidden: answer.isHidden,
              isShown: answer.shownAt !== null,
            },
          ]
        : [],
    ),
  };
}

/**
 * @param {RevealState} state
 * @returns {Reveal}
 */
function revealIn(state) {
  return {
    version: state.version,
    hostId: state.hostId,
    isRunning: state.isRunning,
    authorId: state.authorId,
    isAuthorRevealed: state.isAuthorRevealed,
    isAnswerHidden: shownAnswerOf(state)?.isHidden === true,
    answersLeft: poolOf(state).length,
  };
}

/**
 * The answer the reveal shows, while its author hasn't left with it.
 *
 * @param {RevealState} state
 */
function shownAnswerOf(state) {
  return state.answers.find((answer) => answer.authorId === state.authorId);
}

/**
 * Whether the answer the reveal is showing still counts: it exists, so its
 * author hasn't left with it, and it isn't hidden.
 *
 * @param {RevealState} state
 * @returns {boolean}
 */
function showsAnAnswer(state) {
  const shown = shownAnswerOf(state);
  return shown !== undefined && !shown.isHidden;
}

/**
 * @param {RevealState} state
 */
function poolOf(state) {
  return state.answers.filter((answer) => !answer.isHidden && !answer.isShown);
}

/**
 * @param {{ authorId: string }[]} answers At least one.
 * @param {RandomSource} randomSource
 * @returns {string} The author of the one picked.
 */
function pickFrom(answers, randomSource) {
  return answers[randomIndex(answers.length, randomSource)].authorId;
}

/**
 * @param {number} count
 * @param {RandomSource} randomSource
 * @returns {number} From 0 up to `count`, each as likely as any other.
 */
function randomIndex(count, randomSource) {
  // The values from here up would make the first indexes likelier than the
  // rest, so each is drawn again.
  const firstBiasedValue = RANDOM_RANGE - (RANDOM_RANGE % count);
  for (;;) {
    const [value] = randomSource(new Uint32Array(1));
    if (value < firstBiasedValue) return value % count;
  }
}
