"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { authClient } from "@workspace/auth/auth-client";
import { Button } from "@workspace/ui/components/button";
import { toast } from "@workspace/ui/components/sonner";

import { LANDING } from "@/constants/routes";

export const SignOutButton = () => {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  const handleSignOut = async () => {
    setIsPending(true);

    try {
      const { error } = await authClient.signOut();

      if (error) {
        toast.error(error.message || "Failed to sign out");
        return;
      }

      router.push(LANDING);
      // Clears the router cache so Back can't restore a signed-in page.
      router.refresh();
    } catch {
      toast.error("Something went wrong");
    } finally {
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
