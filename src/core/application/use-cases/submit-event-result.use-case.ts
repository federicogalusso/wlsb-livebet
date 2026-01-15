import { IBetRepository } from "../../domain/repositories/bet.repository.interface";
import { IEventResultRepository } from "../../domain/repositories/event-result.repository.interface";
import { IUserRepository } from "../../domain/repositories/user.repository.interface";
import { IEventRepository } from "../../domain/repositories/event.repository.interface";
import {
  EventResult,
  EventResultSummary,
} from "../../domain/entities/event-result.entity";
import { BetCalculationService } from "../services/bet-calculation.service";
import { GenerateProfitabilityReportUseCase } from "./generate-profitability-report.use-case";
import { IBalanceRepository } from "../../domain/repositories/balance.repository.interface";

export interface SubmitEventResultInput {
  eventId: string;
  homeGoals: number;
  awayGoals: number;
  submittedBy: string;
}

export class SubmitEventResultUseCase {
  constructor(
    private readonly betRepository: IBetRepository,
    private readonly eventResultRepository: IEventResultRepository,
    private readonly userRepository: IUserRepository,
    private readonly balanceRepository: IBalanceRepository,
    private readonly betCalculationService: BetCalculationService,
    private readonly eventRepository: IEventRepository,
    private readonly generateReportUseCase?: GenerateProfitabilityReportUseCase
  ) {}

  async execute(input: SubmitEventResultInput): Promise<EventResultSummary> {
    const { eventId, homeGoals, awayGoals, submittedBy } = input;

    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new Error(`Event ${eventId} not found`);
    }

    const now = new Date();
    const hasStarted =
      event.startTime <= now ||
      event.status === "live" ||
      event.status === "finished";

    if (!hasStarted) {
      throw new Error(
        "Cannot submit result for an event that has not started yet"
      );
    }

    const hasResult = await this.eventResultRepository.eventHasResult(eventId);
    if (hasResult) {
      throw new Error(`Event ${eventId} already has a result`);
    }

    if (homeGoals < 0 || awayGoals < 0) {
      throw new Error('Goals cannot be negative');
    }

    let result: 'home' | 'draw' | 'away';
    if (homeGoals > awayGoals) {
      result = 'home';
    } else if (homeGoals < awayGoals) {
      result = 'away';
    } else {
      result = 'draw';
    }

    const eventResult: EventResult = {
      eventId,
      homeGoals,
      awayGoals,
      result,
      submittedBy,
      submittedAt: new Date(),
    };

    await this.eventResultRepository.create(eventResult);

    try {
      await this.eventRepository.updateStatus(eventId, "finished");
      console.log(`✅ Event ${eventId} status updated to finished`);
    } catch (error) {
      console.error(
        `Failed to update event ${eventId} status to finished:`,
        error
      );
    }

    const bets = await this.betRepository.findByEventId(eventId);

    if (bets.length === 0) {
      return {
        eventId,
        homeGoals,
        awayGoals,
        result,
        totalBets: 0,
        totalBetAmount: 0,
        totalPaidOut: 0,
        profitability: 0,
        winnersCount: 0,
        losersCount: 0,
        winners: [],
      };
    }

    const { winners, losers, totalPaidOut } = this.betCalculationService.processBets(bets, eventResult);

    const settledAt = new Date();

    if (winners.length > 0) {
      const winnerIds = winners.map(bet => bet.id);
      await this.betRepository.updateMultipleStatuses(winnerIds, 'won', settledAt);
    }

    if (losers.length > 0) {
      const loserIds = losers.map(bet => bet.id);
      await this.betRepository.updateMultipleStatuses(loserIds, 'lost', settledAt);
    }

    const winnerResults = [];
    for (const bet of winners) {
      const payout = this.betCalculationService.calculatePayout({ ...bet, status: 'won' });
      const userIdNumeric = parseInt(bet.userId, 10);
      if (isNaN(userIdNumeric)) {
        console.error(
          `Invalid numeric user ID for balance update: ${bet.userId} (bet ${bet.id})`
        );
      } else {
        try {
          await this.balanceRepository.addToBalance(userIdNumeric, payout);
        } catch (balanceError) {
          console.error(
            `Failed to update balance for user ${userIdNumeric} and bet ${bet.id}:`,
            balanceError
          );
        }
      }

      let userName = "Unknown";
      let userIdForSummary: string | number = bet.userId;
      try {
        const user = await this.userRepository.findById(bet.userId);
        if (user) {
          userName = user.name;
          userIdForSummary = user.id;
        } else {
          console.warn(
            `User ${bet.userId} not found in users table for bet ${bet.id}; payout was applied to balance table`
          );
        }
      } catch (userError) {
        console.error(
          `Error fetching user ${bet.userId} for bet ${bet.id}:`,
          userError
        );
      }

      winnerResults.push({
        userId: userIdForSummary,
        userName,
        betAmount: bet.amount,
        payout,
        profit: payout - bet.amount,
      });
    }

    const totalBetAmount = bets.reduce((sum, bet) => sum + bet.amount, 0);
    const profitability = this.betCalculationService.calculateProfitability(bets, totalPaidOut);

    const summary: EventResultSummary = {
      eventId,
      homeGoals,
      awayGoals,
      result,
      totalBets: bets.length,
      totalBetAmount,
      totalPaidOut,
      profitability,
      winnersCount: winners.length,
      losersCount: losers.length,
      winners: winnerResults,
    };

    if (this.generateReportUseCase) {
      const payload = { summary, submittedBy, submittedAt: new Date() };

      void this.generateReportUseCase
        .execute(payload.summary, payload.submittedBy, payload.submittedAt)
        .then(() => {
          console.log("✅ Profitability report sent successfully");
        })
        .catch((error) => {
          console.error("❌ Failed to send profitability report:", error);
        });
    }

    return summary;
  }
}
