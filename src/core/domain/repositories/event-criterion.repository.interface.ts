import { CreateEventCriterionInput, EventCriterion, UpdateEventCriterionInput } from '../value-objects/event-criterion.types';

export interface IEventCriterionRepository {
  findAll(): Promise<EventCriterion[]>;
  findActive(): Promise<EventCriterion[]>;
  findById(id: string): Promise<EventCriterion | null>;
  create(data: CreateEventCriterionInput): Promise<EventCriterion>;
  update(id: string, data: UpdateEventCriterionInput): Promise<EventCriterion | null>;
  delete(id: string): Promise<void>;
}
