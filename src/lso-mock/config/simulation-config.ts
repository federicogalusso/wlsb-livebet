export interface SimulationConfig {
  homeGoalProbability: number; 
  awayGoalProbability: number; 
  noGoalProbability: number; 
}

export class SimulationConfigManager {
  private config!: SimulationConfig;

  constructor() {
    this.loadFromEnv();
    this.validate();
  }

  loadFromEnv(): void {
    this.config = {
      homeGoalProbability: parseFloat(process.env.HOME_GOAL_PROB || "0.30"),
      awayGoalProbability: parseFloat(process.env.AWAY_GOAL_PROB || "0.15"),
      noGoalProbability: parseFloat(process.env.NO_GOAL_PROB || "0.55"),
    };
  }

  validate(): void {
    const sum =
      this.config.homeGoalProbability +
      this.config.awayGoalProbability +
      this.config.noGoalProbability;

    if (Math.abs(sum - 1.0) > 0.001) {
      throw new Error(`Probabilities must sum to 1.0 (current sum: ${sum})`);
    }

    if (
      this.config.homeGoalProbability < 0 ||
      this.config.homeGoalProbability > 1
    ) {
      throw new Error("HOME_GOAL_PROB must be between 0 and 1");
    }
    if (
      this.config.awayGoalProbability < 0 ||
      this.config.awayGoalProbability > 1
    ) {
      throw new Error("AWAY_GOAL_PROB must be between 0 and 1");
    }
    if (
      this.config.noGoalProbability < 0 ||
      this.config.noGoalProbability > 1
    ) {
      throw new Error("NO_GOAL_PROB must be between 0 and 1");
    }
  }

  getConfig(): SimulationConfig {
    return { ...this.config };
  }

  updateConfig(newConfig: Partial<SimulationConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.validate();
  }

  reloadFromEnv(): void {
    this.loadFromEnv();
  }
}
