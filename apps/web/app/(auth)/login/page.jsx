import { requireUnauth } from "@workspace/auth/auth-utils";

import { LoginForm } from "@/features/auth/components/login-form";
import { returnPath } from "@/features/auth/lib/return-path";

/**
 * @param {object} props
 * @param {Promise<{ callbackUrl?: string | string[] }>} props.searchParams
 */
const LoginPage = async ({ searchParams }) => {
  await requireUnauth();
  const { callbackUrl } = await searchParams;

  return <LoginForm callbackUrl={returnPath(callbackUrl)} />;
};

export default LoginPage;
