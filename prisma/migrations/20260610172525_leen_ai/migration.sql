-- CreateEnum
CREATE TYPE "ReviewMode" AS ENUM ('AI_OUTPUT_SOURCE_REVIEW', 'PUBLIC_CLAIMS_REVIEW', 'PROPOSAL_CUSTOMER_MESSAGE_REVIEW', 'LEGAL_PRE_REVIEW');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('DRAFT', 'ANALYZING', 'READY_FOR_REVIEW', 'DECIDED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "FinalDecision" AS ENUM ('APPROVED_FOR_USE', 'NEEDS_REVISION', 'ESCALATE_TO_LEGAL', 'REJECTED');

-- CreateEnum
CREATE TYPE "RiskSeverity" AS ENUM ('GREEN', 'YELLOW', 'RED', 'BLACK');

-- CreateEnum
CREATE TYPE "RiskCategory" AS ENUM ('LEGAL', 'REGULATORY_COMPLIANCE', 'MISLEADING_CLAIM', 'PRIVACY_CONFIDENTIALITY', 'COMMERCIAL', 'REPUTATION_CULTURAL', 'AI_HALLUCINATION');

-- CreateEnum
CREATE TYPE "SourceApprovalStatus" AS ENUM ('DRAFT', 'APPROVED', 'DEPRECATED', 'DISABLED');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'REVIEWER', 'CONTRIBUTOR', 'VIEWER');

