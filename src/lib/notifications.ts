export function notifAccent(title: string) {
  const t = title.toLowerCase();
  if (t.includes("rejected") || t.includes("overdue") || t.includes("deviation")) {
    return { bg: "var(--color-bad-bg)", color: "var(--color-bad-solid)" };
  }
  if (t.includes("approved") || t.includes("complete")) {
    return { bg: "var(--color-ok-bg)", color: "var(--color-ok-solid)" };
  }
  return { bg: "var(--color-brand-100)", color: "var(--color-brand-500)" };
}
