import { EyeOff } from "lucide-react";

import { Badge } from "@workspace/ui/components/badge";

/**
 * Marks an answer hidden, for the room's creator and the answer's author, the
 * only players told.
 *
 * @param {{ children: import("react").ReactNode, className?: string }} props
 */
export function HiddenMark({ children, className }) {
  return (
    <Badge variant="outline" className={className}>
      <EyeOff aria-hidden="true" />
      {children}
    </Badge>
  );
}
