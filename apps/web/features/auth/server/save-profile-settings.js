"use server";

import { headers } from "next/headers";

import { auth } from "@workspace/auth";
import { requireAuth } from "@workspace/auth/auth-utils";
import { prisma } from "@workspace/database";

import { accountSettingsSchema } from "@/features/auth/schemas";
import { invalidFields } from "@/lib/action-response";

export const saveProfileSettings = async (values) => {
  const session = await requireAuth();
  if (!session) return { status: 401, message: "Unauthorized" };

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
  });
  if (!dbUser) return { status: 401, message: "Unauthorized" };

  const validatedFields = accountSettingsSchema.safeParse(values);
  if (!validatedFields.success) return invalidFields(validatedFields.error);

  const { name, password, newPassword } = validatedFields.data;

  try {
    if (password && newPassword) {
      await auth.api.changePassword({
        body: {
          currentPassword: password,
          newPassword: newPassword,
        },
        headers: await headers(),
      });
    }

    await prisma.user.update({
      where: { id: session.user.id },
      data: { name },
    });

    return { status: 200, message: "Settings updated" };
  } catch (error) {
    if (error?.body?.message) {
      return {
        status: error.status || 400,
        message: error.body.message,
      };
    }

    return {
      status: 500,
      message: "Something went wrong",
    };
  }
};
