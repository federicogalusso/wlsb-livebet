export interface WeeklyReportResponseDTO {
  success: boolean;
  message: string;
  data: WeeklyReportDataDTO;
}

export interface WeeklyReportDataDTO {
  period: {
    start: Date;
    end: Date;
  };
  events: {
    total: number;
    finished: number;
    pending: number;
  };
  bets: {
    total: number;
    winning: number;
  };
  financial: {
    totalReceived: number;
    totalPaid: number;
    profitability: number;
  };
  published: boolean;
  generatedAt: Date;
}

export interface ErrorResponseDTO {
  success: false;
  error: string;
  message: string;
}
