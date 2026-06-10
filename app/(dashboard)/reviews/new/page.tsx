import { createReviewRequestAction } from "@/features/reviews/actions";

export const dynamic = "force-dynamic";

const MODES = [
  { value: "AI_OUTPUT_SOURCE_REVIEW", label: "AI Output Source Review" },
  { value: "PUBLIC_CLAIMS_REVIEW", label: "Public Claims Review" },
  { value: "PROPOSAL_CUSTOMER_MESSAGE_REVIEW", label: "Proposal / Customer Message" },
  { value: "LEGAL_PRE_REVIEW", label: "Legal Pre-Review (red flags only)" },
];

export default function NewReviewPage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">New review</h1>
      <p className="mt-2 text-sm text-slate-600">
        The system will flag risks for a human reviewer. It does not publish, send, or
        approve anything.
      </p>

      <form
        action={createReviewRequestAction}
        className="mt-6 grid gap-4 rounded border bg-white p-4"
      >
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Title</span>
          <input
            name="title"
            required
            maxLength={200}
            className="rounded border px-2 py-1.5"
          />
        </label>

        <label className="grid gap-1 text-sm">
          <span className="font-medium">Mode</span>
          <select name="mode" required className="rounded border px-2 py-1.5">
            {MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span className="font-medium">Audience (optional)</span>
            <input
              name="audience"
              maxLength={200}
              className="rounded border px-2 py-1.5"
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-medium">Risk tolerance (optional)</span>
            <input
              name="riskTolerance"
              maxLength={50}
              className="rounded border px-2 py-1.5"
              placeholder="low / medium / high"
            />
          </label>
        </div>

        <label className="grid gap-1 text-sm">
          <span className="font-medium">Content to review</span>
          <textarea
            name="inputText"
            required
            rows={10}
            className="rounded border px-2 py-1.5 font-mono"
          />
        </label>

        <div>
          <button
            type="submit"
            className="rounded bg-slate-900 px-4 py-2 text-sm text-white"
          >
            Submit for review
          </button>
        </div>
      </form>
    </section>
  );
}
