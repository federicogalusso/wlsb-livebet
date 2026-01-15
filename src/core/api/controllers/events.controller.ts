import { Request, Response } from "express";
import { getMySQLConnection } from "../../infrastructure/database/mysql.connection";
import { EventCacheService } from "../../infrastructure/cache/event-cache.service";
import { MySQLEventRepository } from "../../infrastructure/repositories/event.repository.mysql";
import { RowDataPacket } from "mysql2";

export class EventsController {
  private readonly cacheService: EventCacheService;
  private readonly eventRepository: MySQLEventRepository;

  constructor() {
    this.cacheService = new EventCacheService();
    this.eventRepository = new MySQLEventRepository();
  }

  private toUruguayISOString(value: any): string | null {
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(value);
    if (isNaN(date.getTime())) return null;

    const uruguayMs = date.getTime() - 3 * 60 * 60 * 1000;
    const uruguay = new Date(uruguayMs);
    const iso = uruguay.toISOString().slice(0, 19);
    return `${iso}`;
  }

  private computeEffectiveStatus(row: any, now: Date): string {
    const baseStatus = String(row.status);

    if (baseStatus === "finished" || baseStatus === "cancelled") {
      return baseStatus;
    }

    if (baseStatus === "live") {
      return "live";
    }

    const startTime = new Date(row.startTime);
    if (!isNaN(startTime.getTime()) && startTime <= now) {
      return "live";
    }

    return "upcoming";
  }

  private normalizeOdds(value: unknown): number | null {
    if (value === null || value === undefined) {
      return null;
    }

    const numericValue = Number(value);
    return Number.isNaN(numericValue) ? null : numericValue;
  }

  private parseInteger(value: unknown): number | undefined {
    if (value === undefined || value === null) {
      return undefined;
    }

    const parsed = parseInt(String(value), 10);
    if (Number.isNaN(parsed)) {
      return undefined;
    }

    return parsed;
  }

  private parsePositiveInteger(value: unknown): number | undefined {
    const parsed = this.parseInteger(value);
    if (parsed === undefined) {
      return undefined;
    }
    return parsed > 0 ? parsed : undefined;
  }

  private parseNonNegativeInteger(value: unknown): number | undefined {
    const parsed = this.parseInteger(value);
    if (parsed === undefined) {
      return undefined;
    }
    return parsed < 0 ? 0 : parsed;
  }

  private determineLimitValue(limit: unknown, pageSize: unknown): number {
    const candidate =
      this.parsePositiveInteger(limit) ??
      this.parsePositiveInteger(pageSize) ??
      50;

    return Math.min(Math.max(candidate, 1), 200);
  }

  private determineRequestedPage(page: unknown): number {
    return this.parsePositiveInteger(page) ?? 1;
  }

  private buildPagination(
    limit: number,
    offset: number,
    total: number
  ): {
    page: number;
    pageSize: number;
    totalPages: number;
    offset: number;
  } {
    const safeLimit = Math.max(limit, 1);
    const pageNumber =
      safeLimit > 0 ? Math.floor(offset / safeLimit) + 1 : 1;
    const totalPages =
      safeLimit > 0 ? Math.ceil(total / safeLimit) : 0;

    return {
      page: pageNumber,
      pageSize: safeLimit,
      totalPages,
      offset,
    };
  }

  private formatEventForResponse(row: any, status: string): Record<string, unknown> {
    const startTime = this.toUruguayISOString(row.startTime);
    const event: Record<string, unknown> = {
      eventId: row.id,
      homeTeam: row.homeTeam,
      awayTeam: row.awayTeam,
      league: row.league,
      status,
    };

    if (startTime) {
      event.startTime = startTime;
    }

    if (status === "live") {
      const homeOdds = this.normalizeOdds(row.homeOdds);
      const drawOdds = this.normalizeOdds(row.drawOdds);
      const awayOdds = this.normalizeOdds(row.awayOdds);

      event.homeOdds = homeOdds;
      event.drawOdds = drawOdds;
      event.awayOdds = awayOdds;
    }

    return event;
  }

