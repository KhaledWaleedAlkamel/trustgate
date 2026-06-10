// Reports do not own their own database tables. They aggregate over existing
// repositories (reviews, claims, findings, recommendations, citations,
// approvals). This file exists to keep the feature folder shape consistent
// with the architecture rules and to centralize the dependency surface.

export type ReportsRepositoryShape = Record<string, never>;

export const reportsRepository: ReportsRepositoryShape = {};
