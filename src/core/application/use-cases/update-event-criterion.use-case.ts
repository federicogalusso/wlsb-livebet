import { IEventCriterionRepository } from '../../domain/repositories/event-criterion.repository.interface';
import { EventCriterion, UpdateEventCriterionInput } from '../../domain/value-objects/event-criterion.types';

export interface UpdateEventCriterionDTO extends UpdateEventCriterionInput {}

export class UpdateEventCriterionUseCase {
  constructor(private readonly repository: IEventCriterionRepository) {}

  async execute(id: string, data: UpdateEventCriterionDTO): Promise<EventCriterion> {
    if (!id) {
      throw new Error('Criterion id is required');
    }

    if (!data || Object.keys(data).length === 0) {
      throw new Error('No fields provided to update');
    }

    if (data.config !== undefined && (typeof data.config !== 'object' || data.config === null)) {
      throw new Error('Config must be an object');
    }

    const updated = await this.repository.update(id, data);

    if (!updated) {
      throw new Error('Criterion not found');
    }

    return updated;
  }
}
