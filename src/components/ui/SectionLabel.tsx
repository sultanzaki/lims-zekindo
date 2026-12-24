export default function SectionLabel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`text-caption font-semibold text-fg-muted tracking-wider uppercase ${className}`}>
      {children}
    </div>
  );
}
