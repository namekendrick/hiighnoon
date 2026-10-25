import { ChevronRight } from "lucide-react";
import Link from "next/link";

/**
 * The player's open rooms, each a link whose text holds all of its lines.
 * Commas only a screen reader hears keep the lines apart, as line breaks and
 * dots do on screen.
 *
 * @param {{ rooms: import("@/features/iicebreaker/lib/your-rooms").ListedRoom[] }} props
 */
export function YourRooms({ rooms }) {
  return (
    <div className="flex w-full flex-col gap-3 text-left">
      <h2 className="text-xl">Your rooms</h2>
      <ul className="flex flex-col gap-2">
        {rooms.map((room) => (
          <li key={room.href}>
            <Link
              href={room.href}
              className="bg-card hover:bg-foreground/6 rounded-field focus-visible:focus-ring flex items-center gap-3 border px-4 py-3 transition-colors"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1 break-words">
                {room.startedBy && (
                  <span className="font-650">
                    {room.startedBy}
                    <span className="sr-only">, </span>
                  </span>
                )}
                <span className="text-muted-foreground text-sm">
                  {room.playersLine}
                  <span aria-hidden="true"> · </span>
                  <span className="sr-only">, </span>
                  {room.answeredLine}
                </span>
                {room.question && (
                  <span className="font-iicebreaker font-semibold text-pretty">
                    <span className="sr-only">, </span>
                    {room.question}
                  </span>
                )}
              </span>
              <ChevronRight
                aria-hidden="true"
                className="text-muted-foreground size-5 shrink-0"
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
