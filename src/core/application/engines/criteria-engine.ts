import {
  CriterionFilter,
  FilterResult,
  PipelineResult,
  ICriteriaEngine,
} from "./criteria-engine.interface";
import {
  EventPayload,
  EventCriterion,
} from "../../domain/value-objects/event-criterion.types";
import { IEventCriterionRepository } from "../../domain/repositories/event-criterion.repository.interface";
import { CriterionFilterFactory } from "./criterion-filter.factory";

export class CriteriaEngine implements ICriteriaEngine {
  private filters: Map<string, CriterionFilter> = new Map();

  constructor(
    private readonly repository: IEventCriterionRepository,
    private readonly filterFactory: CriterionFilterFactory
  ) {}

  async evaluate(event: EventPayload): Promise<PipelineResult> {
    await this.loadFiltersFromRepository();

    const activeFilters = this.getActiveFilters();

    if (activeFilters.length === 0) {
      return this.createEmptyResult();
    }

    const sortedFilters = this.sortFiltersByPriority(activeFilters);
    const filterResults: FilterResult[] = [];

    for (const filter of sortedFilters) {
      const result = filter.apply(event);
      filterResults.push(result);

      if (!result.passed) {
        return this.createRejectedResult(filterResults, filter.name);
      }
    }

    return this.createAcceptedResult(filterResults);
  }

  registerFilter(filter: CriterionFilter): void {
    this.filters.set(filter.id, filter);
  }

  unregisterFilter(filterId: string): void {
    this.filters.delete(filterId);
  }

  getActiveFilters(): CriterionFilter[] {
    return Array.from(this.filters.values()).filter(
      (filter) => filter.isActive
    );
  }

  private async loadFiltersFromRepository(): Promise<void> {
    const criteria = await this.repository.findActive();
    this.filters.clear();

    for (const criterion of criteria) {
      try {
        const filter = this.filterFactory.createFilter(criterion);
        this.registerFilter(filter);
      } catch (error) {
        
        continue;
      }
    }
  }

  private sortFiltersByPriority(filters: CriterionFilter[]): CriterionFilter[] {
    return [...filters].sort((a, b) => b.priority - a.priority);
  }

  private createEmptyResult(): PipelineResult {
    return {
      accepted: true,
      totalFilters: 0,
      passedFilters: 0,
      failedFilters: 0,
      filterResults: [],
    };
  }

  private createAcceptedResult(filterResults: FilterResult[]): PipelineResult {
    return {
      accepted: true,
      totalFilters: filterResults.length,
      passedFilters: filterResults.length,
      failedFilters: 0,
      filterResults,
    };
  }

  private createRejectedResult(
    filterResults: FilterResult[],
    rejectedBy: string
  ): PipelineResult {
    const passed = filterResults.filter((r) => r.passed).length;
    const failed = filterResults.filter((r) => !r.passed).length;

    return {
      accepted: false,
      totalFilters: filterResults.length,
      passedFilters: passed,
      failedFilters: failed,
      filterResults,
      rejectedBy,
    };
  }
}
