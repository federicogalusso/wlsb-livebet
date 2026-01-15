import { EventResult } from '../entities/event-result.entity';

export interface IEventResultRepository {
  create(result: EventResult): Promise<EventResult>;
  findByEventId(eventId: string): Promise<EventResult | null>;
  eventHasResult(eventId: string): Promise<boolean>;
  countByDateRange(startDate: Date, endDate: Date): Promise<number>;
  countFinishedByDateRange(startDate: Date, endDate: Date): Promise<number>;
}
