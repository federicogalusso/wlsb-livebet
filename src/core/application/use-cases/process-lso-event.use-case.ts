import { CriteriaService } from "../../application/services/criteria.service";
import { IEventRepository } from "../../domain/repositories/event.repository.interface";
import { EventPayload } from "../../domain/value-objects/event-criterion.types";
import { EventCacheService } from "../../infrastructure/cache/event-cache.service";

export interface LSOEvent extends EventPayload {
  eventId: string;
  homeTeam?: string;
  awayTeam?: string;
  league?: string;
  startTime?: string;
  homeOdds?: number;
  drawOdds?: number;
  awayOdds?: number;
  status?: string;
  [key: string]: unknown;
}

export interface ProcessingResult {
  eventId: string;
  accepted: boolean;
  failedCriteria?: string[];
  stored: boolean;
  cached?: boolean;
  error?: string;
}

export class ProcessLSOEventUseCase {
  constructor(
    private readonly criteriaService: CriteriaService,
    private readonly eventRepository: IEventRepository,
    private readonly cacheService?: EventCacheService
  ) {}

  async execute(event: LSOEvent): Promise<ProcessingResult> {
    const { eventId } = event;

    try {
      if (!eventId || !event.homeTeam || !event.awayTeam || !event.league) {
        return {
          eventId: eventId || "unknown",
          accepted: false,
          stored: false,
          error:
            "Event missing required fields: eventId, homeTeam, awayTeam, league",
        };
      }

      const evaluation = await this.criteriaService.evaluate(event);

      if (!evaluation.isValid) {
        const failedCriteria = evaluation.results
          .filter((r) => !r.passed)
          .map((r) => r.criterionName);

        console.warn(
          `⚠️ Event ${eventId} rejected. Failed criteria:`,
          failedCriteria
        );

        return {
          eventId,
          accepted: false,
          failedCriteria,
          stored: false,
        };
      }

      const storedEvent = await this.eventRepository.create({
        id: event.eventId,
        homeTeam: event.homeTeam,
        awayTeam: event.awayTeam,
        league: event.league,
        status: (event.status as any) || "upcoming",
        startTime: event.startTime ? new Date(event.startTime) : new Date(),
        homeOdds: event.homeOdds ?? 0,
        drawOdds: event.drawOdds ?? 0,
        awayOdds: event.awayOdds ?? 0,
      });

      console.log(
        `✅ Event ${eventId} approved and stored in database with ID: ${storedEvent.id}`
      );

      let cached = false;
      if (this.cacheService) {
        try {
          await this.cacheService.cacheEvent(storedEvent.id, {
            eventId: eventId,
            homeTeam: event.homeTeam,
            awayTeam: event.awayTeam,
            league: event.league,
            status: storedEvent.status,
            startTime: storedEvent.startTime.toISOString(),
            homeOdds: storedEvent.homeOdds,
            drawOdds: storedEvent.drawOdds,
            awayOdds: storedEvent.awayOdds,
            lastOddsUpdate: new Date().toISOString(),
          });

          await this.cacheService.invalidateEnabledEventsList();
          cached = true;
        } catch (cacheError) {
          console.warn(
            `⚠️ Failed to cache event ${storedEvent.id}:`,
            cacheError
          );
        }
      }

      return {
        eventId: storedEvent.id,
        accepted: true,
        stored: true,
        cached,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.error(`❌ Error processing event ${eventId}:`, errorMessage);

      return {
        eventId,
        accepted: true,
        stored: false,
        error: errorMessage,
      };
    }
  }
}
