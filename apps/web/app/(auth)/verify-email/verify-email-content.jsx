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

export function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email");
  const [isResending, setIsResending] = useState(false);

  const handleResend = async () => {
    if (!email) return;

    setIsResending(true);
    try {
      await authClient.sendVerificationEmail({
        email,
        callbackURL: DEFAULT_LOGIN_REDIRECT,
      });
      toast.success("Verification email sent");
    } catch {
      toast.error("Failed to send verification email");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <Card className="flex flex-col gap-6">
      <CardHeader className="flex flex-col items-center gap-8 text-center">
        <CardTitle>Check your email</CardTitle>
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
          <Link
            href="/login"
            className="text-muted-foreground hover:text-primary text-sm underline"
          >
            Back to login
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
