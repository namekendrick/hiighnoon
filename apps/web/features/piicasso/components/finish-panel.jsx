"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";
import { Textarea } from "@workspace/ui/components/textarea";

import { PIICASSO } from "@/features/piicasso/lib/game";
import { describeResult } from "@/features/piicasso/lib/result";
import { shareableResult } from "@/features/piicasso/lib/shareable-result";

/**
 * @typedef {import("@/features/piicasso/lib/puzzle-for-player").EndedPuzzle} EndedPuzzle
 * @typedef {{ status: "ready" } | { status: "copied" } | { status: "refused", text: string }} Copying
 */

/**
 * The panel opens over the page by itself as it first appears, and again
 * from its button.
 *
 * @param {{ puzzle: EndedPuzzle, announce: (texts: string[]) => void }} props
 */
export function FinishPanel({ puzzle, announce }) {
  return (
    <Dialog defaultOpen>
      <DialogTrigger asChild>
        <Button>See result</Button>
      </DialogTrigger>
      {/* The dialog renders outside the page's game scope, so it sets its
          own for its numbers' colours. */}
      <DialogContent
        data-game={PIICASSO.slug}
        className="flex max-h-[calc(100svh-2rem)] flex-col items-center gap-5 overflow-y-auto px-5 pt-12 pb-8 text-center md:px-8"
      >
        <DialogTitle className="piicasso-face text-[34px]/[1.1] tracking-[-0.02em] text-balance md:text-[44px]/[1.08]">
          {puzzle.phrase}
        </DialogTitle>
        <DialogDescription className="text-fg-1 font-750 text-[18px]">
          {describeResult(puzzle.result)}
        </DialogDescription>
        {/* Safari stops exposing a list without markers as a list, label and
            all, unless its role is given. */}
        <ol
          role="list"
          aria-label="How the paintings were made"
          className="flex flex-col gap-3 text-left"
        >
          {puzzle.paintings.map(({ artist, style }, index) => (
            <li key={index} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="bg-game text-game-ink font-750 grid size-[28px] shrink-0 place-items-center rounded-full text-[14px]"
              >
                {index + 1}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="font-650">{style}</span>
                <span className="text-fg-2 text-[14px]">
                  in the style of {artist}
                </span>
              </span>
            </li>
          ))}
        </ol>
        <CopyResult puzzle={puzzle} announce={announce} />
      </DialogContent>
    </Dialog>
  );
}

/**
 * The hub's URL in the shareable result is the page's own origin, so a
 * preview deploy shares its own.
 *
 * @param {{ puzzle: EndedPuzzle, announce: (texts: string[]) => void }} props
 */
function CopyResult({ puzzle, announce }) {
  const [copying, setCopying] = useState(
    /** @type {Copying} */ ({ status: "ready" }),
  );
  const fieldId = useId();
  const field = useRef(/** @type {HTMLTextAreaElement | null} */ (null));

  // Each refusal is a new state, so a second one selects the text again.
  useEffect(() => {
    if (copying.status !== "refused") return;
    field.current?.focus();
    field.current?.select();
  }, [copying]);

  const copy = async () => {
    const text = shareableResult(puzzle, window.location.origin);
    try {
      await navigator.clipboard.writeText(text);
      setCopying({ status: "copied" });
      announce(["Result copied."]);
    } catch {
      setCopying({ status: "refused", text });
    }
  };

  return (
    <>
      <Button type="button" onClick={copy}>
        {copying.status === "copied" ? (
          <>
            <Check aria-hidden="true" />
            Copied
          </>
        ) : (
          <>
            <Copy aria-hidden="true" />
            Copy result
          </>
        )}
      </Button>
      {copying.status === "refused" && (
        <div className="flex w-full flex-col gap-3 text-left">
          <label htmlFor={fieldId} className="text-fg-2 text-[14px]">
            We couldn&apos;t copy your result. Copy it from here.
          </label>
          <Textarea
            ref={field}
            id={fieldId}
            readOnly
            rows={3}
            value={copying.text}
            className="field-sizing-content resize-none"
          />
        </div>
      )}
    </>
  );
}
