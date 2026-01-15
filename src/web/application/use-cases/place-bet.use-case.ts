import { ICoreClient } from "../../domain/interfaces/core-client.interface";
import {
  PlaceBetRequest,
  PlaceBetResponse,
} from "../../domain/entities/bet.entity";

export class PlaceBetUseCase {
  constructor(private coreClient: ICoreClient) {}

  async execute(
    userId: string,
    request: PlaceBetRequest
  ): Promise<PlaceBetResponse> {
    
    if (request.amount <= 0) {
      throw new Error("Bet amount must be positive");
    }

    
    const balance = await this.coreClient.getBalance(userId);

    if (balance < request.amount) {
      throw new Error("Insufficient balance");
    }

    
    return await this.coreClient.placeBet(userId, request);
  }
}
