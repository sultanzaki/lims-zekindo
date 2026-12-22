import AuthCard from "@/components/AuthCard";
import { ForgotPasswordForm } from "@/components/PasswordResetForms";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Forgot Password" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="Forgot password" subtitle="Enter your account email and we will send you a link.">
      <ForgotPasswordForm />
    </AuthCard>
  );
}
