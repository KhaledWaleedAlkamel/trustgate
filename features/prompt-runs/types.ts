export interface PromptRunRecord {
  id: string;
  reviewRequestId: string;
  model: string;
  promptVersion: string;
  inputHash: string;
  resultHash: string;
  tokenInput: number;
  tokenOutput: number;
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
}
