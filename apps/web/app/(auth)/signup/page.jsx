import { RegisterForm } from "@/features/auth/components/register-form";
import { requireUnauth } from "@workspace/auth/auth-utils";

const SignupPage = async () => {
  await requireUnauth();

  return <RegisterForm />;
};

export default SignupPage;
