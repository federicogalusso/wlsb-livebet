import { RabbitMQClient } from "../infrastructure/messaging/rabbitmq-client";
import {
  FootballEvent,
  EventCatalogMessage,
  EventCreatedMessage,
  DividendUpdateMessage,
  Dividends,
  EventStatus,
} from "../domain/models";

export class EventPublisher {
  private eventCatalog: Map<string, FootballEvent> = new Map();

  constructor(private readonly rabbitmqClient: RabbitMQClient) {}

  private formatUruguayLocal(date: Date): string {
    return date.toLocaleString("en-CA", {
      timeZone: "America/Montevideo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  }

  async publishInitialEvents(events: FootballEvent[]): Promise<void> {
    console.log(
      `[EventPublisher] Publishing ${events.length} initial events to Core...`
    );

    try {
      events.forEach((event) => {
        this.eventCatalog.set(event.eventId, event);
      });

      for (const event of events) {
        const dividends: Dividends = {
          homeOdds: event.homeOdd,
          drawOdds: event.drawOdd,
          awayOdds: event.awayOdd,
        };

        const message: EventCreatedMessage = {
          type: "event.created",
          event: {
            ...event,
            dividends,
          },
          timestamp: new Date().toISOString(),
        };

        await this.rabbitmqClient.publish("event.created", message);

        console.log(
          `[EventPublisher] Published: ${event.homeTeam} vs ${event.awayTeam} ` +
            `(${this.formatUruguayLocal(event.startTime)} America/Montevideo)`
        );
      }

      console.log("[EventPublisher] All initial events published successfully");
    } catch (error) {
      console.error("[EventPublisher] Error publishing initial events:", error);
      throw error;
    }
  }

  async publishUpdatedInitialOdds(
    eventId: string,
    newOdds: { home: number; draw: number; away: number }
  ): Promise<void> {
    const event = this.eventCatalog.get(eventId);

    if (!event) {
      throw new Error(`Event ${eventId} not found`);
    }

    const now = new Date();
    if (event.startTime <= now) {
      throw new Error(
        `Cannot update initial odds for event ${eventId}: ` +
          `Event has already started at ${event.startTime.toISOString()}`
      );
    }

    if (event.status === "live") {
      throw new Error(
        `Cannot update initial odds for event ${eventId}: Event is currently LIVE`
      );
    }

    event.homeOdd = newOdds.home;
    event.drawOdd = newOdds.draw;
    event.awayOdd = newOdds.away;
    event.lastOddsUpdate = now;

    const dividends: Dividends = {
      homeOdds: newOdds.home,
      drawOdds: newOdds.draw,
      awayOdds: newOdds.away,
    };

    const message: EventCreatedMessage = {
      type: "event.created",
      event: {
        ...event,
        dividends,
      },
      timestamp: now.toISOString(),
    };

    await this.rabbitmqClient.publish("event.initial.updated", message);

    console.log(
      `[EventPublisher] Updated initial odds for ${event.homeTeam} vs ${event.awayTeam}: ` +
        `${newOdds.home} / ${newOdds.draw} / ${newOdds.away}`
    );
  }

  async publishDividendUpdate(
    eventId: string,
    newOdds: Dividends
  ): Promise<void> {
    const event = this.eventCatalog.get(eventId);

    if (!event) {
      console.warn(
        `[EventPublisher] Event ${eventId} not found for dividend update`
      );
      return;
    }

    event.homeOdd = newOdds.homeOdds;
    event.drawOdd = newOdds.drawOdds;
    event.awayOdd = newOdds.awayOdds;
    event.lastOddsUpdate = new Date();

    const message: DividendUpdateMessage = {
      type: "dividend.update",
      eventId: eventId,
      updates: newOdds,
      status: event.status as EventStatus,
      timestamp: new Date().toISOString(),
    };

    await this.rabbitmqClient.publish("dividend.update", message);
  }

  forceStartEvent(
    eventId: string
  ): { event: FootballEvent; started: boolean; error?: string } | null {
    const event = this.eventCatalog.get(eventId);

    if (!event) {
      return null;
    }

    const now = new Date();
    const matchEndTime = new Date(
      event.startTime.getTime() + 120 * 60 * 1000
    );

    if (now >= matchEndTime || event.status === "finished") {
      return {
        event,
        started: false,
        error: "Event is already finished and cannot be started again",
      };
    }

    if (event.status === "live") {
      return {
        event,
        started: false,
        error: "Event is already live",
      };
    }

    event.startTime = now;
    event.status = "live";
    event.generatedAt = now;

    console.log(
      `[EventPublisher] Event ${event.eventId} manually started at ${this.formatUruguayLocal(
        now
      )}`
    );

    return {
      event,
      started: true,
    };
  }

  getLiveEvents(): FootballEvent[] {
    const now = new Date();

    return Array.from(this.eventCatalog.values()).filter((event) => {
      const hasStarted = event.startTime <= now;

      const matchEndTime = new Date(
        event.startTime.getTime() + 120 * 60 * 1000
      );
      const isFinishedNow = now >= matchEndTime;

      if (!hasStarted) {
        event.status = "upcoming";
        return false;
      }

      if (isFinishedNow) {
        if (event.status !== "finished") {
          event.status = "finished";
          return true;
        }
        return false;
      }

      event.status = "live";
      return true;
    });
  }

  getEvent(eventId: string): FootballEvent | undefined {
    return this.eventCatalog.get(eventId);
  }

  getAllEvents(): FootballEvent[] {
    return Array.from(this.eventCatalog.values());
  }

  getStats() {
    const now = new Date();
    const events = Array.from(this.eventCatalog.values());

    return {
      totalEvents: this.eventCatalog.size,
      upcomingEvents: events.filter((e) => e.status === "upcoming").length,
      liveEvents: events.filter((e) => e.status === "live").length,
      finishedEvents: events.filter((e) => e.status === "finished").length,
    };
  }

  clearCatalog(): void {
    const removed = this.eventCatalog.size;
    this.eventCatalog.clear();
    console.log(`[EventPublisher] Cleared ${removed} cached event(s) from catalog`);
  }
}
