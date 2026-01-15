import { IEventCriterionRepository } from "../../domain/repositories/event-criterion.repository.interface";
import {
  EventCriterion,
  EventPayload,
  CreateEventCriterionInput,
  UpdateEventCriterionInput,
  CriterionDefinition,
} from "../../domain/value-objects/event-criterion.types";
import { CriteriaEngine } from "../engines/criteria-engine";
import { CriterionFilterFactory } from "../engines/criterion-filter.factory";
import { PipelineResult } from "../engines/criteria-engine.interface";
import { CriterionStrategy } from "../strategies/criterion-strategy.interface";

export interface EvaluationResult {
  eventAccepted: boolean;
  eventRejected: boolean;
  matchedCriteria: string[];
  rejectedBy?: string | undefined;
}

export class CriteriaEngineService {
  private engine: CriteriaEngine;
  private filterFactory: CriterionFilterFactory;

  constructor(
    private readonly repository: IEventCriterionRepository,
    strategies: CriterionStrategy[]
  ) {
    this.filterFactory = new CriterionFilterFactory(strategies);
    this.engine = new CriteriaEngine(repository, this.filterFactory);
  }

  async evaluate(event: EventPayload): Promise<EvaluationResult> {
    this.validateEventPayload(event);

    const result: PipelineResult = await this.engine.evaluate(event);

    return this.mapToEvaluationResult(result);
  }

  async list(): Promise<EventCriterion[]> {
    return this.repository.findAll();
  }

  async listActive(): Promise<EventCriterion[]> {
    return this.repository.findActive();
  }

  async getById(id: string): Promise<EventCriterion | null> {
    if (!id || id.trim().length === 0) {
      throw new Error("Criterion ID is required");
    }
    return this.repository.findById(id);
  }

  async create(input: CreateEventCriterionInput): Promise<EventCriterion> {
    this.validateCreateInput(input);
    return this.repository.create(input);
  }

  async update(
    id: string,
    input: UpdateEventCriterionInput
  ): Promise<EventCriterion> {
    if (!id || id.trim().length === 0) {
      throw new Error("Criterion ID is required");
    }

    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new Error("Criterion not found");
    }

    this.validateUpdateInput(input);

    const updated = await this.repository.update(id, input);
    if (!updated) {
      throw new Error("Failed to update criterion");
    }

    return updated;
  }

  async delete(id: string): Promise<void> {
    if (!id || id.trim().length === 0) {
      throw new Error("Criterion ID is required");
    }

    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new Error("Criterion not found");
    }

    await this.repository.delete(id);
  }

  getSupportedTypes(): string[] {
    return this.filterFactory.getSupportedTypes();
  }

  getCriterionDefinitions(): CriterionDefinition[] {
    return [
      {
        type: "numeric",
        description: "Compares a numeric field against a threshold",
        requiredFields: ["path", "comparison", "threshold"],
        exampleConfig: {
          path: "odds.home",
          comparison: "GREATER_THAN",
          threshold: 5.0,
          priority: 1,
        },
      },
      {
        type: "string",
        description:
          "Checks if a string field contains any of the specified values",
        requiredFields: ["path", "values"],
        exampleConfig: {
          path: "league",
          values: ["Champions League", "Europa League"],
          caseSensitive: false,
          priority: 2,
        },
      },
      {
        type: "boolean",
        description: "Matches a boolean field against an expected value",
        requiredFields: ["path", "expectedValue"],
        exampleConfig: {
          path: "isHighRisk",
          expectedValue: true,
          priority: 3,
        },
      },
    ];
  }

  private validateEventPayload(event: EventPayload): void {
    if (!event || typeof event !== "object") {
      throw new Error("Event payload must be a valid object");
    }
  }

  private validateCreateInput(input: CreateEventCriterionInput): void {
    if (!input.name || input.name.trim().length === 0) {
      throw new Error("Criterion name is required");
    }

    if (!input.type || input.type.trim().length === 0) {
      throw new Error("Criterion type is required");
    }

    if (!this.filterFactory.hasStrategy(input.type)) {
      throw new Error(
        `Unsupported criterion type: ${
          input.type
        }. Supported types: ${this.getSupportedTypes().join(", ")}`
      );
    }

    if (!input.config || typeof input.config !== "object") {
      throw new Error("Criterion config must be a valid object");
    }
  }

  private validateUpdateInput(input: UpdateEventCriterionInput): void {
    if (input.name !== undefined && input.name.trim().length === 0) {
      throw new Error("Criterion name cannot be empty");
    }

    if (input.type !== undefined) {
      if (input.type.trim().length === 0) {
        throw new Error("Criterion type cannot be empty");
      }

      if (!this.filterFactory.hasStrategy(input.type)) {
        throw new Error(
          `Unsupported criterion type: ${
            input.type
          }. Supported types: ${this.getSupportedTypes().join(", ")}`
        );
      }
    }

    if (input.config !== undefined && typeof input.config !== "object") {
      throw new Error("Criterion config must be a valid object");
    }
  }

  private mapToEvaluationResult(
    pipelineResult: PipelineResult
  ): EvaluationResult {
    const matchedCriteria = pipelineResult.filterResults
      .filter((r) => !r.passed)
      .map((r) => r.filterName);

    return {
      eventAccepted: pipelineResult.accepted,
      eventRejected: !pipelineResult.accepted,
      matchedCriteria,
      rejectedBy: pipelineResult.rejectedBy,
    };
  }
}
