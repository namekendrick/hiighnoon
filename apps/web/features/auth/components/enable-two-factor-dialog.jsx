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

export const EnableTwoFactorDialog = ({ open, onOpenChange, onSuccess }) => {
  const [step, setStep] = useState("password"); // "password" | "backup-codes"
  const [password, setPassword] = useState("");
  const [backupCodes, setBackupCodes] = useState([]);
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  const handleEnable = async () => {
    setError("");
    setIsPending(true);

    try {
      const { data, error: enableError } = await authClient.twoFactor.enable({
        password,
      });

      if (enableError) {
        setError(enableError.message || "Failed to enable 2FA");
        return;
      }

      setBackupCodes(data?.backupCodes ?? []);
      setStep("backup-codes");
    } catch {
      setError("Something went wrong");
    } finally {
      setIsPending(false);
    }
  };

  const handleClose = (isOpen) => {
    if (!isOpen) {
      if (step === "backup-codes") onSuccess?.();
      setStep("password");
      setPassword("");
      setBackupCodes([]);
      setError("");
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent showCloseButton={step !== "backup-codes"}>
        {step === "password" && (
          <>
            <DialogHeader>
              <DialogTitle>Enable Two Factor Authentication</DialogTitle>
              <DialogDescription>
                Enter your password to enable 2FA. You will receive a
                verification code via email each time you sign in.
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
              <Button onClick={handleEnable} disabled={isPending || !password}>
                Enable 2FA
              </Button>
            </DialogFooter>
          </>
        )}

        {step === "backup-codes" && (
          <>
            <DialogHeader>
              <DialogTitle>Save Your Backup Codes</DialogTitle>
              <DialogDescription>
                Store these codes in a safe place. You can use them to access
                your account if you lose access to your email.
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-2">
              {backupCodes.map((code, index) => (
                <code
                  key={index}
                  className="bg-background rounded border px-2 py-1 text-center font-mono text-sm"
                >
                  {code}
                </code>
              ))}
            </div>
            <p className="text-muted-foreground text-xs">
              <span className="font-bold">
                Each code can only be used once.
              </span>{" "}
              Re-enable 2FA if you start to run out.
            </p>
            <DialogFooter className="">
              <Button onClick={() => handleClose(false)}>
                I&apos;ve saved my codes
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
