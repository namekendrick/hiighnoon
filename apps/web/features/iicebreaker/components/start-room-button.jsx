"use client";

import { Button } from "@workspace/ui/components/button";

import { useStartRoom } from "@/features/iicebreaker/api/use-start-room";

/**
 * @param {{ children?: import("react").ReactNode }} props
 */
export const StartRoomButton = ({ children = "Start a room" }) => {
  const { mutate: startRoom, isPending, data: startedCode } = useStartRoom();

  return (
    <Button
      type="button"
      onClick={() => startRoom()}
      // Held once a room has started, until its page replaces this one, so a
      // second click can't start another.
      disabled={isPending || Boolean(startedCode)}
    >
      {children}
    </Button>
  );
};
