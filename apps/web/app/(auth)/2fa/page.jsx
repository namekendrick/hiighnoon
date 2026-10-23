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
import { authErrorMessage } from "@/features/auth/lib/auth-error-message";

const OTP_STATUS_DESCRIPTIONS = {
  sending: "Sending verification code...",
  sent: "A verification code has been sent to your email",
  failed: "We couldn't send a verification code to your email",
};

const SEND_ERROR_COPY = {
  rateLimited: "Too many codes requested. Please try again in a few minutes.",
  fallback: "Failed to send verification code",
};

const VERIFY_ERROR_COPY = {
  codes: {
    INVALID_CODE: "That code is incorrect",
    OTP_HAS_EXPIRED: "That code has expired. Please request a new one.",
    TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE:
      "Too many attempts. Please request a new code.",
  },
  rateLimited: "Too many attempts. Please try again in a few seconds.",
  fallback: "Failed to verify code",
};

const BACKUP_CODE_ERROR_COPY = {
  codes: {
    INVALID_BACKUP_CODE: "That backup code is incorrect or already used",
  },
  rateLimited: "Too many attempts. Please try again in a few seconds.",
  fallback: "Failed to verify backup code",
};

/**
 * Toasts a failed two-factor call. better-auth answers
 * INVALID_TWO_FACTOR_COOKIE once the pending sign-in from the password step
 * has expired; no code can finish it, so that error sends people back to log in.
 *
 * @param {{ status: number, code?: string }} error
 * @param {import("@/features/auth/lib/auth-error-message").AuthErrorCopy} copy
 * @param {ReturnType<typeof import("next/navigation").useRouter>} router
 */
function reportTwoFactorError(error, copy, router) {
  if (error.code === "INVALID_TWO_FACTOR_COOKIE") {
    toast.error("Your sign-in expired. Please log in again.");
    router.replace("/login");
    return;
  }

  toast.error(authErrorMessage(error, copy));
}

export default function TwoFactorPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [backupCode, setBackupCode] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [showBackupInput, setShowBackupInput] = useState(false);
  const [otpStatus, setOtpStatus] = useState("sending");

  useEffect(() => {
    const sendInitialOtp = async () => {
      try {
        const { error } = await authClient.twoFactor.sendOtp();

        if (error) {
          reportTwoFactorError(error, SEND_ERROR_COPY, router);
          setOtpStatus("failed");
          return;
        }

        setOtpStatus("sent");
      } catch {
        toast.error(SEND_ERROR_COPY.fallback);
        setOtpStatus("failed");
      }
    };

    sendInitialOtp();
  }, [router]);

  const handleResendOtp = async () => {
    try {
      const { error } = await authClient.twoFactor.sendOtp();

      if (error) {
        reportTwoFactorError(error, SEND_ERROR_COPY, router);
        return;
      }

      setOtpStatus("sent");
      toast.success("Verification code sent");
    } catch {
      toast.error(SEND_ERROR_COPY.fallback);
    }
  };

  const handleVerifyOtp = async () => {
    if (code.length !== 6) return;

    setIsPending(true);
    try {
      const { error } = await authClient.twoFactor.verifyOtp({ code });

      if (error) {
        reportTwoFactorError(error, VERIFY_ERROR_COPY, router);
        setCode("");
        return;
      }

      router.push(DEFAULT_LOGIN_REDIRECT);
    } catch {
      toast.error(VERIFY_ERROR_COPY.fallback);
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
        reportTwoFactorError(error, BACKUP_CODE_ERROR_COPY, router);
        return;
      }

      router.push(DEFAULT_LOGIN_REDIRECT);
    } catch {
      toast.error(BACKUP_CODE_ERROR_COPY.fallback);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Card className="flex flex-col gap-6">
      <CardHeader className="text-center">
        <CardTitle as="h1">Two Factor Authentication</CardTitle>
        <CardDescription>
          {showBackupInput
            ? "Enter one of your backup codes to access your account"
            : OTP_STATUS_DESCRIPTIONS[otpStatus]}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!showBackupInput ? (
          <div className="flex flex-col items-center gap-6">
            <InputOTP
              aria-label="Verification code"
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
            <div className="flex flex-col items-center">
              <Button
                type="button"
                variant="link"
                className="text-sm"
                onClick={handleResendOtp}
                disabled={isPending}
              >
                Resend code
              </Button>
              <Button
                type="button"
                variant="link"
                className="text-sm"
                onClick={() => setShowBackupInput(true)}
                disabled={isPending}
              >
                Use a backup code instead
              </Button>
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
            <Button
              type="button"
              variant="link"
              className="self-center text-sm"
              onClick={() => setShowBackupInput(false)}
              disabled={isPending}
            >
              Use email code instead
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
