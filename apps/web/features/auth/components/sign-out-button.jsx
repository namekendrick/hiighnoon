"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";

import { authClient } from "@workspace/auth/auth-client";
import { Button } from "@workspace/ui/components/button";
import { toast } from "@workspace/ui/components/sonner";

import { LANDING } from "@/constants/routes";

export const SignOutButton = () => {
  const [isPending, setIsPending] = useState(false);

  const handleSignOut = async () => {
    setIsPending(true);

    try {
      const { error } = await authClient.signOut();

      if (error) {
        toast.error(error.message || "Failed to sign out");
        setIsPending(false);
        return;
      }

      // A full page load sends one request, so the proxy makes exactly one new
      // guest, where a client navigation plus a refresh would send two and
      // make two. It also empties the router cache of the registered
      // player's pages.
      window.location.assign(LANDING);
    } catch {
      toast.error("Something went wrong");
      setIsPending(false);
    }
  };

  return (
    <Button variant="outline" onClick={handleSignOut} disabled={isPending}>
      <LogOut />
      Sign out
    </Button>
  );
};
