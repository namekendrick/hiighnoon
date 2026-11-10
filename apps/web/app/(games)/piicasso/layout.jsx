import { PaintBackdrop } from "@/features/piicasso/components/paint-backdrop";
import { PIICASSO } from "@/features/piicasso/lib/game";

export default function PiicassoLayout({ children }) {
  return (
    <PaintBackdrop data-game={PIICASSO.slug} className="flex flex-col">
      {children}
    </PaintBackdrop>
  );
}
