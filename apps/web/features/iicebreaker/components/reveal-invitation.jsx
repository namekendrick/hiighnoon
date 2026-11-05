import { useId } from "react";

import { Button } from "@workspace/ui/components/button";
import { Card } from "@workspace/ui/components/card";

/**
 * Asks a player who isn't following the reveal whether to follow it.
 *
 * @param {object} props
 * @param {string} props.hostName The display name of the host running it.
 * @param {() => void} props.onFollow
 * @param {import("react").Ref<HTMLButtonElement>} [props.ref]
 */
export function RevealInvitation({ hostName, onFollow, ref }) {
  const textId = useId();

  return (
    <Card className="flex-row flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 py-4 md:px-6">
      <p id={textId} className="font-650 min-w-0 text-lg wrap-anywhere">
        {hostName} is running a reveal
      </p>
      <Button
        ref={ref}
        type="button"
        aria-describedby={textId}
        onClick={onFollow}
      >
        Follow
      </Button>
    </Card>
  );
}
