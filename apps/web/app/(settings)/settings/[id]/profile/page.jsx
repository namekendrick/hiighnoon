import { requireAuth } from "@workspace/auth/auth-utils";

import { ProfileAvatar } from "@/features/auth/components/profile-avatar";
import { ProfileSettings } from "@/features/auth/components/profile-settings";

export default async function ProfileSettingsPage() {
  const session = await requireAuth();

  return (
    <div className="flex flex-col gap-8">
      <ProfileAvatar user={session.user} />
      <ProfileSettings user={session.user} />
    </div>
  );
}
