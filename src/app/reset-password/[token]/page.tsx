import Link from "next/link";
import AuthCard from "@/components/AuthCard";
import { SetPasswordForm } from "@/components/PasswordResetForms";
import { findUsableToken } from "@/lib/auth-tokens";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Set Password", referrer: "no-referrer" };

export default async function ResetPasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const found = await findUsableToken(token);

  return (
    <AuthCard
      title={found?.purpose === "invite" ? "Welcome" : "Set a new password"}
      subtitle={found ? found.user.email : "This link is no longer valid."}
    >
      {found ? (
        <SetPasswordForm token={token} />
      ) : (
        <Link href="/forgot-password" className="text-sm font-semibold text-primary">Request a new link</Link>
      )}
    </AuthCard>
  );
}
