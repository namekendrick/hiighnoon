"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { authClient } from "@workspace/auth/auth-client";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  InputOTPSeparator,
} from "@workspace/ui/components/input-otp";
import { toast } from "@workspace/ui/components/sonner";

import { DEFAULT_LOGIN_REDIRECT } from "@/constants/routes";

export default function TwoFactorPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [backupCode, setBackupCode] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [showBackupInput, setShowBackupInput] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  useEffect(() => {
    const sendInitialOtp = async () => {
      try {
        await authClient.twoFactor.sendOtp();
        setOtpSent(true);
      } catch {
        toast.error("Failed to send verification code");
      }
    };

    sendInitialOtp();
  }, []);

  const handleResendOtp = async () => {
    try {
      await authClient.twoFactor.sendOtp();
      toast.success("Verification code sent");
    } catch {
      toast.error("Failed to resend code");
    }
  };

  const handleVerifyOtp = async () => {
    if (code.length !== 6) return;

    setIsPending(true);
    try {
      const { error } = await authClient.twoFactor.verifyOtp({ code });

      if (error) {
        toast.error(error.message || "Invalid verification code");
        setCode("");
        return;
      }

      router.push(DEFAULT_LOGIN_REDIRECT);
    } catch {
      toast.error("Something went wrong");
      setCode("");
    } finally {
      setIsPending(false);
    }
  };

  const handleVerifyBackupCode = async () => {
    if (!backupCode) return;

    setIsPending(true);
    try {
      const { error } = await authClient.twoFactor.verifyBackupCode({
        code: backupCode,
      });

      if (error) {
        toast.error(error.message || "Invalid backup code");
        return;
      }

      router.push(DEFAULT_LOGIN_REDIRECT);
    } catch {
      toast.error("Something went wrong");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Card className="flex flex-col gap-6">
      <CardHeader className="text-center">
        <CardTitle>Two Factor Authentication</CardTitle>
        <CardDescription>
          {showBackupInput
            ? "Enter one of your backup codes to access your account"
            : otpSent
              ? "A verification code has been sent to your email"
              : "Sending verification code..."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!showBackupInput ? (
          <div className="flex flex-col items-center gap-6">
            <InputOTP
              maxLength={6}
              value={code}
              onChange={setCode}
              disabled={isPending}
            >
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
              </InputOTPGroup>
              <InputOTPSeparator />
              <InputOTPGroup>
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>
            <Button
              className="w-full"
              onClick={handleVerifyOtp}
              disabled={isPending || code.length !== 6}
            >
              Verify
            </Button>
            <div className="flex flex-col items-center gap-2 text-sm">
              <button
                type="button"
                className="text-muted-foreground hover:text-primary underline"
                onClick={handleResendOtp}
                disabled={isPending}
              >
                Resend code
              </button>
              <button
                type="button"
                className="text-muted-foreground hover:text-primary underline"
                onClick={() => setShowBackupInput(true)}
                disabled={isPending}
              >
                Use a backup code instead
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <Input
              placeholder="Enter backup code"
              value={backupCode}
              onChange={(e) => setBackupCode(e.target.value)}
              disabled={isPending}
            />
            <Button
              className="w-full"
              onClick={handleVerifyBackupCode}
              disabled={isPending || !backupCode}
            >
              Verify Backup Code
            </Button>
            <button
              type="button"
              className="text-muted-foreground hover:text-primary text-center text-sm underline"
              onClick={() => setShowBackupInput(false)}
              disabled={isPending}
            >
              Use email code instead
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
