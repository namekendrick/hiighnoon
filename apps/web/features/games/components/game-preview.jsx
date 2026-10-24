import { cn } from "@workspace/ui/lib/utils";

import { IicebreakerPreview } from "@/features/games/components/iicebreaker-preview";
import { PiicassoPreview } from "@/features/games/components/piicasso-preview";
import { PlaceholderPreview } from "@/features/games/components/placeholder-preview";

/**
 * @typedef {import("@/features/games/lib/registry").Game} Game
 * @typedef {(props: { game: Game }) => import("react").ReactNode} Scene
 */

/** @type {Record<string, Scene>} */
const SCENES = {
  iicebreaker: IicebreakerPreview,
  piicasso: PiicassoPreview,
};

/**
 * A scene may move gently at rest and plays its full loop while `playing`,
 * which it styles with `group-data-[playing=true]/preview:`. A `still` preview
 * stops every animation and shows the frame reduced motion shows, so a scene
 * gates what it hides or shifts for motion with
 * `motion-safe:group-data-[still=false]/preview:` rather than `motion-safe:`.
 *
 * @param {{
 *   game: Game,
 *   playing?: boolean,
 *   still?: boolean,
 *   className?: string,
 * }} props
 */
export function GamePreview({
  game,
  playing = false,
  still = false,
  className,
}) {
  const Scene = SCENES[game.slug] ?? PlaceholderPreview;

  return (
    <div
      aria-hidden="true"
      data-playing={playing}
      data-still={still}
      className={cn(
        "group/preview relative",
        still && "**:animate-none!",
        className,
      )}
    >
      <Scene game={game} />
    </div>
  );
}
