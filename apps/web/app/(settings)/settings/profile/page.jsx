import { requireAuth } from "@workspace/auth/auth-utils";
import { Separator } from "@workspace/ui/components/separator";

import { ProfileAvatar } from "@/features/auth/components/profile-avatar";
import { ProfileSettings } from "@/features/auth/components/profile-settings";
import { SignOutButton } from "@/features/auth/components/sign-out-button";

export default async function ProfileSettingsPage() {
  const session = await requireAuth();

  return (
    <div className="flex flex-col gap-8">
      <ProfileAvatar user={session.user} />
      <ProfileSettings user={session.user} />
      <Separator />
      <div>
        <SignOutButton />
      </div>
    </div>
  );
}
