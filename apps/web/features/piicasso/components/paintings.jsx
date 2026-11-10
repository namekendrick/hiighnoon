"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";

import { cn } from "@workspace/ui/lib/utils";

// A square image covers its frame, so every painting is drawn as wide as the
// row is tall, open or narrowed: two thirds of the row's width, which is the
// viewport's less the page's padding of 15px a side, up to 320px.
const SIZES = "(min-width: 510px) 320px, calc(66.67vw - 20px)";

const BOUNCE_STAGGER_MS = 200;

/**
 * @typedef {import("@/features/piicasso/lib/puzzle-for-player").ViewedPuzzle["paintings"]} ViewedPaintings
 */

/**
 * @param {object} props
 * @param {ViewedPaintings} props.paintings
 * @param {boolean} [props.isBouncing] Whether they bounce, in turn, as the
 *   preview's canvases do, once.
 * @param {() => void} [props.onBounced] Called once the last of them has
 *   bounced, which with reduced motion is at once.
 */
export function Paintings({ paintings, isBouncing = false, onBounced }) {
  const [openIndex, setOpenIndex] = useState(
    /** @type {number | null} */ (null),
  );
  const rowRef = useRef(/** @type {HTMLDivElement | null} */ (null));

  useLayoutEffect(() => {
    if (!isBouncing || !onBounced) return;

    // Reduced motion runs no animation, so then the bounce is over before the
    // page paints.
    const bounces = rowRef.current?.getAnimations({ subtree: true }) ?? [];
    if (bounces.length === 0) {
      onBounced();
      return;
    }
    let isCurrent = true;
    Promise.allSettled(bounces.map((bounce) => bounce.finished)).then(() => {
      if (isCurrent) onBounced();
    });
    return () => {
      isCurrent = false;
    };
  }, [isBouncing, onBounced]);

  return (
    <div className="@container w-full max-w-[680px]">
      <div
        ref={rowRef}
        onPointerLeave={(event) => {
          // A lifted finger leaves the row too, just before its tap opens a
          // painting.
          if (event.pointerType !== "touch") setOpenIndex(null);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setOpenIndex(null);
          }
        }}
        className="flex h-(--open-size) gap-[8px] [--open-size:min(320px,100cqi*2/3)] md:gap-[16px]"
      >
        {paintings.map((painting, index) => (
          <div
            key={index}
            onPointerMove={(event) => {
              // A finger scrolling the page would open every painting it
              // crosses.
              if (event.pointerType !== "touch" && openIndex !== index) {
                setOpenIndex(index);
              }
            }}
            onFocus={() => setOpenIndex(index)}
            onClick={() => setOpenIndex(index)}
            style={{ "--bounce-delay": `${index * BOUNCE_STAGGER_MS}ms` }}
            className={cn(
              "duration-game ease-spring-gentle relative min-w-0 transition-[flex-grow,flex-basis]",
              openIndex === index
                ? "grow-0 basis-(--open-size)"
                : "grow basis-0",
              isBouncing && "animate-canvas-bounce-once",
            )}
          >
            <Image
              src={painting.imageUrl}
              alt={textAlternativeOf(painting, index, paintings.length)}
              fill
              sizes={SIZES}
              preload
              tabIndex={0}
              className="border-piicasso-frame shadow-canvas focus-visible:focus-band rounded-[10px] border-[3px] object-cover md:border-[4px]"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Until the puzzle has ended, it says only which painting it is, because a
 * description would give the phrase away.
 *
 * @param {ViewedPaintings[number]} painting
 * @param {number} index From 0.
 * @param {number} count
 * @returns {string}
 */
function textAlternativeOf({ artist, style }, index, count) {
  const which = `Painting ${index + 1} of ${count}`;
  return artist ? `${which}: ${style}, in the style of ${artist}` : which;
}
