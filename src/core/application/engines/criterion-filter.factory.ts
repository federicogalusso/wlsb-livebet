import { CriterionFilter, FilterResult } from "./criteria-engine.interface";
import {
  EventCriterion,
  EventPayload,
  CriterionConfig,
} from "../../domain/value-objects/event-criterion.types";
import { CriterionStrategy } from "../strategies/criterion-strategy.interface";

export class CriterionFilterAdapter implements CriterionFilter {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly priority: number;
  readonly isActive: boolean;

  constructor(
    private readonly criterion: EventCriterion,
    private readonly strategy: CriterionStrategy
  ) {
    this.id = criterion.id;
    this.name = criterion.name;
    this.type = criterion.type;
    this.priority = this.extractPriority(criterion.config);
    this.isActive = criterion.isActive;
  }

  apply(event: EventPayload): FilterResult {
    try {
      const matchesRejectionCriteria = this.strategy.evaluate(
        event,
        this.criterion.config
      );

      return {
        passed: !matchesRejectionCriteria,
        filterId: this.id,
        filterName: this.name,
        message: matchesRejectionCriteria
          ? `Event rejected by criterion: ${this.name}`
          : undefined,
      };
    } catch (error) {
      return {
        passed: false,
        filterId: this.id,
        filterName: this.name,
        message: `Filter error: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      };
    }
  }

  private extractPriority(config: CriterionConfig): number {
    if (typeof config.priority === "number") {
      return config.priority;
    }
    return 0;
  }
}

export class CriterionFilterFactory {
  private strategyMap: Map<string, CriterionStrategy>;

  constructor(strategies: CriterionStrategy[]) {
    this.strategyMap = new Map(
      strategies.map((strategy) => [strategy.type, strategy])
    );
  }

  createFilter(criterion: EventCriterion): CriterionFilter {
    const strategy = this.strategyMap.get(criterion.type);

    if (!strategy) {
      throw new Error(
        `No strategy found for criterion type: ${criterion.type}`
      );
    }

    return new CriterionFilterAdapter(criterion, strategy);
  }

  registerStrategy(strategy: CriterionStrategy): void {
    this.strategyMap.set(strategy.type, strategy);
  }

  hasStrategy(type: string): boolean {
    return this.strategyMap.has(type);
  }

  getSupportedTypes(): string[] {
    return Array.from(this.strategyMap.keys());
  }
}
