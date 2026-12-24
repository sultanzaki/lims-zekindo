import Badge, { SAMPLE_STATUS_TONE } from "@/components/ds/Badge";

export default function StatusBadge({ status }: { status: string }) {
  return <Badge tone={SAMPLE_STATUS_TONE[status] ?? "neutral"} dot>{status}</Badge>;
}
