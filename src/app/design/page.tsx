import { ClipboardCheck, Download, FlaskConical, FolderOpen, Plus, TriangleAlert } from "lucide-react";
import { requirePageRole } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import BackHeader from "@/components/BackHeader";
import Button from "@/components/ds/Button";
import Card from "@/components/ds/Card";
import Badge, { SAMPLE_STATUS_TONE } from "@/components/ds/Badge";
import PageHeader from "@/components/ds/PageHeader";
import Tabs from "@/components/ds/Tabs";
import { Field, Input, Select, Textarea } from "@/components/ds/Field";
import { Stat, StatGroup } from "@/components/ds/Stat";
import { Cell, Row, Table } from "@/components/ds/Table";
import { Alert, EmptyState, Progress } from "@/components/ds/Feedback";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Design System" };

const SCALES = {
  Brand: ["bg-brand-50", "bg-brand-100", "bg-brand-200", "bg-brand-300", "bg-brand-400", "bg-brand-500", "bg-brand-600", "bg-brand-700", "bg-brand-800", "bg-brand-900"],
  Neutral: ["bg-ink-50", "bg-ink-100", "bg-ink-200", "bg-ink-300", "bg-ink-400", "bg-ink-500", "bg-ink-600", "bg-ink-700", "bg-ink-900"],
  Meaning: ["bg-ok-bg", "bg-ok-solid", "bg-warn-bg", "bg-warn-solid", "bg-bad-bg", "bg-bad-solid"],
};

const TYPE = [
  ["text-display font-semibold", "Display", "28 px, key figures"],
  ["text-title font-bold", "Title", "20 px, page titles"],
  ["text-heading font-semibold", "Heading", "15 px, card titles"],
  ["text-body", "Body", "13 px, tables and text"],
  ["text-label", "Label", "12 px, form labels"],
  ["text-caption", "Caption", "11 px, metadata"],
];

const SAMPLES = [
  ["LAB-24-0144", "Raw Sugar, batch 2295", "Bioburden", "In Testing", "Due today"],
  ["LAB-24-0141", "Utility Water, loop return", "Coliform / E. coli", "Awaiting QA Approval", "2 days"],
  ["LAB-24-0137", "Water for Injection", "Endotoxin", "Complete", "Done"],
  ["LAB-24-0138", "Wall Surface, point 4", "Environmental Swab", "Rejected", "Needs retest"],
];

