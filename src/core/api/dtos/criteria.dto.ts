import {
  EventPayload,
  CriterionConfig,
} from "../../domain/value-objects/event-criterion.types";

export interface CreateCriterionRequestDTO {
  name: string;
  type: string;
  config: CriterionConfig;
  enabled?: boolean;
}

export interface UpdateCriterionRequestDTO {
  name?: string;
  type?: string;
  config?: CriterionConfig;
  enabled?: boolean;
}

export interface EvaluateCriteriaRequestDTO {
  event: EventPayload;
}

export interface CriterionResponseDTO {
  id: string;
  name: string;
  type: string;
  field: string;
  value: any;
  enabled: boolean;
  priority: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface EvaluationResultResponseDTO {
  eventAccepted: boolean;
  eventRejected: boolean;
  matchedCriteria: string[];
  rejectedBy?: string | undefined;
}

export interface SuccessResponseDTO<T> {
  success: true;
  data: T;
}

export interface ErrorResponseDTO {
  success: false;
  message: string;
}
