import { IEventRepository } from "../../domain/repositories/event.repository.interface";
import { EventStatus } from "../../domain/entities/event.entity";
import { EventCacheService } from "../../infrastructure/cache/event-cache.service";

export interface UpdateEventOddsInput {
  eventId: string;
  homeOdds: number;
  drawOdds: number;
  awayOdds: number;
  status?: EventStatus;
}

export interface UpdateEventOddsOutput {
  success: boolean;
  eventId: string;
  cacheUpdated?: boolean;
  error?: string;
}


export class UpdateEventOddsUseCase {
  constructor(
    private eventRepository: IEventRepository,
    private cacheService?: EventCacheService
  ) {}

  async execute(input: UpdateEventOddsInput): Promise<UpdateEventOddsOutput> {
    try {
      if (input.homeOdds <= 0 || input.drawOdds <= 0 || input.awayOdds <= 0) {
        return {
          success: false,
          eventId: input.eventId,
          error: "Invalid odds: all odds must be positive numbers",
        };
      }

      const event = await this.eventRepository.findById(input.eventId);

      if (!event) {
        return {
          success: false,
          eventId: input.eventId,
          error: "Event not found",
        };
      }

      if (event.status === "finished" || event.status === "cancelled") {
        return {
          success: false,
          eventId: input.eventId,
          error: `Cannot update odds for ${event.status} event`,
        };
      }

      await this.eventRepository.updateOdds(
        input.eventId,
        input.homeOdds,
        input.drawOdds,
        input.awayOdds
      );

      if (input.status && input.status !== event.status) {
        try {
          await this.eventRepository.updateStatus(input.eventId, input.status);
        } catch (statusError) {
          console.warn(
            `⚠️ Failed to update status for event ${input.eventId}:`,
            statusError
          );
        }
      }

      let cacheUpdated = false;
      if (this.cacheService) {
        try {
          await this.cacheService.updateEventOdds(input.eventId, {
            homeOdds: input.homeOdds,
            drawOdds: input.drawOdds,
            awayOdds: input.awayOdds,
          });
          cacheUpdated = true;

          await this.cacheService.invalidateLiveEventsList();
        } catch (cacheError) {
          console.warn(
            `⚠️ Failed to update cache for event ${input.eventId}:`,
            cacheError
          );
        }
      }

      return {
        success: true,
        eventId: input.eventId,
        cacheUpdated,
      };
    } catch (error) {
      console.error(`Error updating odds for event ${input.eventId}:`, error);
      return {
        success: false,
        eventId: input.eventId,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }
}
