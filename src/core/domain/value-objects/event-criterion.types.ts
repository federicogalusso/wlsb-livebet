export type CriterionConfig = Record<string, unknown>;

export interface EventCriterion {
  id: string;
  name: string;
  type: string;
  config: CriterionConfig;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEventCriterionInput {
  name: string;
  type: string;
  config: CriterionConfig;
  isActive?: boolean;
}

export interface UpdateEventCriterionInput {
  name?: string;
  type?: string;
  config?: CriterionConfig;
  isActive?: boolean;
}

export type EventPayload = Record<string, unknown>;

export interface CriterionValidationError {
  field: string;
  message: string;
}

export interface CriterionDefinition {
  type: string;
  description: string;
  requiredFields: string[];
  exampleConfig: CriterionConfig;
}
