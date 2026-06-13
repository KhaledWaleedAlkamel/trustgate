export interface PromptRunRecord {
  id: string;
  reviewRequestId: string;
  model: string;
  promptVersion: string;
  inputHash: string;
  resultHash: string;
  tokenInput: number;
  tokenOutput: number;
  executiveSummary: string | null;
  boundaryNotice: string | null;
  questionsForReviewer: string[];
  createdAt: Date;
}

export interface CreatePromptRunInput {
  reviewRequestId: string;
  model: string;
  promptVersion: string;
  inputHash: string;
  resultHash: string;
  tokenInput: number;
  tokenOutput: number;
  // Advisory artifacts. Optional at the input boundary so older callers and
  // tests keep working. Persisted only after Zod validation and source-id
  // sanitisation in persistAIRun.
  executiveSummary?: string | null;
  boundaryNotice?: string | null;
  questionsForReviewer?: string[];
}
