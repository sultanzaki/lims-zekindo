export const SAMPLE_STATUSES = [
  "Pending Login",
  "In Testing",
  "Awaiting Supervisor Review",
  "Awaiting QA Approval",
  "Complete",
  "Rejected",
] as const;

export type SampleStatus = (typeof SAMPLE_STATUSES)[number];

export const STATUS_STYLES: Record<SampleStatus, { bg: string; color: string }> = {
  "Pending Login": { bg: "var(--color-sunken)", color: "var(--color-fg-secondary)" },
  "In Testing": { bg: "var(--color-brand-100)", color: "var(--color-brand-700)" },
  "Awaiting Supervisor Review": { bg: "var(--color-warn-bg)", color: "var(--color-warn-fg)" },
  "Awaiting QA Approval": { bg: "var(--color-warn-bg)", color: "var(--color-warn-fg)" },
  Complete: { bg: "var(--color-ok-bg)", color: "var(--color-ok-fg)" },
  Rejected: { bg: "var(--color-bad-bg)", color: "var(--color-bad-fg)" },
};

export const CUSTODY_DOT_COLOR: Record<SampleStatus, string> = {
  "Pending Login": "var(--color-ink-400)",
  "In Testing": "var(--color-brand-500)",
  "Awaiting Supervisor Review": "var(--color-warn-accent)",
  "Awaiting QA Approval": "var(--color-warn-accent)",
  Complete: "var(--color-ok-solid)",
  Rejected: "var(--color-bad-solid)",
};

export const SAMPLE_STATUS_SHORT: Record<SampleStatus, string> = {
  "Pending Login": "Pending",
  "In Testing": "Testing",
  "Awaiting Supervisor Review": "Awaiting Supervisor",
  "Awaiting QA Approval": "Awaiting QA",
  Complete: "Complete",
  Rejected: "Rejected",
};

export type TestStatus = "pending" | "awaiting" | "complete";

export const TEST_STATUS_STYLES: Record<
  TestStatus,
  { label: string; bg: string; color: string }
> = {
  pending: { label: "Not Started", bg: "var(--color-sunken)", color: "var(--color-fg-secondary)" },
  awaiting: { label: "Awaiting QA", bg: "var(--color-warn-bg)", color: "var(--color-warn-fg)" },
  complete: { label: "Reviewed", bg: "var(--color-ok-bg)", color: "var(--color-ok-fg)" },
};
