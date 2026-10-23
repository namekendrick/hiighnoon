"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { usePathname, useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";

import { authClient } from "@workspace/auth/auth-client";
import { Button } from "@workspace/ui/components/button";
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
import { toast } from "@workspace/ui/components/sonner";
import { Switch } from "@workspace/ui/components/switch";

import { useSaveProfileSettings } from "@/features/auth/api";
import { DisableTwoFactorDialog } from "@/features/auth/components/disable-two-factor-dialog";
import { EnableTwoFactorDialog } from "@/features/auth/components/enable-two-factor-dialog";
import { accountSettingsSchema } from "@/features/auth/schemas";

export const ProfileSettings = ({ user }) => {
  const router = useRouter();
  const pathname = usePathname();
  const [showEnableDialog, setShowEnableDialog] = useState(false);
  const [showDisableDialog, setShowDisableDialog] = useState(false);
  const [isChangingEmail, setIsChangingEmail] = useState(false);
  const twoFactorId = useId();
  const twoFactorDescriptionId = useId();

  const { mutate: saveProfileSettings, isPending: isSavingSettings } =
    useSaveProfileSettings();

  const isPending = isSavingSettings || isChangingEmail;

  const form = useForm({
    resolver: zodResolver(accountSettingsSchema),
    defaultValues: {
      name: user.name ?? "",
      email: user.email ?? "",
      password: "",
      newPassword: "",
    },
  });

  const onSubmit = async (values) => {
    const emailChanged = values.email && values.email !== user.email;
    const nameOrPasswordChanged =
      values.name !== user.name || (values.password && values.newPassword);

    const resetForm = () =>
      form.reset({
        name: values.name,
        email: user.email,
        password: "",
        newPassword: "",
      });

    try {
      if (emailChanged) {
        setIsChangingEmail(true);
        const { error } = await authClient.changeEmail({
          newEmail: values.email,
          callbackURL: pathname,
        });
        setIsChangingEmail(false);

        if (error) {
          toast.error(error.message || "Failed to change email");
          return;
        }

        toast.success(`Verification email sent to ${values.email}`, {
          description: "Your email will be updated once verified.",
        });
        form.setValue("email", user.email);
      }

      if (nameOrPasswordChanged) {
        saveProfileSettings(
          {
            name: values.name,
            password: values.password,
            newPassword: values.newPassword,
          },
          { onSuccess: resetForm },
        );
      } else if (emailChanged) {
        resetForm();
      }
    } catch {
      setIsChangingEmail(false);
      toast.error("Something went wrong");
    }
  };

  const handleTwoFactorToggle = (checked) => {
    if (checked) {
      setShowEnableDialog(true);
    } else {
      setShowDisableDialog(true);
    }
  };

  const handleTwoFactorSuccess = () => {
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-y-2">
      <Form {...form}>
        <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="space-y-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} disabled={isPending}></Input>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input {...field} type="email" disabled={isPending}></Input>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="******"
                      type="password"
                      disabled={isPending}
                    ></Input>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New Password</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="******"
                      type="password"
                      disabled={isPending}
                    ></Input>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="bg-card rounded-panel shadow-panel flex flex-row items-center justify-between gap-4 border p-5">
              <div className="space-y-0.5">
                <Label htmlFor={twoFactorId}>Two Factor Authentication</Label>
                <p
                  id={twoFactorDescriptionId}
                  className="text-muted-foreground text-sm"
                >
                  Enable two factor authentication for your account
                </p>
              </div>
              <Switch
                id={twoFactorId}
                aria-describedby={twoFactorDescriptionId}
                checked={user?.twoFactorEnabled ?? false}
                onCheckedChange={handleTwoFactorToggle}
              />
            </div>
          </div>
          <Button type="submit" disabled={isPending}>
            Save Changes
          </Button>
        </form>
      </Form>

      <EnableTwoFactorDialog
        open={showEnableDialog}
        onOpenChange={setShowEnableDialog}
        onSuccess={handleTwoFactorSuccess}
      />
      <DisableTwoFactorDialog
        open={showDisableDialog}
        onOpenChange={setShowDisableDialog}
        onSuccess={handleTwoFactorSuccess}
      />
    </div>
  );
};
