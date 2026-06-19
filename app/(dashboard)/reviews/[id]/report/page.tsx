import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { reportsService } from "@/features/reports/service";
import { ReviewReport } from "@/components/ui/ReviewReport";

export const dynamic = "force-dynamic";

// Server-rendered HTML report. Print/PDF is delegated to the browser's native
// Print menu (Cmd-P / Ctrl-P) — no JS, no external action route, no upload.
// The @media print stylesheet hides chrome and lets the page paginate cleanly.

export default async function ReviewReportPage({
  params,
}: {
  params: { id: string };
}) {
  const user = await requireUser();
  const report = await reportsService.getReportForUser(user, params.id);
  if (!report) notFound();

  return (
    <section className="review-report-page">
      <div className="mb-4 flex items-center justify-between gap-3 print-hide">
        <Link
          href={`/reviews/${report.review.id}`}
          className="text-xs text-slate-300 hover:underline"
        >
          ← Back to review
        </Link>
        <span className="text-[11px] text-slate-400">
          To export, use your browser&rsquo;s Print menu (Cmd-P / Ctrl-P) and
          choose &ldquo;Save as PDF&rdquo;.
        </span>
      </div>
      <ReviewReport report={report} />
      <style>{`
        @media print {
          .print-hide { display: none !important; }
          aside, header.app-header { display: none !important; }
          body { background: white; }
        }
      `}</style>
    </section>
  );
}
