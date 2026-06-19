"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

/**
 * "Run AI review" trigger with a live working indicator.
 *
 * The AI review runs during the navigation to ?review=1 (a few seconds against
 * the provider). useTransition keeps `pending` true for the whole round-trip,
 * so the button shows an animated spinner ("Running AI review…") while the user
 * waits. When the response arrives, the page re-renders with the findings and a
 * green "AI review completed" confirmation (see the page), and this button is
 * replaced — so the animation stops exactly when the work is done.
 */
export function RunAIReviewButton({ href }: { href: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (pending) {
    return (
      <span
        role="status"
        aria-live="polite"
        className="inline-flex cursor-wait items-center gap-2 rounded-md border border-cyan-400/30 bg-cyan-400/10 px-5 py-2.5 text-[13.5px] font-semibold text-cyan-200"
      >
        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" className="opacity-25" />
          <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        Running AI review…
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => startTransition(() => router.push(href))}
      className="tg-btn-primary inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-[13.5px] font-semibold"
    >
      Run AI review
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 10h12M11 5l5 5-5 5" />
      </svg>
    </button>
  );
}
