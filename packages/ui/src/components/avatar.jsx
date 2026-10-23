"use client";

import * as AvatarPrimitive from "@radix-ui/react-avatar";

import { cn } from "@workspace/ui/lib/utils";

function Avatar({ className, ...props }) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      className={cn(
        "relative flex size-8 shrink-0 overflow-hidden rounded-full",
        className,
      )}
      {...props}
    />
  );
}

function AvatarImage({ className, ...props }) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn("aspect-square size-full", className)}
      {...props}
    />
  );
}

function AvatarFallback({ className, ...props }) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn(
        "bg-muted flex size-full items-center justify-center rounded-full",
        className,
      )}
      {...props}
    />
  );
}

/**
 * AvatarStack — overlapping avatars with an optional "+N" overflow chip.
 *
 * @param {object} props
 * @param {Array<{id: string, initials: string, color?: string, image?: string, name?: string}>} props.users
 * @param {number} [props.max=3]
 * @param {number} [props.size=22]
 * @param {string} [props.className]
 */
function AvatarStack({ users, max = 3, size = 22, className }) {
  const shown = users.slice(0, max);
  const extra = users.length - shown.length;

  const ringStyle = "ring-2 ring-card";
  const overlapStyle = { marginLeft: -6 };
  const fontSize = Math.max(9, Math.round(size * 0.36));

  return (
    <div className={cn("inline-flex items-center", className)}>
      {shown.map((user, i) => (
        <Avatar
          key={user.id}
          className={cn(ringStyle, "shrink-0")}
          style={{
            width: size,
            height: size,
            ...(i === 0 ? null : overlapStyle),
          }}
        >
          {user.image && (
            <AvatarImage src={user.image} alt={user.name ?? user.initials} />
          )}
          <AvatarFallback
            className="rounded-full font-semibold"
            style={{
              backgroundColor: user.color ?? "var(--secondary)",
              color: "var(--secondary-foreground)",
              fontSize,
            }}
          >
            {user.initials}
          </AvatarFallback>
        </Avatar>
      ))}
      {extra > 0 && (
        <span
          className={cn(
            "bg-muted text-fg-2 inline-flex shrink-0 items-center justify-center rounded-full",
            ringStyle,
          )}
          style={{
            width: size,
            height: size,
            fontSize: Math.max(9, Math.round(size * 0.4)),
            ...overlapStyle,
          }}
        >
          +{extra}
        </span>
      )}
    </div>
  );
}

export { Avatar, AvatarImage, AvatarFallback, AvatarStack };
