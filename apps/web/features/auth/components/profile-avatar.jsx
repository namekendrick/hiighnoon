import { FaUser } from "react-icons/fa";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar";

/** @param {{ image: string | null | undefined, displayName: string }} props */
export function ProfileAvatar({ image, displayName }) {
  return (
    <Avatar className="h-20 w-20 border shadow-sm">
      <AvatarImage
        src={image ?? undefined}
        alt={displayName}
        className="h-20 w-20 object-cover"
      />
      <AvatarFallback className="bg-secondary">
        <FaUser className="h-10 w-10" />
      </AvatarFallback>
    </Avatar>
  );
}
