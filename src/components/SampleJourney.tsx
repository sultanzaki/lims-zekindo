// Illustration on the sign-in page: the four stages light up in turn. Pure CSS,
// and deliberately free of sample numbers so it can't be mistaken for live data.
const STAGES = ["Received", "Testing", "Review", "Certificate"];

export default function SampleJourney({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`journey rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md p-5 shadow-[0_24px_60px_rgba(3,25,38,0.35)] ${className}`}>
      <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">
        <span className="journey-pulse w-1.5 h-1.5 rounded-full bg-[#7ef0b8]" />
        Sample journey
      </div>
      <div className="relative mt-4">
        <div className="absolute left-[12.5%] right-[12.5%] top-[11px] h-0.5 bg-white/15">
          <div className="journey-line h-full bg-[#7ef0b8] origin-left" />
        </div>
        <ol className="relative grid grid-cols-4">
          {STAGES.map((stage, i) => (
            <li key={stage} className="flex flex-col items-center gap-2">
              <span className="relative w-6 h-6 rounded-full border-2 border-white/25 bg-[#17536c] grid place-items-center">
                <span className="journey-dot absolute -inset-0.5 rounded-full bg-[#7ef0b8] grid place-items-center text-[#0d3446]" style={{ animationDelay: `${i * 1.6}s` }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                </span>
              </span>
              <span className="text-[11px] text-white/80">{stage}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
