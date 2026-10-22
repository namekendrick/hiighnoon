"use server";

import { requireAuth } from "@workspace/auth/auth-utils";
import { prisma } from "@workspace/database";
import {
  getOperatedAccounts,
  isAccountOperator,
} from "@workspace/database/queries/account";

import { accountNameSchema } from "@/features/account/schemas";
import { createAccountRecord } from "@/features/account/server/create-account-record";
import { invalidFields } from "@/lib/action-response";
import { idSchema } from "@/lib/validation";

export async function createAccount(values) {
  const session = await requireAuth();

  const validatedFields = accountNameSchema.safeParse(values);
  if (!validatedFields.success) return invalidFields(validatedFields.error);

  const { name } = validatedFields.data;

  try {
    const account = await createAccountRecord(prisma, {
      name,
      userId: session.user.id,
    });

    return {
      status: 200,
      message: "Account created",
      data: { accountId: account.id },
    };
  } catch (err) {
    console.error("Account creation failed", {
      user_id: session.user.id,
      error_message: err?.message,
    });
    return { status: 500, message: "Something went wrong" };
  }
}

export async function updateAccount(accountId, values) {
  const session = await requireAuth();

  if (!(await isAccountOperator(accountId, session.user.id)))
    return { status: 403, message: "Access denied" };

  const validatedFields = accountNameSchema.safeParse(values);
  if (!validatedFields.success) return invalidFields(validatedFields.error);

  const { name } = validatedFields.data;

  try {
    await prisma.account.update({
      where: { id: accountId },
      data: { name },
    });

    return { status: 200, message: "Account updated" };
  } catch (err) {
    console.error("Account update failed", {
      account_id: accountId,
      user_id: session.user.id,
      error_message: err?.message,
    });
    return { status: 500, message: "Something went wrong" };
  }
}

export async function deleteAccount(accountId) {
  const parsed = idSchema.safeParse(accountId);
  if (!parsed.success) return invalidFields(parsed.error);

  const session = await requireAuth();

  if (!(await isAccountOperator(accountId, session.user.id)))
    return { status: 403, message: "Access denied" };

  try {
    await prisma.account.delete({
      where: { id: accountId },
    });

    const remainingAccounts = await getOperatedAccounts(session.user.id);

    return {
      status: 200,
      message: "Account deleted",
      data: { remainingAccounts },
    };
  } catch (err) {
    console.error("Account deletion failed", {
      account_id: accountId,
      user_id: session.user.id,
      error_message: err?.message,
    });
    return { status: 500, message: "Something went wrong" };
  }
}
