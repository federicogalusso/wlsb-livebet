export interface SubmitResultRequestDTO {
  homeGoals: number;
  awayGoals: number;
}

export interface SubmitResultResponseDTO {
  success: boolean;
  message: string;
  data: EventResultSummaryDTO;
}

export interface EventResultSummaryDTO {
  eventId: string;
  homeGoals: number;
  awayGoals: number;
  result: "home" | "draw" | "away";
  totalBets: number;
  totalBetAmount: number;
  totalPaidOut: number;
  profitability: number;
  winnersCount: number;
  losersCount: number;
  winners: WinnerDetailDTO[];
}

export interface WinnerDetailDTO {
  userId: string;
  userName: string;
  betAmount: number;
  payout: number;
  profit: number;
}

export interface ErrorResponseDTO {
  success: false;
  error: string;
}
