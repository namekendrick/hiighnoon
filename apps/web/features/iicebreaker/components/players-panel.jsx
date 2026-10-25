import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar";
import { Card } from "@workspace/ui/components/card";
import { cn } from "@workspace/ui/lib/utils";

import { LeaveRoomButton } from "@/features/iicebreaker/components/leave-room-button";

/**
 * @typedef {import("@/features/iicebreaker/lib/room-presence").PresentPlayer} PresentPlayer
 */

const FILLS = [
  "bg-iicebreaker-lemon",
  "bg-iicebreaker-candy",
  "bg-iicebreaker-mint",
  "bg-iicebreaker-lilac",
];

/**
 * The room's players, in the order they joined. Each row says in text whether
 * the player has answered and, while it's known, whether they're here, so
 * nothing depends on an avatar's fill or the here dot.
 *
 * @param {object} props
 * @param {string} props.code
 * @param {boolean} props.isOpen
 * @param {PresentPlayer[]} props.players
 * @param {string} [props.className]
 */
export function PlayersPanel({ code, isOpen, players, className }) {
  const noAnswer = isOpen ? "No answer yet" : "No answer";

  return (
    <Card className={cn("gap-4 px-5 py-5 md:px-6", className)}>
      <h2 className="text-xl">Players</h2>
      <ul className="flex flex-col gap-3">
        {players.map((player, index) => (
          <li key={player.id} className="flex items-center gap-3">
            <span className="relative shrink-0">
              <Avatar aria-hidden="true" className="size-10">
                <AvatarFallback
                  className={cn(
                    "font-750 text-[13px]",
                    player.hasAnswered
                      ? [
                          FILLS[index % FILLS.length],
                          "text-iicebreaker-bubble-ink",
                        ]
                      : "border-game-start text-fg-2 border-2 bg-transparent",
                  )}
                >
                  {player.initials}
                </AvatarFallback>
              </Avatar>
              {player.isHere && (
                <span
                  aria-hidden="true"
                  className="bg-success ring-card absolute -right-0.5 -bottom-0.5 size-3 rounded-full ring-2"
                />
              )}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="flex min-w-0 items-baseline gap-1.5">
                <span className="font-650 truncate">{player.displayName}</span>
                {player.isViewer && (
                  <span className="text-muted-foreground shrink-0">(You)</span>
                )}
              </span>
              <span className="text-muted-foreground text-sm">
                {player.hasAnswered ? "Answered" : noAnswer}
                {player.isHere !== null && (
                  <span className="sr-only">
                    {player.isHere ? ", here now" : ", not here"}
                  </span>
                )}
              </span>
            </span>
            {player.isViewer && isOpen && <LeaveRoomButton code={code} />}
          </li>
        ))}
      </ul>
    </Card>
  );
}
