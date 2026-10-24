"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import {
  SIGN_IN_CODE_EXPIRY_MINUTES,
  SIGN_IN_CODE_LENGTH,
} from "@workspace/auth/constants";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@workspace/ui/components/form";
import { Input } from "@workspace/ui/components/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@workspace/ui/components/input-otp";
import { toast } from "@workspace/ui/components/sonner";

import { useSendSignInCode } from "@/features/auth/api/use-send-sign-in-code";
import { useSignInWithCode } from "@/features/auth/api/use-sign-in-with-code";
import {
  sendSignInCodeSchema,
  signInWithCodeSchema,
} from "@/features/auth/schemas/sign-in-code";

const codeFormSchema = signInWithCodeSchema.pick({ code: true });

const CODE_SLOTS = Array.from({ length: SIGN_IN_CODE_LENGTH }, (_, i) => i);
const FIRST_HALF = CODE_SLOTS.slice(0, Math.ceil(SIGN_IN_CODE_LENGTH / 2));
const SECOND_HALF = CODE_SLOTS.slice(FIRST_HALF.length);

/**
 * @param {object} props
 * @param {string} props.callbackUrl The page to come back to once signed in.
 */
export const LoginForm = ({ callbackUrl }) => {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState("email");

  return (
    <Card className="flex flex-col gap-10">
      <CardHeader className="text-center">
        <CardTitle as="h1">Login to continue</CardTitle>
        <CardDescription className="text-center text-sm">
          The same code signs you in or adds your email, and you keep what
          you&apos;ve played as a guest.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {step === "email" ? (
          <EmailStep
            email={email}
            onCodeSent={(sentTo) => {
              setEmail(sentTo);
              setStep("code");
            }}
          />
        ) : (
          <CodeStep
            email={email}
            callbackUrl={callbackUrl}
            onUseDifferentEmail={() => setStep("email")}
          />
        )}
      </CardContent>
    </Card>
  );
};

/**
 * @param {object} props
 * @param {string} props.email The address a code last went to, empty at first.
 * @param {(email: string) => void} props.onCodeSent
 */
const EmailStep = ({ email, onCodeSent }) => {
  const { mutate: sendCode, isPending } = useSendSignInCode();

  const form = useForm({
    resolver: zodResolver(sendSignInCodeSchema),
    defaultValues: { email },
  });

  const onSubmit = (values) => {
    sendCode(values, {
      onSuccess: (sent) => onCodeSent(sent.email),
      onError: () => form.setFocus("email"),
    });
  };

  return (
    <Form {...form}>
      <form
        className="flex flex-col gap-6"
        onSubmit={form.handleSubmit(onSubmit)}
      >
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  type="email"
                  autoComplete="email"
                  placeholder="me@example.com"
                  // Only back from the code step: the button that came here is
                  // gone, so focus would otherwise drop to the page.
                  autoFocus={Boolean(email)}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={isPending}>
          Send code
        </Button>
      </form>
    </Form>
  );
};

/**
 * @param {object} props
 * @param {string} props.email The address the code went to.
 * @param {string} props.callbackUrl
 * @param {() => void} props.onUseDifferentEmail
 */
const CodeStep = ({ email, callbackUrl, onUseDifferentEmail }) => {
  const {
    mutate: signIn,
    isPending: isSigningIn,
    isSuccess: isSignedIn,
  } = useSignInWithCode();
  const { mutate: sendCode, isPending: isSending } = useSendSignInCode();
  // Still busy once signed in, while the browser loads the next page.
  const isBusy = isSigningIn || isSignedIn || isSending;

  const form = useForm({
    resolver: zodResolver(codeFormSchema),
    defaultValues: { code: "" },
  });

  const clearCode = () => {
    form.resetField("code");
    form.setFocus("code");
  };

  const onSubmit = ({ code }) => {
    signIn({ email, code, callbackUrl }, { onError: clearCode });
  };

  const sendNewCode = () => {
    sendCode(
      { email },
      {
        onSuccess: () => {
          clearCode();
          toast.success("We sent a new code");
        },
      },
    );
  };

  return (
    <Form {...form}>
      <form
        className="flex flex-col gap-6"
        onSubmit={form.handleSubmit(onSubmit)}
      >
        <FormField
          control={form.control}
          name="code"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Code</FormLabel>
              <FormControl>
                <InputOTP
                  {...field}
                  maxLength={SIGN_IN_CODE_LENGTH}
                  // Without it, a pasted "123 456" is cut to "123 45".
                  pasteTransformer={(text) => text.replace(/\s/g, "")}
                  autoFocus
                >
                  <InputOTPGroup>
                    {FIRST_HALF.map((index) => (
                      <InputOTPSlot key={index} index={index} />
                    ))}
                  </InputOTPGroup>
                  <InputOTPSeparator />
                  <InputOTPGroup>
                    {SECOND_HALF.map((index) => (
                      <InputOTPSlot key={index} index={index} />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </FormControl>
              <FormDescription>
                We sent a {SIGN_IN_CODE_LENGTH}-digit code to{" "}
                <span className="text-foreground font-650 wrap-anywhere">
                  {email}
                </span>
                . It lasts {SIGN_IN_CODE_EXPIRY_MINUTES} minutes.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={isBusy}>
          Sign in
        </Button>
        <div className="flex flex-col items-center">
          <Button
            type="button"
            variant="link"
            onClick={sendNewCode}
            disabled={isBusy}
          >
            Send a new code
          </Button>
          <Button
            type="button"
            variant="link"
            onClick={onUseDifferentEmail}
            disabled={isBusy}
          >
            Use a different email
          </Button>
        </div>
      </form>
    </Form>
  );
};
