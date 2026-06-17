// Ingestion persistence + approval.
//
// Turns a verified IngestionDocumentDraft into persisted source material, then
// gates retrieval-eligibility behind an explicit human approval. Deterministic,
// org-scoped, role-gated, audited. No AI, no network.
//
// Boundaries enforced here:
//   - persistDraft writes everything as DRAFT. Nothing is retrievable until a
//     reviewer approves it (the Step 3 approval gate).
//   - persistDraft requires CONTRIBUTOR or above; approveUnits requires
//     REVIEWER or ADMIN.
//   - All reads/writes are scoped to the actor's organization.
//   - Re-ingesting an already-present sourceKey is a no-op (idempotent).
//   - Ingestion and every approval emit an AuditEvent.
//
// This module depends only on the IngestionRepository interface; the Prisma
// implementation + migration are wired separately (Step 3b, behind the DB gate).

import type { SessionUser } from "@/lib/auth/session";
import { assertRole, hasAtLeastRole } from "@/lib/security/roles";
import type { AuditLogger } from "@/lib/audit/log";
import {
  validateIngestionDraft,
  type IngestionDocumentDraft,
} from "./contract";

export interface PersistedUnit {
  id: string;
  organizationId: string;
  policySourceId: string;
  sourceKey: string;
  unitKey: string;
  approvalStatus: "DRAFT" | "APPROVED" | "DEPRECATED" | "DISABLED";
  lifecycleStatus: "ACTIVE" | "REPEALED" | "SUPERSEDED";
}

export interface CreatePolicySourceArgs {
  organizationId: string;
  sourceKey: string;
  name: string;
  jurisdiction?: string;
  publisher?: string;
  version?: string;
  effectiveDate?: string;
  sourceUrl?: string;
  fileHash: string;
  profile: IngestionDocumentDraft["profile"];
}

export interface CreateUnitArgs {
  organizationId: string;
  policySourceId: string;
  sourceKey: string;
  unitKey: string;
  unitLabel: string;
  title: string;
  text: string;
  unitType: string;
  legalWeight: string;
  topicTags: string[];
  isGlobalContext: boolean;
  lifecycleStatus: "ACTIVE" | "REPEALED" | "SUPERSEDED";
  pageStart?: number;
  pageEnd?: number;
}

export interface CreateDependencyArgs {
  fromUnitId: string;
  toUnitId: string;
  relationType: string;
  origin: string;
  note?: string;
}

export interface IngestionRepository {
  findPolicySourceByKeyInOrg(
    organizationId: string,
    sourceKey: string,
  ): Promise<{ id: string } | null>;
  createPolicySource(args: CreatePolicySourceArgs): Promise<{ id: string }>;
  createUnit(args: CreateUnitArgs): Promise<PersistedUnit>;
  createDependency(args: CreateDependencyArgs): Promise<void>;
  listUnitsBySourceInOrg(
    organizationId: string,
    sourceKey: string,
  ): Promise<PersistedUnit[]>;
  setUnitApproval(
    unitId: string,
    status: PersistedUnit["approvalStatus"],
  ): Promise<void>;
}

export interface IngestionDeps {
  repo: IngestionRepository;
  audit: AuditLogger;
}

export interface PersistResult {
  created: number;
  skipped: boolean;
}

export function makeIngestionService(deps: IngestionDeps) {
  const { repo, audit } = deps;

  return {
    async persistDraft(
      user: SessionUser,
      draft: IngestionDocumentDraft,
    ): Promise<PersistResult> {
      if (!hasAtLeastRole(user, "CONTRIBUTOR")) {
        throw new Error("FORBIDDEN_ROLE");
      }

      const problems = validateIngestionDraft(draft);
      if (problems.length > 0) {
        throw new Error(`INVALID_DRAFT: ${problems.join("; ")}`);
      }

      // Idempotent: a document already ingested in this org is left untouched.
      const existing = await repo.findPolicySourceByKeyInOrg(
        user.organizationId,
        draft.sourceKey,
      );
      if (existing) return { created: 0, skipped: true };

      const policySource = await repo.createPolicySource({
        organizationId: user.organizationId,
        sourceKey: draft.sourceKey,
        name: draft.name,
        jurisdiction: draft.jurisdiction,
        publisher: draft.publisher,
        version: draft.version,
        effectiveDate: draft.effectiveDate,
        sourceUrl: draft.sourceUrl,
        fileHash: draft.fileHash,
        profile: draft.profile,
      });

      // Create units as DRAFT, tracking unitKey -> persisted id for edges.
      const idByKey = new Map<string, string>();
      for (const unit of draft.units) {
        const persisted = await repo.createUnit({
          organizationId: user.organizationId,
          policySourceId: policySource.id,
          sourceKey: draft.sourceKey,
          unitKey: unit.unitKey,
          unitLabel: unit.unitLabel,
          title: unit.title,
          text: unit.text,
          unitType: unit.unitType,
          legalWeight: unit.legalWeight,
          topicTags: unit.topicTags,
          isGlobalContext: unit.isGlobalContext,
          lifecycleStatus: unit.lifecycleStatus,
          pageStart: unit.pageStart,
          pageEnd: unit.pageEnd,
        });
        idByKey.set(unit.unitKey, persisted.id);
      }

      // Create intra-doc dependency edges. Cross-doc edges are resolved
      // elsewhere once the other document is present.
      for (const unit of draft.units) {
        for (const dep of unit.dependencies) {
          if (dep.crossDoc) continue;
          const fromId = idByKey.get(unit.unitKey);
          const toId = idByKey.get(dep.toUnitKey);
          if (!fromId || !toId) continue;
          await repo.createDependency({
            fromUnitId: fromId,
            toUnitId: toId,
            relationType: dep.relation,
            origin: dep.origin,
            note: dep.note,
          });
        }
      }

      await audit.record({
        organizationId: user.organizationId,
        actorId: user.id,
        action: "SOURCE_DOCUMENT_INGESTED",
        entityType: "PolicySource",
        entityId: policySource.id,
        metadata: { sourceKey: draft.sourceKey, units: draft.units.length },
      });

      return { created: draft.units.length, skipped: false };
    },

    async approveUnits(
      user: SessionUser,
      sourceKey: string,
      unitKeys: string[],
    ): Promise<number> {
      assertRole(user, ["ADMIN", "REVIEWER"]);

      const wanted = new Set(unitKeys);
      const units = await repo.listUnitsBySourceInOrg(
        user.organizationId,
        sourceKey,
      );

      let approved = 0;
      for (const unit of units) {
        if (!wanted.has(unit.unitKey)) continue;
        if (unit.approvalStatus === "APPROVED") continue;
        await repo.setUnitApproval(unit.id, "APPROVED");
        await audit.record({
          organizationId: user.organizationId,
          actorId: user.id,
          action: "SOURCE_UNIT_APPROVED",
          entityType: "SourceUnit",
          entityId: unit.id,
          metadata: { sourceKey, unitKey: unit.unitKey },
        });
        approved += 1;
      }
      return approved;
    },
  };
}

export type IngestionService = ReturnType<typeof makeIngestionService>;
