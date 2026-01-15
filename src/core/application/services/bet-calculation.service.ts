import { Bet, BetResult, BetType } from "../../domain/entities/bet.entity";
import { EventResult } from "../../domain/entities/event-result.entity";

export interface BetProcessingResult {
  winners: Bet[];
  losers: Bet[];
  totalPaidOut: number;
}

export class BetCalculationService {
  private static readonly MIN_BET_AMOUNT = 0.01;
  private static readonly MIN_ODDS = 1.01;

  validateBetAmount(amount: number): void {
    if (typeof amount !== "number" || isNaN(amount)) {
      throw new Error("Bet amount must be a valid number");
    }

    if (amount < BetCalculationService.MIN_BET_AMOUNT) {
      throw new Error(
        `Bet amount must be at least ${BetCalculationService.MIN_BET_AMOUNT}`
      );
    }

    if (!Number.isFinite(amount)) {
      throw new Error("Bet amount must be finite");
    }
  }

  validateOdds(odds: number): void {
    if (typeof odds !== "number" || isNaN(odds)) {
      throw new Error("Odds must be a valid number");
    }

    if (odds < BetCalculationService.MIN_ODDS) {
      throw new Error(
        `Odds must be at least ${BetCalculationService.MIN_ODDS}`
      );
    }

    if (!Number.isFinite(odds)) {
      throw new Error("Odds must be finite");
    }
  }

  validateBetType(betType: string): void {
    const validTypes: BetType[] = ["home", "draw", "away"];
    if (!validTypes.includes(betType as BetType)) {
      throw new Error(
        `Invalid bet type. Must be one of: ${validTypes.join(", ")}`
      );
    }
  }

  validateUserBalance(balance: number, betAmount: number): void {
    if (balance < betAmount) {
      throw new Error("Insufficient balance to place this bet");
    }
  }

  calculatePotentialPayout(amount: number, odds: number): number {
    this.validateBetAmount(amount);
    this.validateOdds(odds);
    return amount * odds;
  }

  determineWinner(bet: Bet, result: EventResult): boolean {
    if (bet.eventId !== result.eventId) {
      throw new Error("Bet and result do not belong to the same event");
    }

    if (bet.status !== "pending") {
      throw new Error("Only pending bets can be evaluated");
    }

    return bet.betType === result.result;
  }

  calculatePayout(bet: Bet): number {
    if (bet.status !== "won") {
      return 0;
    }

    this.validateBetAmount(bet.amount);
    this.validateOdds(bet.odds);

    return bet.amount * bet.odds;
  }

  calculateProfitability(bets: Bet[], totalPaidOut: number): number {
    const totalBetAmount = bets.reduce((sum, bet) => sum + bet.amount, 0);

    if (totalBetAmount === 0) {
      return 0;
    }

    if (totalPaidOut < 0) {
      throw new Error("Total paid out cannot be negative");
    }

    const profit = totalBetAmount - totalPaidOut;
    return profit / totalBetAmount;
  }

  processBets(bets: Bet[], result: EventResult): BetProcessingResult {
    const winners: Bet[] = [];
    const losers: Bet[] = [];
    let totalPaidOut = 0;

    for (const bet of bets) {
      if (bet.status !== "pending") {
        continue;
      }

      try {
        if (this.determineWinner(bet, result)) {
          winners.push(bet);
          totalPaidOut += this.calculatePayout({ ...bet, status: "won" });
        } else {
          losers.push(bet);
        }
      } catch (error) {
        throw new Error(
          `Failed to process bet ${bet.id}: ${
            error instanceof Error ? error.message : "Unknown error"
          }`
        );
      }
    }

    return { winners, losers, totalPaidOut };
  }

  createBetResult(bet: Bet, userName: string): BetResult {
    const payout = this.calculatePayout(bet);
    return {
      betId: bet.id,
      userId: bet.userId,
      userName,
      betAmount: bet.amount,
      odds: bet.odds,
      payout,
      profit: payout - bet.amount,
    };
  }
}
