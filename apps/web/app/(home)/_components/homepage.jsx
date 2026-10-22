import Link from "next/link";

import { Button } from "@workspace/ui/components/button";
import { Wordmark } from "@workspace/ui/components/wordmark";

import { ACCOUNT_ENTRY } from "@/constants/routes";

export const Homepage = () => {
  return (
    <main className="bg-background flex min-h-svh flex-col items-center justify-center gap-8 p-6">
      <Wordmark className="text-4xl" />
      <Button asChild>
        <Link href={ACCOUNT_ENTRY}>Continue</Link>
      </Button>
    </main>
  );
};
