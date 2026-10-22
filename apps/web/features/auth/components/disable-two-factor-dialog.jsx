"use client";

import { useState } from "react";

import { authClient } from "@workspace/auth/auth-client";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Input } from "@workspace/ui/components/input";

export const DisableTwoFactorDialog = ({ open, onOpenChange, onSuccess }) => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  const handleDisable = async () => {
    setError("");
    setIsPending(true);

    try {
      const { error: disableError } = await authClient.twoFactor.disable({
        password,
      });

      if (disableError) {
        setError(disableError.message || "Failed to disable 2FA");
        return;
      }

      onSuccess?.();
      onOpenChange(false);
    } catch {
      setError("Something went wrong");
    } finally {
      setIsPending(false);
    }
  };

  const handleClose = (isOpen) => {
    if (!isOpen) {
      setPassword("");
      setError("");
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Disable Two Factor Authentication</DialogTitle>
          <DialogDescription>
            Enter your password to confirm disabling 2FA. Your account will be
            less secure without it.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isPending}
          />
          {error && <p className="text-destructive text-sm">{error}</p>}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleClose(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDisable}
            disabled={isPending || !password}
          >
            Disable 2FA
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
