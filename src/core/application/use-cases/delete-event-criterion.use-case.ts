import { IEventCriterionRepository } from '../../domain/repositories/event-criterion.repository.interface';

export class DeleteEventCriterionUseCase {
  constructor(private readonly repository: IEventCriterionRepository) {}

  async execute(id: string): Promise<void> {
    if (!id) {
      throw new Error('Criterion id is required');
    }

    const existing = await this.repository.findById(id);

    if (!existing) {
      throw new Error('Criterion not found');
    }

    await this.repository.delete(id);
  }
}
