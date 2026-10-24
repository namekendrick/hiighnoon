import { redirect } from "next/navigation";

import { Separator } from "@workspace/ui/components/separator";

import { AddEmail } from "@/features/auth/components/add-email";
import { ProfileAvatar } from "@/features/auth/components/profile-avatar";
import { ProfileEmail } from "@/features/auth/components/profile-email";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { DisplayNameForm } from "@/features/players/components/display-name-form";
import {
  getCurrentPlayer,
  getRegisteredPlayerDetails,
} from "@/features/players/server/current-player";

export default async function ProfileSettingsPage() {
  const player = await getCurrentPlayer();
  if (!player) redirect("/login");

  if (player.isGuest) {
    return (
      <div className="flex flex-col gap-8">
        <DisplayNameForm displayName={player.displayName} />
        <AddEmail />
      </div>
    );
  }

  const { image } = await getRegisteredPlayerDetails();

  return (
    <div className="flex flex-col gap-8">
      <ProfileAvatar image={image} displayName={player.displayName} />
      <DisplayNameForm displayName={player.displayName} />
      <ProfileEmail email={player.email} />
      <Separator />
      <div>
        <SignOutButton />
      </div>
    </div>
  );
}
