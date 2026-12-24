export default function Card({
  className = "",
  children,
  padded = true,
}: {
  className?: string;
  children: React.ReactNode;
  padded?: boolean;
}) {
  return (
    <div className={`bg-card border border-line rounded-card md:rounded-card shadow-raise ${padded ? "p-4 md:p-3.5" : ""} ${className}`}>
      {children}
    </div>
  );
}
