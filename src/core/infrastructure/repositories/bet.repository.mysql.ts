import { IBetRepository, AggregatedBetData } from "../../domain/repositories/bet.repository.interface";
import { Bet } from "../../domain/entities/bet.entity";
import { getMySQLConnection } from "../database/mysql.connection";
import { RowDataPacket, ResultSetHeader } from "mysql2";
import { randomUUID } from "crypto";

export class MySQLBetRepository implements IBetRepository {
  async create(bet: Omit<Bet, 'id' | 'placedAt'>): Promise<Bet> {
    const connection = getMySQLConnection();
    
    const id = randomUUID();
    const placedAt = new Date();
    const potentialPayout = bet.amount * bet.odds;

    const [result] = await connection.execute<ResultSetHeader>(
      `INSERT INTO bets (id, user_id, event_id, bet_type, amount, odds, potential_payout, status, placed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, bet.userId, bet.eventId, bet.betType, bet.amount, bet.odds, potentialPayout, bet.status, placedAt]
    );

    return {
      id,
      ...bet,
      potentialPayout,
      placedAt,
    };
  }

  async findById(id: string): Promise<Bet | null> {
    const connection = getMySQLConnection();
    
    const [rows] = await connection.execute<RowDataPacket[]>(
      'SELECT * FROM bets WHERE id = ?',
      [id]
    );

    if (rows.length === 0) {
      return null;
    }

    const row = rows[0];
    if (!row) {
      return null;
    }

    return this.mapRowToBet(row);
  }

  async findByEventId(eventId: string): Promise<Bet[]> {
    const connection = getMySQLConnection();
    
    const [rows] = await connection.execute<RowDataPacket[]>(
      'SELECT * FROM bets WHERE event_id = ?',
      [eventId]
    );

    return rows.map(row => this.mapRowToBet(row));
  }

  async findByUserId(userId: string): Promise<Bet[]> {
    const connection = getMySQLConnection();
    
    const [rows] = await connection.execute<RowDataPacket[]>(
      'SELECT * FROM bets WHERE user_id = ? ORDER BY placed_at DESC',
      [userId]
    );

    return rows.map(row => this.mapRowToBet(row));
  }

  async updateStatus(betId: string, status: Bet['status'], settledAt?: Date): Promise<void> {
    const connection = getMySQLConnection();
    
    await connection.execute(
      'UPDATE bets SET status = ?, settled_at = ? WHERE id = ?',
      [status, settledAt || null, betId]
    );
  }

  async updateMultipleStatuses(betIds: string[], status: Bet['status'], settledAt: Date): Promise<void> {
    if (betIds.length === 0) {
      return;
    }

    const connection = getMySQLConnection();
    const placeholders = betIds.map(() => '?').join(',');
    
    await connection.execute(
      `UPDATE bets SET status = ?, settled_at = ? WHERE id IN (${placeholders})`,
      [status, settledAt, ...betIds]
    );
  }

  async getAggregatedData(startDate: Date, endDate: Date): Promise<AggregatedBetData> {
    const connection = getMySQLConnection();
    
    const [rows] = await connection.execute<RowDataPacket[]>(
      `SELECT 
         COUNT(*) as totalBets,
         SUM(CASE WHEN b.status = 'won' THEN 1 ELSE 0 END) as winningBets,
         SUM(b.amount) as totalReceived,
         SUM(CASE WHEN b.status = 'won' THEN b.potential_payout ELSE 0 END) as totalPaid
       FROM bets b
       INNER JOIN events e ON b.event_id = e.id
       WHERE e.start_time BETWEEN ? AND ?`,
      [startDate.toISOString().slice(0, 19).replace('T', ' '), 
       endDate.toISOString().slice(0, 19).replace('T', ' ')]
    );

    const row = rows[0];
    return {
      totalBets: row ? parseInt(row.totalBets) : 0,
      winningBets: row ? parseInt(row.winningBets) : 0,
      totalReceived: row ? parseFloat(row.totalReceived) || 0 : 0,
      totalPaid: row ? parseFloat(row.totalPaid) || 0 : 0,
    };
  }

  private mapRowToBet(row: RowDataPacket): Bet {
    const bet: Bet = {
      id: row.id,
      userId: row.user_id,
      eventId: row.event_id,
      betType: row.bet_type,
      amount: parseFloat(row.amount),
      odds: parseFloat(row.odds),
      potentialPayout: parseFloat(row.potential_payout),
      status: row.status,
      placedAt: new Date(row.placed_at),
    };

    if (row.settled_at) {
      bet.settledAt = new Date(row.settled_at);
    }

    return bet;
  }
}
