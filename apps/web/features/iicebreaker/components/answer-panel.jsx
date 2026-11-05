import { useId } from "react";

import { Card } from "@workspace/ui/components/card";
import { cn } from "@workspace/ui/lib/utils";

import {
  MysteryAvatar,
  PlayerAvatar,
} from "@/features/iicebreaker/components/player-avatar";
import { answerSizeOf } from "@/features/iicebreaker/lib/answer-size";

/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").RoomPlayer} RoomPlayer
 * @typedef {import("@/features/iicebreaker/lib/name-decode").NameFrame} NameFrame
 */

/**
 * The panel under the question that open answers and the reveal share, which
 * assistive technology calls `label` and describes by what it shows.
 *
 * @param {object} props
 * @param {string} props.label Such as "Ada Lovelace's answer".
 * @param {string} props.descriptionId The id of what it shows.
 * @param {import("react").ReactNode} props.children
 * @param {import("react").Ref<HTMLDivElement>} [props.ref]
 * @param {number} [props.tabIndex]
 */
export function AnswerRegion({
  label,
  descriptionId,
  children,
  ref,
  tabIndex,
}) {
  const labelId = useId();

  return (
    <Card
      ref={ref}
      tabIndex={tabIndex}
      role="region"
      aria-labelledby={labelId}
      aria-describedby={descriptionId}
      className="scroll-mt-4 gap-5 px-5 py-6 md:px-8 md:py-8"
    >
      <h2 id={labelId} className="sr-only">
        {label}
      </h2>
      {children}
    </Card>
  );
}

/**
 * An answer shown large and centred under the question, in iicebreaker's face
 * and sized by its length, with what goes beneath it, such as its author.
 *
 * @param {object} props
 * @param {string} props.label What assistive technology calls the panel.
 * @param {string} props.text
 * @param {string} props.typed The start of `text` that has typed out so far.
 * @param {import("react").ReactNode} [props.children] What goes beneath the
 *   answer.
 * @param {import("react").Ref<HTMLDivElement>} [props.ref]
 * @param {number} [props.tabIndex]
 */
export function AnswerPanel({ label, text, typed, children, ref, tabIndex }) {
  const textId = useId();
  const size = answerSizeOf(text);

  return (
    <AnswerRegion
      ref={ref}
      tabIndex={tabIndex}
      label={label}
      descriptionId={textId}
    >
      <p
        id={textId}
        style={{
          "--answer-size": `${size.phone}px`,
          "--answer-size-wide": `${size.wide}px`,
        }}
        className="font-iicebreaker text-center text-(length:--answer-size) leading-[1.25] font-semibold text-pretty wrap-anywhere whitespace-pre-wrap md:text-(length:--answer-size-wide)"
      >
        {typed}
        {/* What's still to type is there but transparent, so the answer keeps
            its final lines as it types, and assistive technology gets it
            whole from the start. */}
        <span className="text-transparent">{text.slice(typed.length)}</span>
      </p>
      {children}
    </AnswerRegion>
  );
}

/**
 * Who wrote an answer: their initials avatar and display name. While the
 * reveal decodes the name, `decode` is what it shows, with a "?" for the
 * initials until it's decoded.
 *
 * @param {object} props
 * @param {RoomPlayer} props.player
 * @param {number} props.index Their place in the room's order, from 0.
 * @param {NameFrame | null} [props.decode]
 */
export function AnswerAuthor({ player, index, decode = null }) {
  const isScrambled = decode !== null && !decode.isDecoded;

  return (
    // Clipped across, because a scramble of a long name, kept to one line,
    // can be wider than the panel on a phone.
    <p className="flex min-w-0 items-center justify-center gap-3 overflow-x-clip">
      {isScrambled ? (
        <MysteryAvatar />
      ) : (
        <PlayerAvatar player={player} index={index} />
      )}
      <span className="font-650 relative min-w-0 text-lg wrap-anywhere">
        {isScrambled ? (
          <>
            {/* The name holds the line's size, so nothing moves as the
                scramble's letters change, and it's what assistive technology
                reads instead. Forced colours would show it if it were
                transparent, but they leave its opacity alone. */}
            <span className="opacity-0">{player.displayName}</span>
            <span
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center whitespace-nowrap"
            >
              {decode.text}
            </span>
          </>
        ) : (
          <span className={cn(decode?.isRainbow && "rainbow-text")}>
            {player.displayName}
          </span>
        )}
      </span>
    </p>
  );
}
