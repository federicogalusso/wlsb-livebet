import { IEventCriterionRepository } from '../../domain/repositories/event-criterion.repository.interface';
import { CreateEventCriterionInput, EventCriterion } from '../../domain/value-objects/event-criterion.types';

export interface CreateEventCriterionDTO extends CreateEventCriterionInput {}

export class CreateEventCriterionUseCase {
  constructor(private readonly repository: IEventCriterionRepository) {}

  async execute(data: CreateEventCriterionDTO): Promise<EventCriterion> {
    if (!data.name || !data.type) {
      throw new Error('Name and type are required');
    }

    if (typeof data.config !== 'object' || data.config === null) {
      throw new Error('Config must be an object');
    }

    return this.repository.create({
      ...data,
      isActive: data.isActive ?? true,
    });
  }
}
