"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, SendHorizontal } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@workspace/ui/components/button";
import { Card } from "@workspace/ui/components/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@workspace/ui/components/form";
import { Textarea } from "@workspace/ui/components/textarea";
import { cn } from "@workspace/ui/lib/utils";

import { useSaveAnswer } from "@/features/iicebreaker/api/use-save-answer";
import { charactersOf } from "@/features/iicebreaker/lib/characters";
import {
  MAX_ANSWER_LENGTH,
  answerSchema,
} from "@/features/iicebreaker/schemas/answer";

const SHOW_COUNT_FROM = MAX_ANSWER_LENGTH - 40;

/**
 * The viewer's answer to an open room they're in: a form until they've saved
 * one, then their answer with "Edit".
 *
 * @param {{ code: string, savedAnswer: string | null }} props
 */
export function AnswerBox({ code, savedAnswer }) {
  const [isEditing, setIsEditing] = useState(false);

  if (savedAnswer === null || isEditing)
    return (
      <AnswerForm
        code={code}
        answer={savedAnswer ?? ""}
        isEditing={isEditing}
        onSaved={() => setIsEditing(false)}
      />
    );

  return <SavedAnswer answer={savedAnswer} onEdit={() => setIsEditing(true)} />;
}

/**
 * The viewer's saved answer, with "Edit" when it's given `onEdit`.
 *
 * @param {{ answer: string, onEdit?: () => void }} props
 */
export function SavedAnswer({ answer, onEdit }) {
  return (
    <Card className="gap-3 px-5 py-5 md:px-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl">Your answer</h2>
        {onEdit && (
          <Button type="button" variant="outline" size="sm" onClick={onEdit}>
            <Pencil aria-hidden="true" />
            Edit
          </Button>
        )}
      </div>
      <p className="text-lg break-words whitespace-pre-wrap">{answer}</p>
    </Card>
  );
}

/**
 * @param {object} props
 * @param {string} props.code
 * @param {string} props.answer What the text box starts with.
 * @param {boolean} props.isEditing Whether this changes a saved answer.
 * @param {() => void} props.onSaved
 */
function AnswerForm({ code, answer, isEditing, onSaved }) {
  const { mutate: saveAnswer, isPending } = useSaveAnswer(code);

  const form = useForm({
    resolver: zodResolver(answerSchema),
    defaultValues: { answer },
  });
  const length = charactersOf(form.watch("answer").trim()).length;

  const onSubmit = (values) => {
    saveAnswer(values, {
      onSuccess: (room) => {
        if (room) onSaved();
      },
    });
  };

  return (
    <Card className="px-5 py-5 md:px-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <FormField
            control={form.control}
            name="answer"
            render={({ field }) => (
              <FormItem className="gap-3">
                <FormLabel className="display-face text-xl">
                  Your answer
                </FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    rows={3}
                    autoFocus={isEditing}
                    disabled={isPending}
                    className="resize-none"
                  />
                </FormControl>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 flex-col gap-1 pt-1">
                    <FormDescription className="flex flex-wrap gap-x-3">
                      <span>Nobody else sees it until the reveal.</span>
                      {length >= SHOW_COUNT_FROM && (
                        <span
                          className={cn(
                            "tabular-nums",
                            length > MAX_ANSWER_LENGTH && "text-destructive",
                          )}
                        >
                          {length}/{MAX_ANSWER_LENGTH}
                        </span>
                      )}
                    </FormDescription>
                    <FormMessage />
                  </div>
                  <Button
                    type="submit"
                    className="shrink-0"
                    disabled={isPending}
                  >
                    <SendHorizontal aria-hidden="true" />
                    Send
                  </Button>
                </div>
              </FormItem>
            )}
          />
        </form>
      </Form>
    </Card>
  );
}
