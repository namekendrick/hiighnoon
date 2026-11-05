"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, SendHorizontal } from "lucide-react";
import { useId, useState } from "react";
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
import { HiddenMark } from "@/features/iicebreaker/components/hidden-mark";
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
 * @param {object} props
 * @param {string} props.code
 * @param {string | null} props.savedAnswer
 * @param {boolean} props.isHidden Whether the room's creator has hidden the
 *   saved answer, which stays hidden when it's edited.
 */
export function AnswerBox({ code, savedAnswer, isHidden }) {
  const [isEditing, setIsEditing] = useState(false);

  if (savedAnswer === null || isEditing)
    return (
      <AnswerForm
        code={code}
        answer={savedAnswer ?? ""}
        isEditing={isEditing}
        isHidden={isHidden}
        onSaved={() => setIsEditing(false)}
      />
    );

  return (
    <SavedAnswer
      answer={savedAnswer}
      isHidden={isHidden}
      onEdit={() => setIsEditing(true)}
    />
  );
}

/**
 * The viewer's saved answer, with "Edit" when it's given `onEdit`.
 *
 * @param {{ answer: string, isHidden: boolean, onEdit?: () => void }} props
 */
export function SavedAnswer({ answer, isHidden, onEdit }) {
  const headingId = useId();

  return (
    <Card
      role="region"
      aria-labelledby={headingId}
      className="gap-3 px-5 py-5 md:px-6"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id={headingId} className="text-xl">
          Your answer
        </h2>
        {onEdit && (
          <Button type="button" variant="outline" size="sm" onClick={onEdit}>
            <Pencil aria-hidden="true" />
            Edit
          </Button>
        )}
      </div>
      {isHidden && <HiddenMark>Hidden by the room&apos;s creator</HiddenMark>}
      <p className="text-lg break-words whitespace-pre-wrap">{answer}</p>
    </Card>
  );
}

/**
 * @param {object} props
 * @param {string} props.code
 * @param {string} props.answer What the text box starts with.
 * @param {boolean} props.isEditing Whether this changes a saved answer.
 * @param {boolean} props.isHidden Whether the saved answer is hidden.
 * @param {() => void} props.onSaved
 */
function AnswerForm({ code, answer, isEditing, isHidden, onSaved }) {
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
                      <span>
                        {isHidden
                          ? "Hidden by the room's creator."
                          : "Everyone in this room can read it."}
                      </span>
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
