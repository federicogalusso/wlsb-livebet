import { randomUUID } from "crypto";
import { Bet, BetType } from "../../domain/entities/bet.entity";
import { IBalanceRepository } from "../../domain/repositories/balance.repository.interface";
import { IEventRepository } from "../../domain/repositories/event.repository.interface";
import { BetEventsPublisher } from "../../infrastructure/messaging/bet-events-publisher";
import {
  getMySQLTransactionConnection,
} from "../../infrastructure/database/mysql.connection";
import { RowDataPacket, type PoolConnection } from "mysql2/promise";

export interface PlaceBetPayload {
  userId: string;
  eventId: string;
  betType: BetType;
  amount: number;
  requestId?: string;
}

export class PlaceBetService {
  constructor(
    private balanceRepository: IBalanceRepository,
    private eventRepository: IEventRepository,
    private betEventsPublisher: BetEventsPublisher
  ) {}

  async execute(params: PlaceBetPayload): Promise<Bet> {
    const { userId, eventId, betType, amount } = params;

    if (!userId || !eventId || !betType || !amount) {
      throw new Error("Missing required fields: userId, eventId, betType, amount");
    }

    const userIdNum = parseInt(userId);
    if (isNaN(userIdNum)) {
      throw new Error("Invalid user ID");
    }

    if (amount <= 0) {
      throw new Error("Bet amount must be positive");
    }

    if (!["home", "draw", "away"].includes(betType)) {
      throw new Error("Invalid bet type. Must be: home, draw, or away");
    }

    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new Error("Event not found");
    }

    if (event.status !== "live") {
      throw new Error("Cannot bet on events that are not live");
    }

    let odds: number;
    switch (betType as BetType) {
      case "home":
        odds = event.homeOdds || 0;
        break;
      case "draw":
        odds = event.drawOdds || 0;
        break;
      case "away":
        odds = event.awayOdds || 0;
        break;
      default:
        odds = 0;
    }

    if (odds <= 0) {
      throw new Error("Odds not available for this bet type");
    }

    const betId = params.requestId?.trim() || randomUUID();
    const placedAt = new Date();
    const potentialPayout = amount * odds;

    const connection: PoolConnection = await getMySQLTransactionConnection();
    let bet: Bet | null = null;
    let shouldPublishEvent = false;

    try {
      await connection.beginTransaction();

      if (params.requestId) {
        const [existingRows] = await connection.execute<RowDataPacket[]>(
          "SELECT * FROM bets WHERE id = ?",
          [betId]
        );

        if (existingRows.length > 0) {
          await connection.commit();
          const existingRow = existingRows[0];
          if (!existingRow) {
            throw new Error("Bet already exists but could not be read");
          }
          bet = this.mapRowToBet(existingRow);
          return bet;
        }
      }

      const [rows] = await connection.execute<RowDataPacket[]>(
        "SELECT balance FROM user_balances WHERE user_id = ? FOR UPDATE",
        [userIdNum]
      );

      let currentBalance = 0;
      if (rows.length === 0 || rows[0] == null) {
        await connection.execute(
          `INSERT INTO user_balances (user_id, balance, created_at, updated_at)
           VALUES (?, 0, NOW(), NOW())
           ON DUPLICATE KEY UPDATE user_id = user_id`,
          [userIdNum]
        );
      } else {
        currentBalance = parseFloat(String(rows[0].balance));
      }

      if (currentBalance < amount) {
        throw new Error("Insufficient balance");
      }

      const newBalance = currentBalance - amount;
      await connection.execute(
        "UPDATE user_balances SET balance = ?, updated_at = NOW() WHERE user_id = ?",
        [newBalance, userIdNum]
      );

      await connection.execute(
        `INSERT INTO bets (id, user_id, event_id, bet_type, amount, odds, potential_payout, status, placed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          betId,
          String(userIdNum),
          eventId,
          betType as BetType,
          amount,
          odds,
          potentialPayout,
          "pending",
          placedAt,
        ]
      );

      await connection.commit();

      bet = {
        id: betId,
        userId: String(userIdNum),
        eventId,
        betType: betType as BetType,
        amount,
        odds,
        potentialPayout,
        status: "pending",
        placedAt,
      };
      shouldPublishEvent = true;
      return bet;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();

      if (bet && shouldPublishEvent) {
        try {
          await this.betEventsPublisher.publishBetPlaced({
            id: bet.id,
            userId: bet.userId,
            eventId: bet.eventId,
            betType: bet.betType,
            amount: bet.amount,
            odds: bet.odds,
            potentialPayout: bet.potentialPayout,
          });
        } catch (publishError) {
          console.error("⚠️ Failed to publish bet.placed event:", publishError);
        }
      }
    }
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
