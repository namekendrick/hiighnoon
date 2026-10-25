import { Check } from "lucide-react";
import { useId } from "react";

import { StatusChip } from "@workspace/ui/components/status-chip";

/**
 * @typedef {import("@/features/games/lib/status").Chip} Chip
 * @typedef {Chip & { id: string }} CardChip
 */

const CHIP_ICONS = { check: Check };

/**
 * The ids a game card's link is described by, in the order they're read: its
 * kind, its tagline and each of its status chips.
 *
 * @param {Chip[]} status
 * @returns {{
 *   describedBy: string,
 *   kindId: string,
 *   taglineId: string,
 *   chips: CardChip[],
 * }}
 */
export function useCardDescription(status) {
  const id = useId();
  const kindId = `${id}-kind`;
  const taglineId = `${id}-tagline`;
  const chips = status.map((chip, index) => ({
    ...chip,
    id: `${id}-status-${index}`,
  }));

  return {
    describedBy: [kindId, taglineId, ...chips.map((chip) => chip.id)].join(" "),
    kindId,
    taglineId,
    chips,
  };
}

/**
 * @param {{
 *   chips: CardChip[],
 *   chipClassName: (index: number) => string,
 * }} props
 */
export function StatusChips({ chips, chipClassName }) {
  return chips.map((chip, index) => {
    const Icon = CHIP_ICONS[chip.icon];
    return (
      <StatusChip
        key={chip.label}
        id={chip.id}
        variant={chip.variant}
        className={chipClassName(index)}
      >
        {Icon && <Icon aria-hidden="true" />}
        {chip.label}
      </StatusChip>
    );
  });
}
