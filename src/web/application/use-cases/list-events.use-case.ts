import { ICoreClient } from "../../domain/interfaces/core-client.interface";
import { EventListResponse } from "../../domain/entities/event.entity";

export class ListEventsUseCase {
  constructor(private coreClient: ICoreClient) {}

  async execute(filters?: {
    status?: string;
    league?: string;
    limit?: number;
    offset?: number;
  }): Promise<EventListResponse> {
    return await this.coreClient.getEvents(filters);
  }
}
