import { SimulationConfigManager } from "../config/simulation-config";
import { Dividends, Score } from "../domain/models";

export type GoalEventType = "HOME_GOAL" | "AWAY_GOAL" | "NO_GOAL";

export interface GoalEvent {
  type: GoalEventType;
}

export class MatchSimulator {
  constructor(private configManager: SimulationConfigManager) {}

  
  simulateMinuteInterval(): GoalEvent {
    const config = this.configManager.getConfig();
    const random = Math.random();

    if (random < config.homeGoalProbability) {
      return { type: "HOME_GOAL" };
    }

    if (random < config.homeGoalProbability + config.awayGoalProbability) {
      return { type: "AWAY_GOAL" };
    }

    return { type: "NO_GOAL" };
  }

  
  updateScore(currentScore: Score, goalEvent: GoalEvent): Score {
    const newScore = { ...currentScore };

    if (goalEvent.type === "HOME_GOAL") {
      newScore.home++;
    } else if (goalEvent.type === "AWAY_GOAL") {
      newScore.away++;
    }

    return newScore;
  }

  
  calculateNewOdds(
    currentOdds: Dividends,
    currentScore: Score,
    goalEvent: GoalEvent
  ): Dividends {
    
    const newScore = this.updateScore(currentScore, goalEvent);

    
    return this.calculateOddsFromScore(newScore, currentOdds);
  }

  
  private calculateOddsFromScore(score: Score, baseOdds: Dividends): Dividends {
    const scoreDiff = score.home - score.away;

    
    let homeWinProb = 1 / baseOdds.homeOdds;
    let drawProb = 1 / baseOdds.drawOdds;
    let awayWinProb = 1 / baseOdds.awayOdds;

    
    
    if (scoreDiff > 0) {
      
      const adjustment = Math.min(scoreDiff * 0.15, 0.45); 
      homeWinProb += adjustment;
      awayWinProb = Math.max(awayWinProb - scoreDiff * 0.1, 0.05); 

      
      drawProb = Math.max(drawProb - scoreDiff * 0.08, 0.05);
    } else if (scoreDiff < 0) {
      
      const adjustment = Math.min(Math.abs(scoreDiff) * 0.15, 0.45);
      awayWinProb += adjustment;
      homeWinProb = Math.max(homeWinProb - Math.abs(scoreDiff) * 0.1, 0.05);

      
      drawProb = Math.max(drawProb - Math.abs(scoreDiff) * 0.08, 0.05);
    } else {
      
      if (score.home > 0) {
        
        drawProb += 0.05;
        homeWinProb -= 0.025;
        awayWinProb -= 0.025;
      }
    }

    
    const total = homeWinProb + drawProb + awayWinProb;
    homeWinProb /= total;
    drawProb /= total;
    awayWinProb /= total;

    
    const margin = 1.07; 
    homeWinProb *= margin;
    drawProb *= margin;
    awayWinProb *= margin;

    
    const newOdds: Dividends = {
      homeOdds: this.roundOdd(1 / homeWinProb),
      drawOdds: this.roundOdd(1 / drawProb),
      awayOdds: this.roundOdd(1 / awayWinProb),
    };

    
    newOdds.homeOdds = Math.max(newOdds.homeOdds, 1.01);
    newOdds.drawOdds = Math.max(newOdds.drawOdds, 1.01);
    newOdds.awayOdds = Math.max(newOdds.awayOdds, 1.01);

    return newOdds;
  }

  
  addMarketFluctuation(
    odds: Dividends,
    variationPercent: number = 0.05
  ): Dividends {
    const variation = (Math.random() - 0.5) * 2 * variationPercent; 

    return {
      homeOdds: this.roundOdd(odds.homeOdds * (1 + variation)),
      drawOdds: this.roundOdd(odds.drawOdds * (1 + variation * 0.5)), 
      awayOdds: this.roundOdd(odds.awayOdds * (1 - variation)), 
    };
  }

  
  private roundOdd(odd: number): number {
    return Math.round(odd * 100) / 100;
  }
}
