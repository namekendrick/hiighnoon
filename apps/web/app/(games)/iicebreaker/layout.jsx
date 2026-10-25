import { BlobBackdrop } from "@/features/iicebreaker/components/blob-backdrop";
import { IICEBREAKER } from "@/features/iicebreaker/lib/game";

export default function IicebreakerLayout({ children }) {
  return (
    <BlobBackdrop data-game={IICEBREAKER.slug} className="flex flex-col">
      {children}
    </BlobBackdrop>
  );
}
