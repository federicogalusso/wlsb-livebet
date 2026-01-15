import { IEventRepository } from "../../domain/repositories/event.repository.interface";
import { Event, EventStatus } from "../../domain/entities/event.entity";
import { getMySQLConnection } from "../database/mysql.connection";
import { RowDataPacket, ResultSetHeader } from "mysql2";

export class MySQLEventRepository implements IEventRepository {
  async create(
    event: Omit<Event, "createdAt" | "updatedAt"> & { id?: string }
  ): Promise<Event> {
    const connection = getMySQLConnection();

    const { id: providedId, ...rest } = event;
    const id =
      providedId && providedId.trim().length > 0
        ? providedId
        : `${Date.now()}${Math.floor(Math.random() * 1000)}`;
    const now = new Date();

    const [result] = await connection.execute<ResultSetHeader>(
      `INSERT INTO events (id, home_team, away_team, league, status, start_time, home_odds, draw_odds, away_odds, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        rest.homeTeam,
        rest.awayTeam,
        rest.league,
        rest.status,
        rest.startTime,
        rest.homeOdds || null,
        rest.drawOdds || null,
        rest.awayOdds || null,
        now,
        now,
      ]
    );

    return {
      id,
      ...rest,
      createdAt: now,
      updatedAt: now,
    };
  }

  async findById(id: string): Promise<Event | null> {
    const connection = getMySQLConnection();

    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT * FROM events WHERE id = ?",
      [id]
    );

    if (rows.length === 0) {
      return null;
    }

    const row = rows[0];
    if (!row) {
      return null;
    }

    return this.mapRowToEvent(row);
  }

  async findByStatus(status: EventStatus): Promise<Event[]> {
    const connection = getMySQLConnection();

    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT * FROM events WHERE status = ? ORDER BY start_time ASC",
      [status]
    );

    return rows.map((row: RowDataPacket) => this.mapRowToEvent(row));
  }

  async findLiveEvents(): Promise<Event[]> {
    const connection = getMySQLConnection();

    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT * FROM events WHERE status = ? ORDER BY start_time ASC",
      ["live"]
    );

    return rows.map((row: RowDataPacket) => this.mapRowToEvent(row));
  }

  async findUpcomingEvents(): Promise<Event[]> {
    const connection = getMySQLConnection();

    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT * FROM events WHERE status = ? ORDER BY start_time ASC",
      ["upcoming"]
    );

    return rows.map((row: RowDataPacket) => this.mapRowToEvent(row));
  }

  async updateOdds(
    eventId: string,
    homeOdds: number,
    drawOdds: number,
    awayOdds: number
  ): Promise<void> {
    const connection = getMySQLConnection();

    await connection.execute(
      "UPDATE events SET home_odds = ?, draw_odds = ?, away_odds = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [homeOdds, drawOdds, awayOdds, eventId]
    );
  }

  async updateStatus(eventId: string, status: EventStatus): Promise<void> {
    const connection = getMySQLConnection();

    await connection.execute(
      "UPDATE events SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [status, eventId]
    );
  }

  async delete(id: string): Promise<void> {
    const connection = getMySQLConnection();

    await connection.execute("DELETE FROM events WHERE id = ?", [id]);
  }

  async deleteEventsBefore(cutoff: Date): Promise<string[]> {
    const connection = getMySQLConnection();

    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT id FROM events WHERE start_time < ?",
      [cutoff]
    );

    const ids = rows.map((row) => String(row.id));

    if (ids.length === 0) {
      return [];
    }

    const placeholders = ids.map(() => "?").join(",");
    await connection.execute(
      `DELETE FROM events WHERE id IN (${placeholders})`,
      ids
    );

    return ids;
  }

  async deleteAll(): Promise<void> {
    const connection = getMySQLConnection();
    await connection.execute("DELETE FROM events");
  }

  private mapRowToEvent(row: RowDataPacket): Event {
    const event: Event = {
      id: row.id,
      homeTeam: row.home_team,
      awayTeam: row.away_team,
      league: row.league,
      status: row.status,
      startTime: new Date(row.start_time),
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };

    if (row.home_odds) {
      event.homeOdds = parseFloat(row.home_odds);
    }
    if (row.draw_odds) {
      event.drawOdds = parseFloat(row.draw_odds);
    }
    if (row.away_odds) {
      event.awayOdds = parseFloat(row.away_odds);
    }

    return event;
  }
}
