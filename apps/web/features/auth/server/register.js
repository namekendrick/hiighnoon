"use server";

import { auth } from "@workspace/auth";

import { DEFAULT_LOGIN_REDIRECT } from "@/constants/routes";
import { registerSchema } from "@/features/auth/schemas";
import { getClientIp } from "@/features/auth/lib/request-ip";
import { isDisposableEmail } from "@/features/auth/lib/is-disposable-email";
import { checkRateLimit } from "@/features/auth/server/rate-limit";
import { invalidFields } from "@/lib/action-response";

export const register = async (values) => {
  const validatedFields = registerSchema.safeParse(values);

  if (!validatedFields.success) return invalidFields(validatedFields.error);

  const { email, password, confirmPassword } = validatedFields.data;

  if (isDisposableEmail(email)) {
    return {
      status: 400,
      message: "Please use a permanent email address.",
      data: null,
    };
  }

  const ip = await getClientIp();

  if (ip) {
    const allowed = await checkRateLimit(`signup:${ip}`, {
      windowMs: 60_000,
      max: 5,
    });
    if (!allowed) {
      return {
        status: 429,
        message: "Too many signup attempts. Please try again in a minute.",
        data: null,
      };
    }
  }

  try {
    await auth.api.signUpEmail({
      body: {
        name: email,
        email,
        password,
        confirmPassword,
        callbackURL: DEFAULT_LOGIN_REDIRECT,
      },
      asResponse: false,
    });

    return {
      status: 200,
      message: "Verification email sent",
      data: { email },
    };
  } catch (error) {
    console.error("Registration failed", {
      error_message: error?.message,
      status_code: error?.statusCode,
    });
    return {
      status: error?.statusCode ?? 500,
      message: error?.body?.message ?? "Something went wrong",
      data: null,
    };
  }
};
