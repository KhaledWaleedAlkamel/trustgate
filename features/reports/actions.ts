"use server";

// Reports are read-only. The HTML report page renders straight from the
// service; no server action mutates anything on its behalf. This file exists
// to keep the feature folder shape consistent with the architecture rules.
//
// If a future step adds a "record report export" audit event or a download
// route, it lands here behind explicit tests and behind the same role + org
// gates as the rest of the system.

export {};
