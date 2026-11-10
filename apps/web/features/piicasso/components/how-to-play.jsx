"use client";

import { CircleHelp } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";
import { cn } from "@workspace/ui/lib/utils";

const RULES = [
  "Guess it letter by letter.",
  "Spaces and punctuation are filled in for you.",
  "Three wrong letters and the puzzle ends.",
  "A new puzzle arrives at midnight.",
];

const DABS = [
  "bg-piicasso-splat-ochre",
  "bg-piicasso-splat-teal",
  "bg-piicasso-pink",
];

/**
 * Closing the dialog returns focus to whatever had it as the dialog opened,
 * which is nothing when it opened by itself on arrival.
 *
 * @param {{ opensByItself: boolean }} props
 */
export function HowToPlay({ opensByItself }) {
  const [isOpen, setIsOpen] = useState(false);
  const focusedBefore = useRef(/** @type {Element | null} */ (null));

  useEffect(() => {
    if (opensByItself) setIsOpen(true);
  }, [opensByItself]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="glass"
          size="icon"
          className="focus-visible:focus-band"
        >
          <CircleHelp aria-hidden="true" className="size-[22px]" />
          <span className="sr-only">How to play</span>
        </Button>
      </DialogTrigger>
      <DialogContent
        onOpenAutoFocus={() => {
          focusedBefore.current = document.activeElement;
        }}
        onCloseAutoFocus={(event) => {
          // Radix would focus the help button, which didn't have focus when
          // the dialog opened by itself.
          event.preventDefault();
          if (focusedBefore.current instanceof HTMLElement)
            focusedBefore.current.focus();
        }}
      >
        <DialogHeader className="text-left">
          <DialogTitle className="piicasso-face text-[30px]/[1.1] tracking-[-0.02em]">
            How to play
          </DialogTitle>
          <DialogDescription className="text-fg-1 text-base text-pretty">
            Three paintings illustrate one secret phrase.
          </DialogDescription>
        </DialogHeader>
        {/* Safari stops exposing a list without markers as a list unless its
            role is given. */}
        <ul role="list" className="flex flex-col gap-3 text-pretty">
          {RULES.map((rule, index) => (
            <li key={rule} className="flex gap-3">
              <span
                aria-hidden="true"
                className={cn(
                  "mt-[6px] size-[10px] shrink-0 rounded-[42%_58%_63%_37%/41%_44%_56%_59%]",
                  DABS[index % DABS.length],
                )}
              />
              {rule}
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
