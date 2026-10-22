import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Returns "#0F1416" (ink) or "#F9FBFB" (cream) depending on which gives
 * better contrast against the given hex background color.
 *
 * Uses WCAG relative luminance so the threshold is perceptually correct.
 *
 * @param {string} hex - e.g. "#7DE19A"
 * @returns {string}
 */
export function contrastColor(hex) {
  const raw = hex.replace("#", "");
  const r = parseInt(raw.slice(0, 2), 16);
  const g = parseInt(raw.slice(2, 4), 16);
  const b = parseInt(raw.slice(4, 6), 16);

  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };

  const L = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

  return L > 0.35 ? "#0F1416" : "#F9FBFB";
}
