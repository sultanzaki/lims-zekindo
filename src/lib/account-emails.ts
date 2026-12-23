import { appUrl, sendMails } from "@/lib/mailer";
import { renderEmail } from "@/lib/email-template";
import { later } from "@/lib/email-notifications";
import type { TokenPurpose } from "@/lib/auth-tokens";

// Security mail: sent regardless of the user's notification setting.
export function emailAuthLink(to: string, name: string, token: string, purpose: TokenPurpose) {
  const copy =
    purpose === "invite"
      ? {
          subject: "Undangan Akun Zekindo LIMS",
          eyebrow: "Account Invitation",
          title: "You Have Been Invited",
          body: `Dengan hormat ${name}, akun Zekindo LIMS telah dibuat untuk Anda. Silakan membuat kata sandi melalui tautan di bawah ini. Tautan berlaku selama 3 hari.`,
          cta: "Buat Kata Sandi",
        }
      : {
          subject: "Atur Ulang Kata Sandi Zekindo LIMS",
          eyebrow: "Password Reset",
          title: "Reset Your Password",
          body: `Dengan hormat ${name}, kami menerima permintaan untuk mengatur ulang kata sandi akun Anda. Tautan di bawah ini berlaku selama 30 menit dan hanya dapat digunakan satu kali.`,
          cta: "Atur Ulang Kata Sandi",
        };

  later(async () => {
    await sendMails([
      {
        to,
        subject: copy.subject,
        html: renderEmail({
          eyebrow: copy.eyebrow,
          tone: "info",
          title: copy.title,
          body: copy.body,
          cta: { label: copy.cta, url: `${appUrl()}/reset-password/${token}` },
          footer: ["Apabila Anda tidak merasa memerlukan email ini, mohon abaikan. Kata sandi Anda tidak akan berubah."],
        }),
      },
    ]);
  });
}
