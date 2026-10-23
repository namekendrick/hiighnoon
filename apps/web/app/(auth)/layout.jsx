import { SkyBackdrop } from "@workspace/ui/components/sky-backdrop";

import { WordmarkPill } from "@/app/_components/wordmark-pill";

const AuthLayout = async ({ children }) => {
  return (
    <SkyBackdrop className="flex flex-col items-center justify-center gap-6 p-6 md:p-10">
      <main className="flex w-full max-w-sm flex-col gap-6">
        <WordmarkPill className="self-center" />
        {children}
      </main>
    </SkyBackdrop>
  );
};

export default AuthLayout;
