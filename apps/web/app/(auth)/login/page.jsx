import { LoginForm } from "@/features/auth/components/login-form";
import { requireUnauth } from "@workspace/auth/auth-utils";

const LoginPage = async () => {
  await requireUnauth();

  return <LoginForm />;
};

export default LoginPage;
