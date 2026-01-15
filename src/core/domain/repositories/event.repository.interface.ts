import { Event, EventStatus } from "../entities/event.entity";

export interface IEventRepository {

  create(
    event: Omit<Event, "createdAt" | "updatedAt"> & { id?: string }
  ): Promise<Event>;
  findById(id: string): Promise<Event | null>;
  findByStatus(status: EventStatus): Promise<Event[]>;
  findLiveEvents(): Promise<Event[]>;
  findUpcomingEvents(): Promise<Event[]>;
  updateOdds(
    eventId: string,
    homeOdds: number,
    drawOdds: number,
    awayOdds: number
  ): Promise<void>;
  updateStatus(eventId: string, status: EventStatus): Promise<void>;
  delete(id: string): Promise<void>;

  deleteEventsBefore(cutoff: Date): Promise<string[]>;
  deleteAll(): Promise<void>;
}
