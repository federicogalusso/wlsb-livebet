import {
  EventPayload,
  EventCriterion,
} from "../../../domain/value-objects/event-criterion.types";
import { CriterionStrategy } from "../../strategies/criterion-strategy.interface";
import { IFilter, FilterResult } from "./filter.interface";


export class CriterionFilter implements IFilter {
  readonly id: string;
  readonly name: string;

  constructor(
    private readonly criterion: EventCriterion,
    private readonly strategy: CriterionStrategy
  ) {
    this.id = criterion.id;
    this.name = criterion.name || criterion.id;
  }

  async process(event: EventPayload): Promise<FilterResult> {
    try {
      const config = this.criterion.config ?? {};
      const matchesRejectionCriteria = this.strategy.evaluate(event, config);

      
      
      
      const passed = !matchesRejectionCriteria;

      if (passed) {
        return {
          passed,
          filterId: this.id,
          filterName: this.name,
        };
      }

      return {
        passed,
        filterId: this.id,
        filterName: this.name,
        reason: `Failed criterion: ${this.name}`,
      };
    } catch (error) {
      console.error(`Error in filter ${this.name}:`, error);
      return {
        passed: false,
        filterId: this.id,
        filterName: this.name,
        reason: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }
}
