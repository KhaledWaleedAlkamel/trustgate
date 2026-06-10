export interface RecommendationRecord {
  id: string;
  findingId: string;
  action: string;
  saferWording: string | null;
  ownerRole: string;
  createdAt: Date;
}

export interface CreateRecommendationInput {
  findingId: string;
  action: string;
  saferWording?: string | null;
  ownerRole: string;
}
