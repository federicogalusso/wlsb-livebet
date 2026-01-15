import { EventPayload } from "../../../domain/value-objects/event-criterion.types";
import { IFilter, FilterResult } from "./filter.interface";


export interface PipelineResult {
  passed: boolean;
  totalFilters: number;
  filtersExecuted: number;
  filtersPassed: number;
  filtersFailed: number;
  results: FilterResult[];
  failedFilters?: string[];
}

export class FilterPipeline {
  private filters: IFilter[] = [];

  
  addFilter(filter: IFilter): this {
    this.filters.push(filter);
    return this;
  }

  
  addFilters(filters: IFilter[]): this {
    this.filters.push(...filters);
    return this;
  }

  
  clear(): this {
    this.filters = [];
    return this;
  }

  
  async process(
    event: EventPayload,
    earlyTermination: boolean = true
  ): Promise<PipelineResult> {
    const results: FilterResult[] = [];
    let shouldContinue = true;

    for (const filter of this.filters) {
      if (!shouldContinue) {
        break;
      }

      const result = await filter.process(event);
      results.push(result);

      if (!result.passed && earlyTermination) {
        shouldContinue = false;
      }
    }

    const filtersPassed = results.filter((r) => r.passed).length;
    const filtersFailed = results.filter((r) => !r.passed).length;
    const failedFilters = results
      .filter((r) => !r.passed)
      .map((r) => r.filterName);

    const result: PipelineResult = {
      passed: filtersFailed === 0,
      totalFilters: this.filters.length,
      filtersExecuted: results.length,
      filtersPassed,
      filtersFailed,
      results,
    };

    if (failedFilters.length > 0) {
      result.failedFilters = failedFilters;
    }

    return result;
  }

  
  getFilterCount(): number {
    return this.filters.length;
  }
}