-- CreateTable
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'CONTRIBUTOR',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewRequest" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "mode" "ReviewMode" NOT NULL,
    "audience" TEXT,
    "riskTolerance" TEXT,
    "inputText" TEXT NOT NULL,
    "status" "ReviewStatus" NOT NULL DEFAULT 'DRAFT',
    "finalDecision" "FinalDecision",
    "riskLevel" "RiskSeverity",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReviewRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewDocument" (
    "id" TEXT NOT NULL,
    "reviewRequestId" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "storageKey" TEXT,
    "sizeBytes" INTEGER NOT NULL,
    "extractedText" TEXT,
    "textHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReviewDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Claim" (
    "id" TEXT NOT NULL,
    "reviewRequestId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "claimType" TEXT NOT NULL,
    "sourceStatus" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Claim_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RiskFinding" (
    "id" TEXT NOT NULL,
    "reviewRequestId" TEXT NOT NULL,
    "claimId" TEXT,
    "category" "RiskCategory" NOT NULL,
    "severity" "RiskSeverity" NOT NULL,
    "title" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "evidence" TEXT,
    "escalationRequired" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RiskFinding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Recommendation" (
    "id" TEXT NOT NULL,
    "findingId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "saferWording" TEXT,
    "ownerRole" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Recommendation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApprovalRecord" (
    "id" TEXT NOT NULL,
    "reviewRequestId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "decision" "FinalDecision" NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApprovalRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PolicySource" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "sourceKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "jurisdiction" TEXT,
    "publisher" TEXT,
    "version" TEXT,
    "effectiveDate" TIMESTAMP(3),
    "sourceUrl" TEXT,
    "profile" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PolicySource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SourceUnit" (
    "id" TEXT NOT NULL,
    "policySourceId" TEXT NOT NULL,
    "unitKey" TEXT NOT NULL,
    "unitLabel" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "unitType" TEXT NOT NULL,
    "legalWeight" TEXT NOT NULL,
    "pageStart" INTEGER,
    "pageEnd" INTEGER,
    "topicTags" TEXT[],
    "isGlobalContext" BOOLEAN NOT NULL DEFAULT false,
    "approvalStatus" "SourceApprovalStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SourceUnit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SourceDependency" (
    "id" TEXT NOT NULL,
    "fromUnitId" TEXT NOT NULL,
    "toUnitId" TEXT NOT NULL,
    "relationType" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SourceDependency_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FindingSourceCitation" (
    "id" TEXT NOT NULL,
    "findingId" TEXT NOT NULL,
    "sourceUnitId" TEXT NOT NULL,
    "quote" TEXT,
    "relevanceNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FindingSourceCitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromptRun" (
    "id" TEXT NOT NULL,
    "reviewRequestId" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "inputHash" TEXT NOT NULL,
    "resultHash" TEXT NOT NULL,
    "tokenInput" INTEGER NOT NULL,
    "tokenOutput" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PromptRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditEvent" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Organization_slug_key" ON "Organization"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_organizationId_idx" ON "User"("organizationId");

-- CreateIndex
CREATE INDEX "ReviewRequest_organizationId_idx" ON "ReviewRequest"("organizationId");

-- CreateIndex
CREATE INDEX "ReviewRequest_createdById_idx" ON "ReviewRequest"("createdById");

-- CreateIndex
CREATE INDEX "ReviewRequest_status_idx" ON "ReviewRequest"("status");

-- CreateIndex
CREATE INDEX "ReviewDocument_reviewRequestId_idx" ON "ReviewDocument"("reviewRequestId");

-- CreateIndex
CREATE INDEX "Claim_reviewRequestId_idx" ON "Claim"("reviewRequestId");

-- CreateIndex
CREATE INDEX "RiskFinding_reviewRequestId_idx" ON "RiskFinding"("reviewRequestId");

-- CreateIndex
CREATE INDEX "RiskFinding_claimId_idx" ON "RiskFinding"("claimId");

-- CreateIndex
CREATE INDEX "Recommendation_findingId_idx" ON "Recommendation"("findingId");

-- CreateIndex
CREATE INDEX "ApprovalRecord_reviewRequestId_idx" ON "ApprovalRecord"("reviewRequestId");

-- CreateIndex
CREATE INDEX "ApprovalRecord_reviewerId_idx" ON "ApprovalRecord"("reviewerId");

-- CreateIndex
CREATE INDEX "PolicySource_organizationId_idx" ON "PolicySource"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "PolicySource_organizationId_sourceKey_key" ON "PolicySource"("organizationId", "sourceKey");

-- CreateIndex
CREATE INDEX "SourceUnit_policySourceId_idx" ON "SourceUnit"("policySourceId");

-- CreateIndex
CREATE INDEX "SourceUnit_approvalStatus_idx" ON "SourceUnit"("approvalStatus");

-- CreateIndex
CREATE UNIQUE INDEX "SourceUnit_policySourceId_unitKey_key" ON "SourceUnit"("policySourceId", "unitKey");

-- CreateIndex
CREATE INDEX "SourceDependency_fromUnitId_idx" ON "SourceDependency"("fromUnitId");

-- CreateIndex
CREATE INDEX "SourceDependency_toUnitId_idx" ON "SourceDependency"("toUnitId");

-- CreateIndex
CREATE UNIQUE INDEX "SourceDependency_fromUnitId_toUnitId_relationType_key" ON "SourceDependency"("fromUnitId", "toUnitId", "relationType");

-- CreateIndex
CREATE INDEX "FindingSourceCitation_findingId_idx" ON "FindingSourceCitation"("findingId");

-- CreateIndex
CREATE INDEX "FindingSourceCitation_sourceUnitId_idx" ON "FindingSourceCitation"("sourceUnitId");

-- CreateIndex
CREATE UNIQUE INDEX "FindingSourceCitation_findingId_sourceUnitId_key" ON "FindingSourceCitation"("findingId", "sourceUnitId");

-- CreateIndex
CREATE INDEX "PromptRun_reviewRequestId_idx" ON "PromptRun"("reviewRequestId");

-- CreateIndex
CREATE INDEX "PromptRun_model_idx" ON "PromptRun"("model");

-- CreateIndex
CREATE INDEX "AuditEvent_organizationId_idx" ON "AuditEvent"("organizationId");

-- CreateIndex
CREATE INDEX "AuditEvent_entityType_entityId_idx" ON "AuditEvent"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditEvent_createdAt_idx" ON "AuditEvent"("createdAt");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewRequest" ADD CONSTRAINT "ReviewRequest_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewRequest" ADD CONSTRAINT "ReviewRequest_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewDocument" ADD CONSTRAINT "ReviewDocument_reviewRequestId_fkey" FOREIGN KEY ("reviewRequestId") REFERENCES "ReviewRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Claim" ADD CONSTRAINT "Claim_reviewRequestId_fkey" FOREIGN KEY ("reviewRequestId") REFERENCES "ReviewRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RiskFinding" ADD CONSTRAINT "RiskFinding_reviewRequestId_fkey" FOREIGN KEY ("reviewRequestId") REFERENCES "ReviewRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RiskFinding" ADD CONSTRAINT "RiskFinding_claimId_fkey" FOREIGN KEY ("claimId") REFERENCES "Claim"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recommendation" ADD CONSTRAINT "Recommendation_findingId_fkey" FOREIGN KEY ("findingId") REFERENCES "RiskFinding"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_reviewRequestId_fkey" FOREIGN KEY ("reviewRequestId") REFERENCES "ReviewRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicySource" ADD CONSTRAINT "PolicySource_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SourceUnit" ADD CONSTRAINT "SourceUnit_policySourceId_fkey" FOREIGN KEY ("policySourceId") REFERENCES "PolicySource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SourceDependency" ADD CONSTRAINT "SourceDependency_fromUnitId_fkey" FOREIGN KEY ("fromUnitId") REFERENCES "SourceUnit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SourceDependency" ADD CONSTRAINT "SourceDependency_toUnitId_fkey" FOREIGN KEY ("toUnitId") REFERENCES "SourceUnit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FindingSourceCitation" ADD CONSTRAINT "FindingSourceCitation_findingId_fkey" FOREIGN KEY ("findingId") REFERENCES "RiskFinding"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FindingSourceCitation" ADD CONSTRAINT "FindingSourceCitation_sourceUnitId_fkey" FOREIGN KEY ("sourceUnitId") REFERENCES "SourceUnit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PromptRun" ADD CONSTRAINT "PromptRun_reviewRequestId_fkey" FOREIGN KEY ("reviewRequestId") REFERENCES "ReviewRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
