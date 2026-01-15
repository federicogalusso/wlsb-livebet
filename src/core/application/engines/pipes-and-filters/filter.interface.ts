import { EventPayload } from "../../../domain/value-objects/event-criterion.types";


export interface FilterResult {
  passed: boolean;
  filterId: string;
  filterName: string;
  reason?: string;
}

export interface IFilter {
  
  readonly id: string;

  
  readonly name: string;

  
  process(event: EventPayload): Promise<FilterResult>;
}
