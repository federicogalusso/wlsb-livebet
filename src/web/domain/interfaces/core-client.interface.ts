import { Event, EventListResponse } from "../entities/event.entity";
import { Bet, PlaceBetRequest, PlaceBetResponse } from "../entities/bet.entity";


export interface ICoreClient {
  
  getEvents(filters?: {
    status?: string;
    league?: string;
    limit?: number;
    offset?: number;
    page?: number;
    pageSize?: number;
  }): Promise<EventListResponse>;

  
  getEvent(eventId: string): Promise<Event>;

  
  placeBet(userId: string, request: PlaceBetRequest): Promise<PlaceBetResponse>;

  getBetById(betId: string): Promise<Bet | null>;

  
  getUserBets(
    userId: string,
    filters?: {
      status?: string;
      limit?: number;
      offset?: number;
    }
  ): Promise<Bet[]>;

  
  getBalance(userId: string): Promise<number>;

  
  updateBalance(userId: string, amount: number): Promise<number>;
}
