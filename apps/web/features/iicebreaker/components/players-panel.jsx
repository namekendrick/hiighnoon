import { useId } from "react";

import { Card } from "@workspace/ui/components/card";
import { cn } from "@workspace/ui/lib/utils";

import { LeaveRoomButton } from "@/features/iicebreaker/components/leave-room-button";
import { PlayerAvatar } from "@/features/iicebreaker/components/player-avatar";
import { answerLabel } from "@/features/iicebreaker/lib/answer-label";

/**
 * @typedef {import("@/features/iicebreaker/lib/room-presence").PresentPlayer} PresentPlayer
 */

/**
 * The room's players, in the order they joined. Each row says in text whether
 * the player has answered, or that their answer is hidden, and, while it's
 * known, whether they're here, so nothing depends on an avatar's fill or the
 * here dot.
 *
 * @param {object} props
 * @param {string} props.code
 * @param {boolean} props.isOpen
 * @param {PresentPlayer[]} props.players
 * @param {string | null} props.openAnswerId The player whose answer is open,
 *   or `null`.
 * @param {(playerId: string, button: HTMLButtonElement) => void} props.onRead
 * @param {import("react").ReactNode} [props.children] What goes at its foot,
 *   beneath the players.
 * @param {string} [props.className]
 */
export function PlayersPanel({
  code,
  isOpen,
  players,
  openAnswerId,
  onRead,
  children,
  className,
}) {
  const noAnswer = isOpen ? "No answer yet" : "No answer";
  const statusOf = (/** @type {PresentPlayer} */ player) => {
    if (player.isHidden) return "Hidden";
    return player.hasAnswered ? "Answered" : noAnswer;
  };

  return (
    <Card className={cn("gap-4 px-5 py-5 md:px-6", className)}>
      <h2 className="text-xl">Players</h2>
      <ul className="-my-1.5 flex flex-col">
        {players.map((player, index) => (
          <li key={player.id} className="-mx-2 flex items-center gap-1">
            <PlayerRow
              player={player}
              index={index}
              status={statusOf(player)}
              isOpenAnswer={player.id === openAnswerId}
              onRead={onRead}
            />
            {player.isViewer && isOpen && <LeaveRoomButton code={code} />}
          </li>
        ))}
      </ul>
      {children}
    </Card>
  );
}

/**
 * @param {object} props
 * @param {PresentPlayer} props.player
 * @param {number} props.index
 * @param {string} props.status Whether they've answered, or that their answer
 *   is hidden.
 * @param {boolean} props.isOpenAnswer Whether their answer is the one open.
 * @param {(playerId: string, button: HTMLButtonElement) => void} props.onRead
 */
function PlayerRow({ player, index, status, isOpenAnswer, onRead }) {
  const statusId = useId();
  const layout =
    "rounded-field flex min-w-0 flex-1 items-center gap-3 px-2 py-1.5";
  const details = (
    <>
      <span className="relative shrink-0">
        <PlayerAvatar player={player} index={index} />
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
        <span id={statusId} className="text-muted-foreground text-sm">
          {status}
          {player.isHere !== null && (
            <span className="sr-only">
              {player.isHere ? ", here now" : ", not here"}
            </span>
          )}
        </span>
      </span>
    </>
  );

  if (player.answer === null) return <div className={layout}>{details}</div>;

  return (
    <button
      type="button"
      aria-label={`Read ${answerLabel(player)}`}
      aria-describedby={statusId}
      aria-pressed={isOpenAnswer}
      onClick={(event) => onRead(player.id, event.currentTarget)}
      className={cn(
        layout,
        "hover:bg-foreground/6 aria-pressed:bg-game-start/12 aria-pressed:ring-game-start focus-visible:focus-ring text-left transition-colors aria-pressed:ring-2 aria-pressed:ring-inset",
      )}
    >
      {details}
    </button>
  );
}
