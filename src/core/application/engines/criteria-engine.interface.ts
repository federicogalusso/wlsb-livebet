import { EventPayload } from "../../domain/value-objects/event-criterion.types";

export interface CriterionFilter {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly priority: number;
  readonly isActive: boolean;
  apply(event: EventPayload): FilterResult;
}

export interface FilterResult {
  passed: boolean;
  filterId: string;
  filterName: string;
  message?: string | undefined;
}

export interface PipelineResult {
  accepted: boolean;
  totalFilters: number;
  passedFilters: number;
  failedFilters: number;
  filterResults: FilterResult[];
  rejectedBy?: string;
}

export interface ICriteriaEngine {
  evaluate(event: EventPayload): Promise<PipelineResult>;
  registerFilter(filter: CriterionFilter): void;
  unregisterFilter(filterId: string): void;
  getActiveFilters(): CriterionFilter[];
}
