"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@workspace/ui/components/button";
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

import { useSaveDisplayName } from "@/features/players/api/use-save-display-name";
import { displayNameSchema } from "@/features/players/schemas/display-name";

/**
 * @param {object} props
 * @param {string} props.displayName The player's display name, empty when they
 *   haven't picked one.
 * @param {() => void} [props.onSaved]
 */
export const DisplayNameForm = ({ displayName, onSaved }) => {
  const { mutate: saveDisplayName, isPending } = useSaveDisplayName();

  const form = useForm({
    resolver: zodResolver(displayNameSchema),
    defaultValues: { displayName },
  });

  const onSubmit = (values) => {
    saveDisplayName(values, {
      onSuccess: (saved) => {
        form.reset({ displayName: saved.displayName });
        onSaved?.();
      },
    });
  };

  return (
    <Form {...form}>
      <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="displayName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Display name</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  autoComplete="nickname"
                  disabled={isPending}
                />
              </FormControl>
              <FormDescription>
                The name you go by in rooms and teams.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={isPending}>
          Save display name
        </Button>
      </form>
    </Form>
  );
};
