import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";

export default function AuditPage() {
  return (
    <section>
      <PageHeader
        title="Audit log"
        subtitle="Every review creation, AI run, source unit approval, and human decision is recorded here."
      />
      <Card>
        <CardHeader
          title="What gets logged"
          subtitle="The audit log is the system of record for review actions."
        />
        <ul className="space-y-1.5 text-sm text-slate-700">
          <li>
            <span className="font-medium text-slate-900">Review created</span> &mdash;
            who submitted it and under which review mode.
          </li>
          <li>
            <span className="font-medium text-slate-900">Rule analysis run</span>{" "}
            &mdash; deterministic rule pack, finding count, top risk level.
          </li>
          <li>
            <span className="font-medium text-slate-900">AI review completed</span>{" "}
            &mdash; model, prompt version, input/result hashes, token counts. The AI
            output is structured JSON validated against a schema before it is saved.
          </li>
          <li>
            <span className="font-medium text-slate-900">
              Source unit approval changes
            </span>{" "}
            &mdash; retrieval / citation eligibility only.
          </li>
          <li>
            <span className="font-medium text-slate-900">Human decision recorded</span>{" "}
            &mdash; the only path to a final decision.
          </li>
        </ul>
        <p className="mt-3 text-xs text-slate-500">
          Audit views and filtering land alongside the approval workflow.
        </p>
      </Card>
    </section>
  );
}
