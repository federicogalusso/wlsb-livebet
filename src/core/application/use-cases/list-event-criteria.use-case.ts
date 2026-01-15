import { IEventCriterionRepository } from '../../domain/repositories/event-criterion.repository.interface';
import { EventCriterion } from '../../domain/value-objects/event-criterion.types';

export class ListEventCriteriaUseCase {
  constructor(private readonly repository: IEventCriterionRepository) {}

  async execute(): Promise<EventCriterion[]> {
    return this.repository.findAll();
  }
}
