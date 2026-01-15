import { IEventResultRepository } from '../../domain/repositories/event-result.repository.interface';
import { EventResult } from '../../domain/entities/event-result.entity';
import { getMySQLConnection } from '../database/mysql.connection';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export class MySQLEventResultRepository implements IEventResultRepository {
  async create(result: EventResult): Promise<EventResult> {
    const connection = getMySQLConnection();
    
    
    const submittedAt = result.submittedAt 
      ? new Date(result.submittedAt).toISOString().slice(0, 19).replace('T', ' ')
      : null;
    
    await connection.execute<ResultSetHeader>(
      `INSERT INTO event_results (event_id, home_goals, away_goals, result, submitted_by, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [result.eventId, result.homeGoals, result.awayGoals, result.result, result.submittedBy, submittedAt]
    );

    return result;
  }

  async findByEventId(eventId: string): Promise<EventResult | null> {
    const connection = getMySQLConnection();
    
    const [rows] = await connection.execute<RowDataPacket[]>(
      'SELECT * FROM event_results WHERE event_id = ?',
      [eventId]
    );

    if (rows.length === 0) {
      return null;
    }

    const row = rows[0];
    if (!row) {
      return null;
    }

    return this.mapRowToEventResult(row);
  }

  async eventHasResult(eventId: string): Promise<boolean> {
    const connection = getMySQLConnection();
    
    const [rows] = await connection.execute<RowDataPacket[]>(
      'SELECT COUNT(*) as count FROM event_results WHERE event_id = ?',
      [eventId]
    );

    const row = rows[0];
    return row ? row.count > 0 : false;
  }

  async countByDateRange(startDate: Date, endDate: Date): Promise<number> {
    const connection = getMySQLConnection();
    
    const [rows] = await connection.execute<RowDataPacket[]>(
      `SELECT COUNT(DISTINCT er.event_id) as count 
       FROM event_results er
       INNER JOIN events e ON er.event_id = e.id
       WHERE e.start_time BETWEEN ? AND ?`,
      [startDate.toISOString().slice(0, 19).replace('T', ' '), 
       endDate.toISOString().slice(0, 19).replace('T', ' ')]
    );

    const row = rows[0];
    return row ? row.count : 0;
  }

  async countFinishedByDateRange(startDate: Date, endDate: Date): Promise<number> {
    const connection = getMySQLConnection();
    
    const [rows] = await connection.execute<RowDataPacket[]>(
      `SELECT COUNT(DISTINCT er.event_id) as count 
       FROM event_results er
       INNER JOIN events e ON er.event_id = e.id
       WHERE e.start_time BETWEEN ? AND ?
       AND er.event_id IS NOT NULL`,
      [startDate.toISOString().slice(0, 19).replace('T', ' '), 
       endDate.toISOString().slice(0, 19).replace('T', ' ')]
    );

    const row = rows[0];
    return row ? row.count : 0;
  }

  private mapRowToEventResult(row: RowDataPacket): EventResult {
    return {
      eventId: row.event_id,
      homeGoals: row.home_goals,
      awayGoals: row.away_goals,
      result: row.result,
      submittedBy: row.submitted_by,
      submittedAt: new Date(row.submitted_at),
    };
  }
}
