import BackHeader from "@/components/BackHeader";

export default function SdsShell({
  title,
  backHref,
  children,
}: {
  title: string;
  backHref: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-page-bg md:pl-[var(--sidebar-w)] transition-[padding-left] duration-200">
      <BackHeader title={title} backHref={backHref} />
      <div className="px-5 md:px-8 py-4 pb-28 md:pb-10 flex flex-col gap-3 md:max-w-[880px] md:w-full">{children}</div>
    </div>
  );
}
