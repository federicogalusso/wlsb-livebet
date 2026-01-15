import { getRedisClient } from "../cache/redis.connection";
import type { RedisClientType } from "redis";

export class EventCacheService {
  private readonly EVENT_PREFIX = "event:";
  private readonly LIST_PREFIX = "events:";
  private readonly DEFAULT_TTL = 300;
  private readonly LIST_TTL = 60;

  private client: RedisClientType | null = null;

  private async getClient(): Promise<RedisClientType> {
    if (!this.client) {
      this.client = getRedisClient();
    }
    return this.client;
  }

  async cacheEvent(eventId: string, eventData: any): Promise<void> {
    try {
      const client = await this.getClient();
      const key = `${this.EVENT_PREFIX}${eventId}`;

      await client.setEx(key, this.DEFAULT_TTL, JSON.stringify(eventData));

      console.log(`✅ [Cache] Event ${eventId} cached`);
    } catch (error) {
      console.error(`❌ [Cache] Failed to cache event ${eventId}:`, error);
    }
  }

  async getEvent(eventId: string): Promise<any | null> {
    try {
      const client = await this.getClient();
      const key = `${this.EVENT_PREFIX}${eventId}`;

      const data = await client.get(key);

      if (data) {
        console.log(`✅ [Cache] Event ${eventId} found in cache`);
        return JSON.parse(data);
      }

      console.log(`⚠️ [Cache] Event ${eventId} not found in cache`);
      return null;
    } catch (error) {
      console.error(`❌ [Cache] Failed to get event ${eventId}:`, error);
      return null;
    }
  }

  async cacheEnabledEventsList(payload: {
    events: any[];
    total: number;
  }): Promise<void> {
    try {
      const client = await this.getClient();
      const key = `${this.LIST_PREFIX}enabled`;

      await client.setEx(key, this.LIST_TTL, JSON.stringify(payload));

      console.log(
        `✅ [Cache] Enabled events list cached (${payload.events.length} events, total ${payload.total})`
      );
    } catch (error) {
      console.error("❌ [Cache] Failed to cache enabled events list:", error);
    }
  }

  async getEnabledEventsList(): Promise<
    | {
        events: any[];
        total: number;
      }
    | null
  > {
    try {
      const client = await this.getClient();
      const key = `${this.LIST_PREFIX}enabled`;

      const data = await client.get(key);

      if (data) {
        const parsed = JSON.parse(data);
        if (
          parsed &&
          Array.isArray(parsed.events) &&
          typeof parsed.total === "number"
        ) {
          console.log(
            `✅ [Cache] Enabled events list found (${parsed.events.length} events, total ${parsed.total})`
          );
          return parsed;
        }
      }

      console.log("⚠️ [Cache] Enabled events list not found");
      return null;
    } catch (error) {
      console.error("❌ [Cache] Failed to get enabled events list:", error);
      return null;
    }
  }

  async invalidateEvent(eventId: string): Promise<void> {
    try {
      const client = await this.getClient();
      const key = `${this.EVENT_PREFIX}${eventId}`;

      await client.del(key);
      console.log(`✅ [Cache] Event ${eventId} invalidated`);
    } catch (error) {
      console.error(`❌ [Cache] Failed to invalidate event ${eventId}:`, error);
    }
  }

  async invalidateEnabledEventsList(): Promise<void> {
    try {
      const client = await this.getClient();
      const key = `${this.LIST_PREFIX}enabled`;

      await client.del(key);
      console.log("✅ [Cache] Enabled events list invalidated");
    } catch (error) {
      console.error(
        "❌ [Cache] Failed to invalidate enabled events list:",
        error
      );
    }
  }

  async invalidateEvents(eventIds: string[]): Promise<void> {
    if (!eventIds || eventIds.length === 0) return;

    try {
      const client = await this.getClient();
      const keys = eventIds.map((id) => `${this.EVENT_PREFIX}${id}`);
      await client.del(keys);
      console.log(
        `✅ [Cache] Invalidated ${eventIds.length} old event(s) from cache`
      );
    } catch (error) {
      console.error("❌ [Cache] Failed to invalidate old events:", error);
    }
  }

  async invalidateLiveEventsList(): Promise<void> {
    try {
      const client = await this.getClient();
      const key = `${this.LIST_PREFIX}live`;

      await client.del(key);
      console.log("✅ [Cache] Live events list invalidated");
    } catch (error) {
      console.error(
        "❌ [Cache] Failed to invalidate live events list:",
        error
      );
    }
  }

  async clearAllEventCaches(): Promise<void> {
    try {
      const client = await this.getClient();

      let cleared = 0;
      for await (const key of client.scanIterator({
        MATCH: `${this.EVENT_PREFIX}*`,
      })) {
        await client.del(key);
        cleared += 1;
      }

      for await (const key of client.scanIterator({
        MATCH: `${this.LIST_PREFIX}*`,
      })) {
        await client.del(key);
        cleared += 1;
      }

      console.log(`✅ [Cache] Cleared ${cleared} event-related key(s)`);
    } catch (error) {
      console.error("❌ [Cache] Failed to clear event caches:", error);
    }
  }

  async updateEventOdds(
    eventId: string,
    odds: { homeOdds: number; drawOdds: number; awayOdds: number }
  ): Promise<void> {
    try {
      const cachedEvent = await this.getEvent(eventId);

      if (cachedEvent) {
        cachedEvent.homeOdds = odds.homeOdds;
        cachedEvent.drawOdds = odds.drawOdds;
        cachedEvent.awayOdds = odds.awayOdds;
        cachedEvent.lastOddsUpdate = new Date().toISOString();

        await this.cacheEvent(eventId, cachedEvent);
        console.log(`✅ [Cache] Event ${eventId} odds updated in cache`);
      }
    } catch (error) {
      console.error(
        `❌ [Cache] Failed to update odds for event ${eventId}:`,
        error
      );
    }
  }

  async getLiveEvents(): Promise<
    | {
        events: any[];
        total: number;
      }
    | null
  > {
    try {
      const client = await this.getClient();
      const key = `${this.LIST_PREFIX}live`;

      const data = await client.get(key);

      if (data) {
        const parsed = JSON.parse(data);
        if (
          parsed &&
          Array.isArray(parsed.events) &&
          typeof parsed.total === "number"
        ) {
          console.log(
            `✅ [Cache] Live events found (${parsed.events.length} events, total ${parsed.total})`
          );
          return parsed;
        }
      }

      return null;
    } catch (error) {
      console.error("❌ [Cache] Failed to get live events:", error);
      return null;
    }
  }

  async cacheLiveEvents(payload: {
    events: any[];
    total: number;
  }): Promise<void> {
    try {
      const client = await this.getClient();
      const key = `${this.LIST_PREFIX}live`;

      await client.setEx(key, 30, JSON.stringify(payload));

      console.log(
        `✅ [Cache] Live events cached (${payload.events.length} events, total ${payload.total})`
      );
    } catch (error) {
      console.error("❌ [Cache] Failed to cache live events:", error);
    }
  }
}
