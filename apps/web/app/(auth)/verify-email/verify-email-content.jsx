"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { authClient } from "@workspace/auth/auth-client";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { toast } from "@workspace/ui/components/sonner";

import { DEFAULT_LOGIN_REDIRECT } from "@/constants/routes";
import { authErrorMessage } from "@/features/auth/lib/auth-error-message";

const RESEND_ERROR_COPY = {
  codes: { VALIDATION_ERROR: "That email address isn't valid" },
  rateLimited: "Too many emails requested. Please try again in a few minutes.",
  fallback: "Failed to send verification email",
};

export function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email");
  const [isResending, setIsResending] = useState(false);

  const handleResend = async () => {
    if (!email) return;

    setIsResending(true);
    try {
      const { error } = await authClient.sendVerificationEmail({
        email,
        callbackURL: DEFAULT_LOGIN_REDIRECT,
      });

      if (error) {
        toast.error(authErrorMessage(error, RESEND_ERROR_COPY));
        return;
      }

      toast.success("Verification email sent");
    } catch {
      toast.error(RESEND_ERROR_COPY.fallback);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <Card className="flex flex-col gap-6">
      <CardHeader className="flex flex-col items-center gap-8 text-center">
        <CardTitle as="h1">Check your email</CardTitle>
        <CardDescription>
          {email ? (
            <>
              We sent a verification link to{" "}
              <span className="font-bold">{email}</span>
            </>
          ) : (
            "We sent a verification link to your email address"
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center gap-4">
          <Button
            variant="outline"
            className="w-full"
            onClick={handleResend}
            disabled={isResending || !email}
          >
            Resend verification email
          </Button>
          <Button asChild variant="link" className="text-sm">
            <Link href="/login">Back to login</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
