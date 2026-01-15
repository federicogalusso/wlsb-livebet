import { EventPayload } from '../../domain/value-objects/event-criterion.types';

export interface CriterionStrategy {
  readonly type: string;
  evaluate(event: EventPayload, config: Record<string, unknown>): boolean;
}
