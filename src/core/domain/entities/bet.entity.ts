export type BetType = 'home' | 'draw' | 'away';
export type BetStatus = 'pending' | 'won' | 'lost' | 'cancelled';

export interface Bet {
  id: string;
  userId: string;
  eventId: string;
  betType: BetType;
  amount: number;
  odds: number;
  potentialPayout: number;
  status: BetStatus;
  placedAt: Date;
  settledAt?: Date;
}

export interface BetResult {
  betId: string;
  userId: string;
  userName: string;
  betAmount: number;
  odds: number;
  payout: number;
  profit: number;
}
