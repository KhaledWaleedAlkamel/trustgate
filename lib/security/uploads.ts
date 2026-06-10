// File upload safety. Used by any future upload route — Step 3 only defines the policy.

export const ALLOWED_UPLOAD_MIME_TYPES = [
  "text/plain",
  "text/markdown",
  "application/pdf",
] as const;

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export type AllowedUploadMime = (typeof ALLOWED_UPLOAD_MIME_TYPES)[number];

export function isAllowedMime(mime: string): mime is AllowedUploadMime {
  return (ALLOWED_UPLOAD_MIME_TYPES as readonly string[]).includes(mime);
}

// Strip path separators and control characters; keep extension; cap length.
// Storage key is generated server-side — the sanitized name is metadata only.
export function safeFilename(raw: string): string {
  const base = raw.split(/[\\/]/).pop() ?? "file";
  const cleaned = base.replace(/[^\w.\-]+/g, "_").replace(/_+/g, "_");
  return cleaned.slice(0, 120) || "file";
}
