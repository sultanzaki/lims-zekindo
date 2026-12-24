import Image from "next/image";
import Link from "next/link";

export default function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-page px-6 py-10 flex items-center justify-center">
      <div className="w-full max-w-sm flex flex-col gap-5">
        <Image src="/zekindo-logo.png" alt="Zekindo Chemicals" width={120} height={40} className="h-auto w-[120px] self-center" />
        <div className="bg-card border border-line rounded-card shadow-raise p-6 flex flex-col gap-4">
          <div>
            <h1 className="text-title font-bold text-fg tracking-tight">{title}</h1>
            <p className="text-body text-fg-muted mt-1">{subtitle}</p>
          </div>
          {children}
        </div>
        <Link href="/login" className="text-center text-label font-semibold text-link">Back to sign in</Link>
      </div>
    </main>
  );
}
