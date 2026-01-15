
export class WeeklyProfitabilityReport {
  constructor(
    public readonly weekStart: Date,
    public readonly weekEnd: Date,
    public readonly totalEvents: number,
    public readonly finishedEvents: number,
    public readonly pendingEvents: number,
    public readonly totalBets: number,
    public readonly winningBets: number,
    public readonly totalReceived: number,
    public readonly totalPaid: number,
    public readonly profitability: number,
    public readonly generatedAt: Date
  ) {}
}
