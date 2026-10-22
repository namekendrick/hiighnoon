"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@workspace/ui/components/button";
import { Card, CardContent } from "@workspace/ui/components/card";
import {
  Form,
  FormField,
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
} from "@workspace/ui/components/form";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";

import { useUpdateAccount } from "@/features/account/api";
import { DeleteAccountModal } from "@/features/account/components/delete-account-modal";
import { accountNameSchema } from "@/features/account/schemas";

export const AccountSettings = ({ account }) => {
  const router = useRouter();
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const { mutate: updateAccount, isPending } = useUpdateAccount();

  const form = useForm({
    resolver: zodResolver(accountNameSchema),
    defaultValues: {
      name: account.name ?? "",
    },
  });

  const onSubmit = (values) => {
    updateAccount(
      { accountId: account.id, values },
      {
        onSuccess: () => {
          form.reset(values);
          router.refresh();
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-y-8">
      <Form {...form}>
        <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)}>
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Account Name</FormLabel>
                <FormControl>
                  <Input {...field} disabled={isPending} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={isPending}>
            Save Changes
          </Button>
        </form>
      </Form>
      <div className="space-y-6">
        <Label>Danger Zone</Label>
        <Card className="border-red-300 pt-6">
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <div className="text-sm font-medium">Delete account</div>
                <div className="text-muted-foreground text-xs">
                  Deleting your account is irreversible
                </div>
              </div>
              <Button
                onClick={() => setIsDeleteOpen(true)}
                type="button"
                variant="destructive"
              >
                <Trash2 className="h-4 w-4" /> Delete Account
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      <DeleteAccountModal
        account={account}
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
      />
    </div>
  );
};
