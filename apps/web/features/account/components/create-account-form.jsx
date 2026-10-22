"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";

import { Button } from "@workspace/ui/components/button";
import {
  Form,
  FormField,
  FormControl,
  FormItem,
  FormMessage,
} from "@workspace/ui/components/form";
import { Input } from "@workspace/ui/components/input";

import { accountRoute } from "@/constants/routes";
import { useCreateAccount } from "@/features/account/api";
import { accountNameSchema } from "@/features/account/schemas";

export const CreateAccountForm = () => {
  const router = useRouter();
  const { mutate: createAccount, isPending } = useCreateAccount();

  const form = useForm({
    resolver: zodResolver(accountNameSchema),
    defaultValues: {
      name: "",
    },
  });

  const onSubmit = (values) => {
    createAccount(values, {
      onSuccess: (data) => {
        router.push(accountRoute(data.accountId));
        router.refresh();
      },
    });
  };

  return (
    <Form {...form}>
      <form
        className="mt-4 w-full max-w-[400px] space-y-2"
        onSubmit={form.handleSubmit(onSubmit)}
      >
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <Input
                  {...field}
                  placeholder="Example Co."
                  disabled={isPending}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={isPending} className="w-full">
          Create account
        </Button>
      </form>
    </Form>
  );
};
