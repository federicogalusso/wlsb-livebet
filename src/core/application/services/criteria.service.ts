import { IEventCriterionRepository } from '../../domain/repositories/event-criterion.repository.interface';
import { EventCriterion, EventPayload } from '../../domain/value-objects/event-criterion.types';
import { CriterionStrategy } from '../strategies/criterion-strategy.interface';
import {
  CreateEventCriterionDTO,
  CreateEventCriterionUseCase,
} from '../use-cases/create-event-criterion.use-case';
import { DeleteEventCriterionUseCase } from '../use-cases/delete-event-criterion.use-case';
import {
  EvaluateEventCriteriaResult,
  EvaluateEventCriteriaUseCase,
} from '../use-cases/evaluate-event-criteria.use-case';
import { ListEventCriteriaUseCase } from '../use-cases/list-event-criteria.use-case';
import {
  UpdateEventCriterionDTO,
  UpdateEventCriterionUseCase,
} from '../use-cases/update-event-criterion.use-case';

export class CriteriaService {
  private readonly listUseCase: ListEventCriteriaUseCase;
  private readonly createUseCase: CreateEventCriterionUseCase;
  private readonly updateUseCase: UpdateEventCriterionUseCase;
  private readonly deleteUseCase: DeleteEventCriterionUseCase;
  private readonly evaluateUseCase: EvaluateEventCriteriaUseCase;

  constructor(
    repository: IEventCriterionRepository,
    strategies: CriterionStrategy[],
  ) {
    this.listUseCase = new ListEventCriteriaUseCase(repository);
    this.createUseCase = new CreateEventCriterionUseCase(repository);
    this.updateUseCase = new UpdateEventCriterionUseCase(repository);
    this.deleteUseCase = new DeleteEventCriterionUseCase(repository);
    this.evaluateUseCase = new EvaluateEventCriteriaUseCase(repository, strategies);
  }

  async list(): Promise<EventCriterion[]> {
    return this.listUseCase.execute();
  }

  async create(dto: CreateEventCriterionDTO): Promise<EventCriterion> {
    return this.createUseCase.execute(dto);
  }

  async update(id: string, dto: UpdateEventCriterionDTO): Promise<EventCriterion> {
    return this.updateUseCase.execute(id, dto);
  }

  async delete(id: string): Promise<void> {
    await this.deleteUseCase.execute(id);
  }

  async evaluate(event: EventPayload): Promise<EvaluateEventCriteriaResult> {
    return this.evaluateUseCase.execute(event);
  }
}

export type {
  CreateEventCriterionDTO,
  UpdateEventCriterionDTO,
  EvaluateEventCriteriaResult,
};
