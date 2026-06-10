export interface ClaimRecord {
  id: string;
  reviewRequestId: string;
  text: string;
  claimType: string;
  sourceStatus: string;
  confidence: number | null;
  createdAt: Date;
}

export interface CreateClaimInput {
  reviewRequestId: string;
  text: string;
  claimType: string;
  sourceStatus: string;
  confidence?: number | null;
}
