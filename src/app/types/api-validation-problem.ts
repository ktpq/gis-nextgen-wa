export interface ApiValidationProblem {
  detail?: string;
  errors?: Record<string, string[]>;
}
