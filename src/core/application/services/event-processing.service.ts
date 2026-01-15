import { IEventRepository } from "../../domain/repositories/event.repository.interface";
import { Event, EventStatus } from "../../domain/entities/event.entity";

export interface EventValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface OddsUpdate {
  eventId: string;
  homeOdds: number;
  drawOdds: number;
  awayOdds: number;
}

export class EventProcessingService {
  private static readonly MIN_ODDS = 1.01;
  private static readonly MAX_ODDS = 100;

  constructor(private readonly eventRepository: IEventRepository) {}

  validateEventData(event: Partial<Event>): EventValidationResult {
    const errors: string[] = [];

    if (!event.homeTeam || event.homeTeam.trim().length === 0) {
      errors.push("Home team is required");
    }

    if (!event.awayTeam || event.awayTeam.trim().length === 0) {
      errors.push("Away team is required");
    }

    if (event.homeTeam && event.awayTeam && event.homeTeam === event.awayTeam) {
      errors.push("Home team and away team cannot be the same");
    }

    if (!event.league || event.league.trim().length === 0) {
      errors.push("League is required");
    }

    if (!event.startTime) {
      errors.push("Start time is required");
    } else if (
      !(event.startTime instanceof Date) ||
      isNaN(event.startTime.getTime())
    ) {
      errors.push("Start time must be a valid date");
    }

    if (!event.status) {
      errors.push("Status is required");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  validateOdds(odds: number, oddsType: string): void {
    if (typeof odds !== "number" || isNaN(odds)) {
      throw new Error(`${oddsType} must be a valid number`);
    }

    if (odds < EventProcessingService.MIN_ODDS) {
      throw new Error(
        `${oddsType} must be at least ${EventProcessingService.MIN_ODDS}`
      );
    }

    if (odds > EventProcessingService.MAX_ODDS) {
      throw new Error(
        `${oddsType} cannot exceed ${EventProcessingService.MAX_ODDS}`
      );
    }

    if (!Number.isFinite(odds)) {
      throw new Error(`${oddsType} must be finite`);
    }
  }

  validateOddsUpdate(update: OddsUpdate): void {
    if (!update.eventId || update.eventId.trim().length === 0) {
      throw new Error("Event ID is required for odds update");
    }

    this.validateOdds(update.homeOdds, "Home odds");
    this.validateOdds(update.drawOdds, "Draw odds");
    this.validateOdds(update.awayOdds, "Away odds");
  }

  async updateEventOdds(update: OddsUpdate): Promise<void> {
    this.validateOddsUpdate(update);

    const event = await this.eventRepository.findById(update.eventId);
    if (!event) {
      throw new Error(`Event ${update.eventId} not found`);
    }

    if (event.status === "finished" || event.status === "cancelled") {
      throw new Error(`Cannot update odds for ${event.status} event`);
    }

    await this.eventRepository.updateOdds(
      update.eventId,
      update.homeOdds,
      update.drawOdds,
      update.awayOdds
    );
  }

  async updateEventStatus(
    eventId: string,
    newStatus: EventStatus
  ): Promise<void> {
    if (!eventId || eventId.trim().length === 0) {
      throw new Error("Event ID is required");
    }

    const validStatuses: EventStatus[] = [
      "upcoming",
      "live",
      "finished",
      "cancelled",
    ];
    if (!validStatuses.includes(newStatus)) {
      throw new Error(
        `Invalid status. Must be one of: ${validStatuses.join(", ")}`
      );
    }

    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new Error(`Event ${eventId} not found`);
    }

    this.validateStatusTransition(event.status, newStatus);

    await this.eventRepository.updateStatus(eventId, newStatus);
  }

  private validateStatusTransition(
    currentStatus: EventStatus,
    newStatus: EventStatus
  ): void {
    const invalidTransitions: Record<EventStatus, EventStatus[]> = {
      finished: ["upcoming", "live"],
      cancelled: ["upcoming", "live", "finished"],
      live: ["upcoming"],
      upcoming: [],
    };

    const forbidden = invalidTransitions[currentStatus] || [];
    if (forbidden.includes(newStatus)) {
      throw new Error(
        `Cannot transition from ${currentStatus} to ${newStatus}`
      );
    }
  }

  async getEventById(eventId: string): Promise<Event> {
    if (!eventId || eventId.trim().length === 0) {
      throw new Error("Event ID is required");
    }

    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new Error(`Event ${eventId} not found`);
    }

    return event;
  }

  async getLiveEvents(): Promise<Event[]> {
    return this.eventRepository.findLiveEvents();
  }

  async getUpcomingEvents(): Promise<Event[]> {
    return this.eventRepository.findUpcomingEvents();
  }
}
