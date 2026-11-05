import * as z from "zod";

import { REVEAL_MOVES } from "@/features/iicebreaker/lib/reveal";

/**
 * @typedef {import("@/features/iicebreaker/lib/reveal").RevealMove} RevealMove
 */

export const revealMoveSchema = z.enum(
  /** @type {[RevealMove, ...RevealMove[]]} */ (Object.keys(REVEAL_MOVES)),
  { error: "That isn't a move on the reveal." },
);
