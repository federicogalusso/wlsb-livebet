export interface EventResult {
  eventId: string;
  homeGoals: number;
  awayGoals: number;
  result: 'home' | 'draw' | 'away';
  submittedBy: string; 
  submittedAt: Date;
}

export interface EventResultSummary {
  eventId: string;
  homeGoals: number;
  awayGoals: number;
  result: 'home' | 'draw' | 'away';
  totalBets: number;
  totalBetAmount: number;
  totalPaidOut: number;
  profitability: number; 
  winnersCount: number;
  losersCount: number;
  winners: Array<{
    userId: string;
    userName: string;
    betAmount: number;
    payout: number;
    profit: number;
  }>;
}
