import { GHS } from "@/lib/sds";

/** GHS label: the red diamond with its code, and the hazard named underneath. */
export function Pictograms({ codes, withNames = false }: { codes: string[]; withNames?: boolean }) {
  if (codes.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {codes.map((code) => (
        <div key={code} title={GHS[code] ?? code} className="flex flex-col items-center gap-1.5">
          <span className="w-9 h-9 grid place-items-center">
            <span className="w-[26px] h-[26px] rotate-45 border-2 border-bad-solid rounded-[3px] grid place-items-center bg-card">
              <span className="-rotate-45 text-caption font-bold text-fg">{code.slice(3)}</span>
            </span>
          </span>
          {withNames && <span className="text-caption text-fg-muted text-center max-w-[72px] leading-tight">{GHS[code] ?? code}</span>}
        </div>
      ))}
    </div>
  );
}

export function SignalWord({ word }: { word: string | null }) {
  if (!word) return <span className="text-caption font-semibold px-2.5 py-1 rounded-full bg-sunken text-fg-muted whitespace-nowrap">No signal word</span>;
  const danger = word === "Danger";
  return (
    <span className={`text-caption font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${danger ? "bg-bad-bg text-bad-fg" : "bg-warn-bg text-warn-fg"}`}>
      {word}
    </span>
  );
}
