"use client";

import { UserPlus } from "lucide-react";

import { Button } from "@workspace/ui/components/button";
import { toast } from "@workspace/ui/components/sonner";

import { iicebreakerRoomRoute } from "@/constants/routes";

/**
 * @param {{ code: string }} props
 */
export const InviteButton = ({ code }) => {
  const copyLink = async () => {
    const link = new URL(iicebreakerRoomRoute(code), window.location.origin)
      .href;

    try {
      await navigator.clipboard.writeText(link);
      toast.success("Room link copied");
    } catch {
      toast.error("We couldn't copy the room's link", {
        description: link,
        // Kept until it's closed, so there's time to copy the link by hand.
        duration: Infinity,
        closeButton: true,
      });
    }
  };

  return (
    <Button
      type="button"
      className="focus-visible:focus-band shrink-0"
      onClick={copyLink}
    >
      <UserPlus aria-hidden="true" />
      Invite
    </Button>
  );
};
