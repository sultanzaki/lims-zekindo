import { cx } from "./cx";

const TONES = {
  neutral: "bg-ink-100 text-ink-600",
  brand: "bg-brand-100 text-brand-700",
  ok: "bg-ok-bg text-ok-fg",
  warn: "bg-warn-bg text-warn-fg",
  bad: "bg-bad-bg text-bad-fg",
};

export type Tone = keyof typeof TONES;

export default function Badge({ tone = "neutral", dot = false, children }: { tone?: Tone; dot?: boolean; children: React.ReactNode }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-caption font-semibold whitespace-nowrap", TONES[tone])}>
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

/** One place that decides what colour each sample status is. */
export const SAMPLE_STATUS_TONE: Record<string, Tone> = {
  "Pending Login": "neutral",
  "In Testing": "brand",
  "Awaiting Supervisor Review": "warn",
  "Awaiting QA Approval": "warn",
  Complete: "ok",
  Rejected: "bad",
};
