import { IEventCriterionRepository } from "../../domain/repositories/event-criterion.repository.interface";
import { EventPayload } from "../../domain/value-objects/event-criterion.types";
import { CriterionStrategy } from "../strategies/criterion-strategy.interface";
import { FilterPipeline } from "../engines/pipes-and-filters/filter-pipeline";
import { CriterionFilter } from "../engines/pipes-and-filters/criterion-filter";

export interface CriterionEvaluationResult {
  criterionId: string;
  criterionName: string;
  criterionType: string;
  passed: boolean;
}

export interface EvaluateEventCriteriaResult {
  isValid: boolean;
  total: number;
  passed: number;
  failed: number;
  results: CriterionEvaluationResult[];
}


export class EvaluateEventCriteriaUseCase {
  private readonly strategyMap: Map<string, CriterionStrategy>;

  constructor(
    private readonly repository: IEventCriterionRepository,
    strategies: CriterionStrategy[]
  ) {
    this.strategyMap = new Map();
    for (const strategy of strategies) {
      this.strategyMap.set(strategy.type, strategy);
      if (strategy.type === "string_inclusion") {
        this.strategyMap.set("string", strategy);
      }
    }
  }

  async execute(event: EventPayload): Promise<EvaluateEventCriteriaResult> {
    const criteria = await this.repository.findActive();

    if (criteria.length === 0) {
      return {
        isValid: true,
        total: 0,
        passed: 0,
        failed: 0,
        results: [],
      };
    }

    
    const pipeline = new FilterPipeline();

    for (const criterion of criteria) {
      const strategy = this.strategyMap.get(criterion.type);

      if (!strategy) {
        console.warn(
          `⚠️ Warning: Strategy not found for criterion type "${criterion.type}". Skipping criterion "${criterion.name}"`
        );
        continue;
      }

      
      const filter = new CriterionFilter(criterion, strategy);
      pipeline.addFilter(filter);
    }

    
    const pipelineResult = await pipeline.process(event, true);

    
    const results: CriterionEvaluationResult[] = pipelineResult.results.map(
      (r) => ({
        criterionId: r.filterId,
        criterionName: r.filterName,
        criterionType: "unknown", 
        passed: r.passed,
      })
    );

    return {
      isValid: pipelineResult.passed,
      total: pipelineResult.totalFilters,
      passed: pipelineResult.filtersPassed,
      failed: pipelineResult.filtersFailed,
      results,
    };
  }
}
