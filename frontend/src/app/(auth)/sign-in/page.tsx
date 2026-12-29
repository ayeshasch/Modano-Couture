import SignInForm from "@/components/authComponents/SignInForm";
import Landing from "@/components/landing/Landing";

export default function SignInPage() {
  return <Landing form={<SignInForm />} />;
}
