import { useLayoutEffect, useRef } from "react";

import { cn } from "@workspace/ui/lib/utils";

import { MARK_NAMES } from "@/features/piicasso/lib/mark-names";

/**
 * @typedef {import("@/features/piicasso/lib/puzzle-for-player").Cell} Cell
 * @typedef {import("@/features/piicasso/lib/puzzle-for-player").Tile} Tile
 * @typedef {import("@/features/piicasso/lib/reveal-order").TilePosition} TilePosition
 */

const LARGEST_TILE = "44px";
// In tile widths: a punctuation mark's, and the gap between a word's cells.
const MARK_WIDTH = 0.5;
const GAP_WIDTH = 0.1;

const FLIP_STAGGER_MS = 200;

const FACE = "piicasso-face text-[length:calc(var(--tile)*0.62)]";

/**
 * @param {object} props
 * @param {Cell[][]} props.words
 * @param {TilePosition[] | null} props.reveal The tiles to flip over one after
 *   another, in order, while the rest show at once, or `null` for none.
 * @param {(reveal: TilePosition[]) => void} props.onTurned Called with
 *   `reveal` once its last tile has turned, which with reduced motion is at
 *   once.
 */
export function PhraseTiles({ words, reveal, onTurned }) {
  const listRef = useRef(/** @type {HTMLOListElement | null} */ (null));

  useLayoutEffect(() => {
    if (!reveal) return;

    // Reduced motion runs no animation, and a reply that fills nothing starts
    // none, so then the reveal is over before the page paints.
    const flips = listRef.current?.getAnimations({ subtree: true }) ?? [];
    if (flips.length === 0) {
      onTurned(reveal);
      return;
    }
    let isCurrent = true;
    // A flip cut short, as by the next reply's reveal, rejects, and still
    // counts as over.
    Promise.allSettled(flips.map((flip) => flip.finished)).then(() => {
      if (isCurrent) onTurned(reveal);
    });
    return () => {
      isCurrent = false;
    };
  }, [reveal, onTurned]);

  return (
    <div className="@container w-full">
      {/* Safari stops exposing a list without markers as a list, label and
          all, unless its role is given. */}
      <ol
        ref={listRef}
        role="list"
        aria-label="Phrase"
        style={{
          "--tile": tileWidth(words),
          "--mark-width": MARK_WIDTH,
          "--gap-width": GAP_WIDTH,
        }}
        className="flex flex-wrap justify-center gap-x-[calc(var(--tile)*0.6)] gap-y-[calc(var(--tile)*0.36)]"
      >
        {words.map((cells, wordIndex) => (
          <li key={wordIndex} className="flex">
            <span className="sr-only">{readingOf(cells)}</span>
            <span
              aria-hidden="true"
              className="flex gap-[calc(var(--tile)*var(--gap-width))]"
            >
              {cells.map((cell, cellIndex) =>
                cell.kind === "tile" ? (
                  <PhraseTile
                    key={cellIndex}
                    tile={cell}
                    turn={turnOf(reveal, wordIndex, cellIndex)}
                  />
                ) : (
                  <span
                    key={cellIndex}
                    className={cn(
                      "text-fg-1 grid h-[calc(var(--tile)*1.15)] w-[calc(var(--tile)*var(--mark-width))] place-items-center",
                      FACE,
                    )}
                  >
                    {cell.mark}
                  </span>
                ),
              )}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * @param {{ tile: Tile, turn: number | null }} props `turn` is the tile's place
 *   in the reveal, from 0, or `null` for a tile outside it.
 */
function PhraseTile({ tile, turn }) {
  const isFlipping = turn !== null;

  return (
    <span
      style={
        isFlipping
          ? { "--flip-delay": `${turn * FLIP_STAGGER_MS}ms` }
          : undefined
      }
      className={cn(
        "shadow-phrase-tile text-piicasso-ink grid h-[calc(var(--tile)*1.15)] w-(--tile) place-items-center rounded-[calc(var(--tile)*0.28)]",
        FACE,
        tile.letter
          ? "bg-piicasso-tile"
          : "bg-piicasso-tile-blank inset-ring-piicasso-ink/10 inset-ring",
        tile.isMissed && "text-piicasso-missed",
        isFlipping && "animate-letter-flip-once",
      )}
    >
      <span className={cn(isFlipping && "animate-letter-show-once")}>
        {tile.letter}
      </span>
    </span>
  );
}

/**
 * @param {TilePosition[] | null} reveal
 * @param {number} word
 * @param {number} cell
 * @returns {number | null} The turn of the tile at `word` and `cell` in
 *   `reveal`, counting from 0, or `null` when it isn't in it.
 */
function turnOf(reveal, word, cell) {
  const turn =
    reveal?.findIndex((tile) => tile.word === word && tile.cell === cell) ?? -1;
  return turn === -1 ? null : turn;
}

/**
 * Every tile's width: the largest, unless the widest word would overflow the
 * phrase's container, when every tile shrinks until that word fits.
 *
 * @param {Cell[][]} words
 * @returns {string} A CSS length.
 */
function tileWidth(words) {
  const widest = Math.max(
    ...words.map((cells) =>
      cells.reduce(
        (width, cell, index) =>
          width +
          (cell.kind === "tile" ? 1 : MARK_WIDTH) +
          (index > 0 ? GAP_WIDTH : 0),
        0,
      ),
    ),
  );
  // Rounded up, so the tiles never come out a fraction too wide.
  return `min(${LARGEST_TILE}, 100cqi / ${Math.ceil(widest * 100) / 100})`;
}

/**
 * How a screen reader reads a word: each letter, or "blank", and each
 * punctuation mark by name.
 *
 * @param {Cell[]} cells
 * @returns {string}
 */
function readingOf(cells) {
  return cells
    .map((cell) =>
      cell.kind === "tile"
        ? (cell.letter ?? "blank")
        : (MARK_NAMES[cell.mark] ?? cell.mark),
    )
    .join(", ");
}
