import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar";
import { cn } from "@workspace/ui/lib/utils";

/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").RoomPlayer} RoomPlayer
 */

const FILLS = [
  "bg-iicebreaker-lemon",
  "bg-iicebreaker-candy",
  "bg-iicebreaker-mint",
  "bg-iicebreaker-lilac",
];

/**
 * A player's initials, outlined until they've answered, then filled in the
 * colour their place in the room's order gives them, so their answer shows the
 * same avatar as their row.
 *
 * @param {object} props
 * @param {Pick<RoomPlayer, "initials" | "hasAnswered">} props.player
 * @param {number} props.index Their place in the room's order, from 0.
 */
export function PlayerAvatar({ player, index }) {
  return (
    <Avatar aria-hidden="true" className="size-10">
      <AvatarFallback
        className={cn(
          "font-750 text-[13px]",
          player.hasAnswered
            ? [FILLS[index % FILLS.length], "text-iicebreaker-bubble-ink"]
            : "border-game-start text-fg-2 border-2 bg-transparent",
        )}
      >
        {player.initials}
      </AvatarFallback>
    </Avatar>
  );
}

/**
 * The avatar of a player who isn't known yet, as while the reveal decodes its
 * author's name: a "?" on mystery, which the landing page's preview of the
 * reveal turns to initials too.
 */
export function MysteryAvatar() {
  return (
    <Avatar aria-hidden="true" className="size-10">
      <AvatarFallback className="font-750 bg-iicebreaker-mystery text-iicebreaker-mystery-ink text-[13px]">
        ?
      </AvatarFallback>
    </Avatar>
  );
}
