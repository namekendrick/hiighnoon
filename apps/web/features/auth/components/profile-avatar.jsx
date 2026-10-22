import { FaUser } from "react-icons/fa";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar";

/** The operator's profile photo when their user record carries one. */
export function ProfileAvatar({ user }) {
  return (
    <Avatar className="h-20 w-20 border shadow-sm">
      <AvatarImage
        src={user.image ?? undefined}
        alt={user.name}
        className="h-20 w-20 object-cover"
      />
      <AvatarFallback className="bg-secondary">
        <FaUser className="h-10 w-10" />
      </AvatarFallback>
    </Avatar>
  );
}