export default async function DesignPage() {
  await requirePageRole(isAdmin);

  return (
    <div className="min-h-screen bg-ink-50 md:pl-[var(--sidebar-w)]">
      <BackHeader title="Design System" backHref="/profile" hideDesktop />
      <div className="mx-auto w-full max-w-[1280px] px-5 md:px-9 py-5 md:py-7 pb-28 md:pb-12 flex flex-col gap-8">
        <PageHeader eyebrow="Zekindo LIMS" title="Design System" description="The colours, type and components every screen is built from. Example data only." />

        <section className="flex flex-col gap-3">
          <h2 className="text-heading font-semibold text-ink-900">A page put together</h2>
          <div className="rounded-card border border-dashed border-ink-300 p-4 md:p-6 flex flex-col gap-5">
            <PageHeader
              eyebrow="Laboratory"
              title="Samples"
              description="11 samples, 2 in testing"
              actions={
                <>
                  <Button variant="secondary" icon={<Download size={15} />}>Export</Button>
                  <Button icon={<Plus size={15} />}>New sample</Button>
                </>
              }
            />
            <StatGroup>
              <Stat label="Pending login" value={1} icon={<FlaskConical size={17} />} />
              <Stat label="In testing" value={2} hint="1 due today" icon={<ClipboardCheck size={17} />} />
              <Stat label="Awaiting QA" value={1} icon={<FolderOpen size={17} />} />
              <Stat label="Overdue" value={4} tone="bad" hint="Needs attention" icon={<TriangleAlert size={17} />} />
            </StatGroup>
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px] xl:items-start">
              <Card flush title="All samples" description="Newest first" action={<Button variant="ghost" size="sm">View calendar</Button>}>
                <Table head={["Sample ID", "Name", "Type", "Status", { label: "Due", align: "right" }]}>
                  {SAMPLES.map(([id, name, type, status, due]) => (
                    <Row key={id}>
                      <Cell strong nowrap><span className="font-mono-data text-brand-700">{id}</span></Cell>
                      <Cell strong>{name}</Cell>
                      <Cell muted>{type}</Cell>
                      <Cell><Badge tone={SAMPLE_STATUS_TONE[status]} dot>{status}</Badge></Cell>
                      <Cell align="right" muted>{due}</Cell>
                    </Row>
                  ))}
                </Table>
              </Card>
              <Card title="By sample type">
                <div className="flex flex-col gap-3.5">
                  <Progress label="Total Plate Count" value={5} max={5} />
                  <Progress label="Coliform / E. coli" value={3} max={5} />
                  <Progress label="Bioburden" value={2} max={5} />
                  <Progress label="Water Activity" value={1} max={5} />
                </div>
              </Card>
            </div>
          </div>
        </section>

        <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
          <Card title="Buttons" description="One primary button per view">
            <div className="flex flex-wrap gap-2 mb-3">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="success">Approve</Button>
              <Button variant="danger">Reject</Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm">Small</Button>
              <Button>Medium</Button>
              <Button size="lg">Large</Button>
              <Button busy>Saving</Button>
              <Button disabled>Disabled</Button>
            </div>
          </Card>

          <Card title="Badges and messages">
            <div className="flex flex-wrap gap-2 mb-4">
              {Object.entries(SAMPLE_STATUS_TONE).map(([status, tone]) => (
                <Badge key={status} tone={tone} dot>{status}</Badge>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              <Alert title="Result saved">It is now waiting for review.</Alert>
              <Alert tone="warn" title="Calibration due in 5 days" />
              <Alert tone="bad" title="The password is not correct">The signature was not applied.</Alert>
            </div>
          </Card>

          <Card title="Form fields">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Sample name" htmlFor="d-name" hint="As written on the label">
                <Input id="d-name" placeholder="e.g. Utility water" />
              </Field>
              <Field label="Priority" htmlFor="d-priority">
                <Select id="d-priority" defaultValue="Routine"><option>Routine</option><option>Urgent</option></Select>
              </Field>
              <Field label="Requestor email" htmlFor="d-email" error="Enter a valid email address.">
                <Input id="d-email" defaultValue="rina@" aria-invalid />
              </Field>
              <Field label="Sample ID" htmlFor="d-id">
                <Input id="d-id" defaultValue="LAB-24-0145" disabled />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Notes" htmlFor="d-notes">
                  <Textarea id="d-notes" placeholder="Observations…" />
                </Field>
              </div>
            </div>
          </Card>

          <Card title="Tabs and empty state">
            <Tabs
              tabs={[
                { id: "tests", label: "Tests", count: 3, content: <Progress label="Tests completed" value={2} max={3} /> },
                { id: "custody", label: "Chain of custody", content: <p className="text-body text-ink-600">Collected, received and logged in.</p> },
                { id: "files", label: "Files", count: 0, content: <EmptyState icon={<FolderOpen size={20} />} title="No files yet" action={<Button size="sm" variant="secondary">Upload</Button>}>Reports and photos of this sample appear here.</EmptyState> },
              ]}
            />
          </Card>

          <Card title="Type">
            {TYPE.map(([cls, name, use]) => (
              <div key={name} className="flex items-baseline justify-between gap-4 py-2 border-t border-ink-100 first:border-t-0">
                <span className={`${cls} text-ink-900`}>{name}</span>
                <span className="text-caption text-ink-500">{use}</span>
              </div>
            ))}
          </Card>

          <Card title="Colour">
            <div className="flex flex-col gap-4">
              {Object.entries(SCALES).map(([name, classes]) => (
                <div key={name}>
                  <div className="text-label font-semibold text-ink-700 mb-1.5">{name}</div>
                  <div className="flex rounded-control overflow-hidden border border-ink-200">
                    {classes.map((c) => (
                      <div key={c} title={c.slice(3)} className={`${c} h-10 flex-1`} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
