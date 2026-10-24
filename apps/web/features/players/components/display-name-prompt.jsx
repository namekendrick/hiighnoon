"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";

import { DisplayNameForm } from "@/features/players/components/display-name-form";
import { isDisplayNameRefusal } from "@/features/players/lib/action-refusal";

/**
 * @typedef {object} DisplayNamePrompt
 * @property {() => Promise<boolean>} askForDisplayName Opens the prompt, or
 *   waits on the one already open. Resolves `true` once a name is saved and
 *   `false` when the player dismisses the prompt.
 * @property {<T>(action: () => Promise<T>) => Promise<T>} runWithDisplayName
 *   Runs a server action. When the action is refused for a missing display
 *   name, asks for one and, once it's saved, runs the action again, once. A
 *   dismissed prompt leaves the refusal as the response, so nothing happens
 *   without a name.
 */

/** @type {import("react").Context<DisplayNamePrompt | null>} */
const DisplayNamePromptContext = createContext(null);

export const DisplayNamePromptProvider = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  /** @type {import("react").RefObject<((saved: boolean) => void)[]>} */
  const waiting = useRef([]);

  const prompt = useMemo(() => {
    const askForDisplayName = () => {
      setIsOpen(true);
      return new Promise((resolve) => waiting.current.push(resolve));
    };

    const runWithDisplayName = async (action) => {
      const response = await action();
      if (!isDisplayNameRefusal(response)) return response;
      return (await askForDisplayName()) ? action() : response;
    };

    return { askForDisplayName, runWithDisplayName };
  }, []);

  /** @param {boolean} saved */
  const answer = (saved) => {
    const resolvers = waiting.current;
    waiting.current = [];
    setIsOpen(false);
    resolvers.forEach((resolve) => resolve(saved));
  };

  return (
    <DisplayNamePromptContext.Provider value={prompt}>
      {children}
      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) answer(false);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pick a display name</DialogTitle>
            <DialogDescription>
              You need one to play. You can change it later in profile settings.
            </DialogDescription>
          </DialogHeader>
          <DisplayNameForm displayName="" onSaved={() => answer(true)} />
        </DialogContent>
      </Dialog>
    </DisplayNamePromptContext.Provider>
  );
};

/** @returns {DisplayNamePrompt} */
export const useDisplayNamePrompt = () => {
  const prompt = useContext(DisplayNamePromptContext);
  if (!prompt) {
    throw new Error(
      "useDisplayNamePrompt must be used within a DisplayNamePromptProvider.",
    );
  }

  return prompt;
};

/**
 * Opens the display name prompt on arrival, for a page that already knows its
 * player has no display name.
 */
export const AskForDisplayName = () => {
  const { askForDisplayName } = useDisplayNamePrompt();

  useEffect(() => {
    askForDisplayName();
  }, [askForDisplayName]);

  return null;
};
