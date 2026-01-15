export type BetType = "home" | "away" | "draw";
export type BetStatus = "pending" | "won" | "lost" | "cancelled";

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

export interface PlaceBetRequest {
  eventId: string;
  betType: BetType;
  amount: number;
}

export interface PlaceBetResponse {
  bet: Bet;
  newBalance: number;
}
