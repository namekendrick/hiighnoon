import Link from "next/link";

import { APP_NAME } from "@workspace/config";
import { buttonVariants } from "@workspace/ui/components/button";
import { Card } from "@workspace/ui/components/card";
import { Eyebrow } from "@workspace/ui/components/eyebrow";
import { SkyBackdrop } from "@workspace/ui/components/sky-backdrop";

import { WordmarkPill } from "@/app/_components/wordmark-pill";

export const metadata = {
  title: `404 — Page not found · ${APP_NAME}`,
};

export default function NotFound() {
  return (
    <SkyBackdrop className="flex flex-col items-center justify-center gap-6 p-6">
      <WordmarkPill />

      <Card className="w-full max-w-sm items-center gap-3 px-8 py-8 text-center">
        <Eyebrow as="p">404</Eyebrow>
        <h1 className="text-4xl">Page not found</h1>
        <p className="text-muted-foreground text-sm">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <Link href="/" className={buttonVariants({ className: "mt-3" })}>
          Go home
        </Link>
      </Card>
    </SkyBackdrop>
  );
}
