export default function StatChip({
  label,
  value,
  dotColor,
  tone = "default",
}: {
  label: string;
  value: React.ReactNode;
  dotColor?: string;
  tone?: "default" | "danger";
}) {
  const danger = tone === "danger";
  return (
    // A compact row on phones; a figure card with a colour rule on desktop.
    <div
      className={`relative overflow-hidden flex-1 min-w-0 rounded-[14px] md:rounded-2xl px-4 py-3 md:px-5 md:py-4 flex items-center justify-between gap-2 md:flex-col-reverse md:items-start md:gap-1 border md:shadow-card ${
        danger ? "bg-danger-bg border-[#F6CDD1]" : "bg-white border-border"
      }`}
    >
      <span aria-hidden className="hidden md:block absolute left-0 top-4 bottom-4 w-[3px] rounded-r" style={{ background: danger ? "#D0021B" : (dotColor ?? "#2B8DB8") }} />
      <span className={`flex items-center gap-1.5 text-xs font-semibold truncate max-w-full ${danger ? "text-[#B00016]" : "text-muted"}`}>
        {dotColor && <span className="w-1.5 h-1.5 rounded-full shrink-0 md:hidden" style={{ background: dotColor }} />}
        {label}
      </span>
      <span className={`font-mono-data text-[17px] md:text-[28px] md:leading-9 font-semibold shrink-0 ${danger ? "text-[#B00016]" : "text-text"}`}>{value}</span>
    </div>
  );
}
