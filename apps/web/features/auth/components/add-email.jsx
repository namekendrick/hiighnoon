import Link from "next/link";

import { Button } from "@workspace/ui/components/button";

import { settingsRoute } from "@/constants/routes";
import { loginRedirect } from "@/lib/route-access";

export const AddEmail = () => {
  return (
    <div className="bg-card rounded-panel shadow-panel flex flex-col gap-4 border p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-0.5">
        <p className="font-650 text-sm leading-none">Email</p>
        <p className="text-muted-foreground text-sm">
          An email lets you sign in on any device and create teams.
        </p>
      </div>
      <Button asChild variant="outline" className="self-start sm:self-auto">
        <Link href={loginRedirect(settingsRoute("profile"))}>
          Add your email
        </Link>
      </Button>
    </div>
  );
};
