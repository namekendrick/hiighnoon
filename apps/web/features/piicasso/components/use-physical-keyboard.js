import { useEffect } from "react";

import { actionForKeyPress } from "@/features/piicasso/lib/key-press";

const DIALOG = '[role="dialog"], [role="alertdialog"]';

/**
 * @param {import("@/features/piicasso/lib/puzzle-for-player").ViewedPuzzle} puzzle
 *   As the player sees it.
 * @param {ReturnType<typeof import("@/features/piicasso/components/use-guessing").useGuessing>} guessing
 */
export function usePhysicalKeyboard(
  puzzle,
  { picked, pick, guess, isGuessing },
) {
  useEffect(() => {
    /** @param {KeyboardEvent} event */
    const onKeyDown = (event) => {
      if (
        event.defaultPrevented ||
        isGuessing ||
        isTextField(event.target) ||
        document.querySelector(DIALOG)
      )
        return;

      const action = actionForKeyPress(event, puzzle, picked);
      if (!action) return;

      // Enter would also press a focused button, such as an on-screen key or
      // Guess, which would guess a second time or change the pick.
      event.preventDefault();
      if (action.kind === "guess") guess();
      else pick(action.letter);
    };

    // On the window, a key reaches this last, so a handler that has already
    // taken it has prevented its default, as a dialog does with the Escape
    // that closes it.
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [puzzle, picked, pick, guess, isGuessing]);
}

/**
 * @param {EventTarget | null} target
 * @returns {boolean}
 */
function isTextField(target) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.matches("input, textarea"))
  );
}
