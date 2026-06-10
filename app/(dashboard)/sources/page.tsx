import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";

export default function SourcesPage() {
  return (
    <section>
      <PageHeader
        title="Source units"
        subtitle="Document-profile based ingestion. Each unit is approved for retrieval and citation eligibility — not legal approval, not compliance certification."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="No universal chunking"
            subtitle="Every document has a profile before ingestion."
          />
          <p className="text-sm text-slate-700">
            A source unit is the smallest unit that can be cited without misleading the
            reviewer &mdash; an article, section, definitions block, example block, or
            an explicit combined-article group. Dependencies between units are
            recorded explicitly so retrieval can attach required context.
          </p>
        </Card>

        <Card>
          <CardHeader
            title="What appears here later"
            subtitle="Source-unit admin lands after the approval workflow."
          />
          <ul className="space-y-1.5 text-sm text-slate-700">
            <li>Approved source units, grouped by policy source.</li>
            <li>Document profile, citation style, governing-text note.</li>
            <li>Dependency relations (Defines · Depends on · Related to).</li>
            <li>Approval state changes are recorded in the audit log.</li>
          </ul>
        </Card>
      </div>
    </section>
  );
}
