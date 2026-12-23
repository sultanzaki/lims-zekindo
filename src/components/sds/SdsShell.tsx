import Page from "@/components/ui/Page";

export default function SdsShell({ title, backHref, children }: { title: string; backHref: string; children: React.ReactNode }) {
  return (
    <Page title={title} backHref={backHref}>
      {children}
    </Page>
  );
}
