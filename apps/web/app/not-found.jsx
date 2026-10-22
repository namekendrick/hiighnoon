import Link from "next/link";

import { APP_NAME } from "@workspace/config";
import { Wordmark } from "@workspace/ui/components/wordmark";

export const metadata = {
  title: `404 — Page not found · ${APP_NAME}`,
};

export default function NotFound() {
  return (
    <div className="bg-bg flex min-h-svh flex-col items-center justify-center gap-8 p-6">
      <Link href="/">
        <Wordmark className="text-2xl" />
      </Link>

      <div className="flex flex-col items-center gap-3 text-center">
        <p className="text-fg-3 font-mono text-[11px] font-medium tracking-widest uppercase">
          404
        </p>
        <h1 className="font-display text-fg-1 text-2xl font-normal tracking-tight">
          Page not found
        </h1>
        <p className="text-fg-2 max-w-xs text-sm">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
      </div>

      <Link
        href="/"
        className="bg-brand text-on-brand hover:bg-brand-hover rounded-md px-4 py-2 text-sm font-medium transition-colors"
      >
        Go home
      </Link>
    </div>
  );
}