  listEvents = async (req: Request, res: Response): Promise<void> => {
    try {
      const { status, league, limit, offset, page, pageSize } = req.query;

      const statusValue = status ? String(status) : undefined;
      const leagueValue = league ? String(league) : undefined;
      const limitValue = this.determineLimitValue(limit, pageSize);
      const requestedPage = this.determineRequestedPage(page);
      const offsetFromPage = (requestedPage - 1) * limitValue;
      const offsetValue =
        this.parseNonNegativeInteger(offset) ?? offsetFromPage;
      const hasExplicitPaginationParams =
        limit !== undefined ||
        page !== undefined ||
        pageSize !== undefined ||
        offset !== undefined;

      const shouldUseCache =
        !leagueValue &&
        !hasExplicitPaginationParams &&
        offsetValue === 0 &&
        (statusValue === "upcoming" || statusValue === "live");

      if (shouldUseCache) {
        const cached =
          statusValue === "upcoming"
            ? await this.cacheService.getEnabledEventsList()
            : await this.cacheService.getLiveEvents();

        if (cached) {
          const cachedSlice = cached.events.slice(
            offsetValue,
            offsetValue + limitValue
          );
          res.status(200).json({
            success: true,
            data: cachedSlice,
            total: cached.total,
            pagination: this.buildPagination(
              limitValue,
              offsetValue,
              cached.total
            ),
          });
          return;
        }
      }

      const filters: string[] = [];
      const params: any[] = [];

      if (leagueValue) {
        filters.push("league = ?");
        params.push(leagueValue);
      }

      switch (statusValue) {
        case "live":
          filters.push(
            "(status = 'live' OR (status NOT IN ('finished','cancelled') AND start_time <= NOW()))"
          );
          break;
        case "upcoming":
          filters.push(
            "(status NOT IN ('finished','cancelled') AND start_time > NOW())"
          );
          break;
        case "finished":
        case "cancelled":
          filters.push("status = ?");
          params.push(statusValue);
          break;
      }

      const whereClause = filters.length ? filters.join(" AND ") : "1=1";
      const connection = getMySQLConnection();

      const listQuery = connection.query<RowDataPacket[]>(
        `
          SELECT 
            id,
            home_team as homeTeam,
            away_team as awayTeam,
            league,
            status,
            start_time as startTime,
            home_odds as homeOdds,
            draw_odds as drawOdds,
            away_odds as awayOdds,
            CASE
              WHEN status IN ('finished','cancelled') THEN status
              WHEN status = 'live' THEN 'live'
              WHEN start_time <= NOW() THEN 'live'
              ELSE 'upcoming'
            END as effectiveStatus
          FROM events
          WHERE ${whereClause}
          ORDER BY start_time ASC
          LIMIT ? OFFSET ?
        `,
        [...params, limitValue, offsetValue]
      );

      const countQuery = connection.query<RowDataPacket[]>(
        `
          SELECT COUNT(*) as total
          FROM events
          WHERE ${whereClause}
        `,
        params
      );

      const [[resultRows], [countRows]] = await Promise.all([
        listQuery,
        countQuery,
      ]);

      const total =
        Array.isArray(countRows) && countRows[0] && countRows[0].total
          ? Number(countRows[0].total)
          : 0;

      const now = new Date();
      const formatted = (Array.isArray(resultRows) ? resultRows : []).map(
        (row: any) => {
          const statusFromDb =
            row.effectiveStatus || this.computeEffectiveStatus(row, now);

          return this.formatEventForResponse(row, statusFromDb);
        }
      );

      if (shouldUseCache && formatted.length > 0) {
        if (statusValue === "upcoming") {
          void this.cacheService.cacheEnabledEventsList({
            events: formatted,
            total,
          });
        } else if (statusValue === "live") {
          void this.cacheService.cacheLiveEvents({
            events: formatted,
            total,
          });
        }
      }

      res.status(200).json({
        success: true,
        data: formatted,
        total,
        pagination: this.buildPagination(limitValue, offsetValue, total),
      });
    } catch (error) {
      console.error("Error listing events:", error);
      res.status(500).json({
        success: false,
        error: "Failed to list events",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };

  listLiveEvents = async (req: Request, res: Response): Promise<void> => {
    (req as any).query = {
      ...req.query,
      status: "live",
    };
    return this.listEvents(req, res);
  };

  getEvent = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;

      const query = `
        SELECT 
          id,
          home_team as homeTeam,
          away_team as awayTeam,
          league,
          status,
          start_time as startTime,
          home_odds as homeOdds,
          draw_odds as drawOdds,
          away_odds as awayOdds
        FROM events
        WHERE id = ?
      `;

      const connection = getMySQLConnection();
      const [rowsResult] = await connection.execute(query, [id]);
      const rows = Array.isArray(rowsResult) ? rowsResult : [];

      if (rows.length === 0) {
        res.status(404).json({
          success: false,
          error: "Event not found",
        });
        return;
      }

      const rawEvent: any = rows[0];

      const now = new Date();
      const status = this.computeEffectiveStatus(rawEvent, now);
      const event = this.formatEventForResponse(rawEvent, status);

      res.status(200).json({
        success: true,
        data: event,
      });
    } catch (error) {
      console.error("Error getting event:", error);
      res.status(500).json({
        success: false,
        error: "Failed to get event",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };

  resetEvents = async (req: Request, res: Response): Promise<void> => {
    try {
      await this.eventRepository.deleteAll();
      await this.cacheService.clearAllEventCaches();

      res.status(200).json({
        success: true,
        message: "Core events cleared and caches invalidated",
      });
    } catch (error) {
      console.error("Error resetting events:", error);
      res.status(500).json({
        success: false,
        error: "Failed to reset events",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };

}
