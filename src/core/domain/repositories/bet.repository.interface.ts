import { Bet } from '../entities/bet.entity';

export interface AggregatedBetData {
  totalBets: number;
  winningBets: number;
  totalReceived: number;
  totalPaid: number;
}

export interface IBetRepository {
  create(bet: Omit<Bet, 'id' | 'placedAt'>): Promise<Bet>;
  findById(id: string): Promise<Bet | null>;
  findByEventId(eventId: string): Promise<Bet[]>;
  findByUserId(userId: string): Promise<Bet[]>;
  updateStatus(betId: string, status: Bet['status'], settledAt?: Date): Promise<void>;
  updateMultipleStatuses(betIds: string[], status: Bet['status'], settledAt: Date): Promise<void>;
  getAggregatedData(startDate: Date, endDate: Date): Promise<AggregatedBetData>;
}
