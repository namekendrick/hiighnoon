import { clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teaches tailwind-merge the hub's non-colour tokens from globals.css, which
// it would otherwise misread (`font-650` as a font family, `text-control` as a
// colour, `shadow-panel` as a shadow colour) or not dedupe (`rounded-pill`).
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      "font-weight": ["550", "650", "750"],
      tracking: ["display", "wordmark"],
      text: ["control"],
      radius: ["game", "game-sm", "field", "pill", "panel", "menu"],
      shadow: [
        "chip",
        "glass",
        "button",
        "panel",
        "game",
        "game-hover",
        "toy",
        "sun",
        "moon",
        "canvas",
        "phrase-tile",
        "mascot",
        "bubble",
      ],
      "text-shadow": ["iicebreaker", "greeting"],
      blur: ["glass"],
      ease: ["spring", "spring-gentle", "soft"],
      animate: [
        "hop",
        "hop-delayed",
        "drift",
        "bob",
        "wiggle",
        "turn",
        "canvas-bounce",
        "canvas-bounce-once",
        "letter-flip",
        "letter-show",
        "letter-flip-once",
        "letter-show-once",
        "mascot-bob",
        "squish",
        "blink",
        "pop-up",
        "reveal",
        "float",
      ],
    },
    classGroups: {
      duration: [
        {
          duration: [
            "hop",
            "grow",
            "game",
            "chip",
            "play",
            "tilt",
            "settle",
            "sky",
          ],
        },
      ],
      delay: [{ delay: ["hop"] }],
      "bg-image": [{ bg: ["game", "piicasso-swirl"] }],
      "focus-ring": ["focus-ring"],
    },
    conflictingClassGroups: {
      "focus-ring": [
        "outline-style",
        "outline-w",
        "outline-color",
        "outline-offset",
      ],
      "outline-style": ["focus-ring"],
    },
  },
});

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
