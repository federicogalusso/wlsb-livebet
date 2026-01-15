import axios, { AxiosInstance, AxiosResponse, AxiosError } from "axios";
import { config } from "../../config/env";
import { ICoreClient } from "../../domain/interfaces/core-client.interface";
import { Event, EventListResponse } from "../../domain/entities/event.entity";
import {
  Bet,
  PlaceBetRequest,
  PlaceBetResponse,
} from "../../domain/entities/bet.entity";


export class CoreHttpClient implements ICoreClient {
  private client: AxiosInstance;

  constructor(baseUrl: string) {
    this.client = axios.create({
      baseURL: baseUrl,
      headers: {
        "Content-Type": "application/json",
        "x-service-token":
          config.security.proxyServiceToken || config.security.serviceToken,
      },
    });

    this.client.interceptors.response.use(
      (response: AxiosResponse) => response,
      (error: AxiosError) => {
        if (error.response) {
          const data = error.response.data as any;
          const coreMessage = data?.message || data?.error || error.message;
          throw new Error(
            `Core API error: ${error.response.status} - ${coreMessage}`
          );
        } else if (error.request) {
          throw new Error("Core service is unavailable");
        } else {
          throw new Error(`Request setup error: ${error.message}`);
        }
      }
    );
  }

  async getEvents(filters?: {
    status?: string;
    league?: string;
    limit?: number;
    offset?: number;
    page?: number;
    pageSize?: number;
  }): Promise<EventListResponse> {
    const response = await this.client.get<{
      success: boolean;
      data: Event[];
      total: number;
      pagination?: {
        page: number;
        pageSize: number;
        totalPages: number;
        offset: number;
      };
    }>("/api/events", {
      params: filters,
    });

    const body = response.data;
    const paginationCandidate = body.pagination;

    const pagination =
      paginationCandidate &&
      typeof paginationCandidate.page === "number" &&
      typeof paginationCandidate.pageSize === "number" &&
      typeof paginationCandidate.totalPages === "number" &&
      typeof paginationCandidate.offset === "number"
        ? {
            page: paginationCandidate.page,
            pageSize: paginationCandidate.pageSize,
            totalPages: paginationCandidate.totalPages,
            offset: paginationCandidate.offset,
          }
        : undefined;

    const result: EventListResponse = {
      events: Array.isArray(body.data) ? body.data : [],
      total:
        typeof body.total === "number"
          ? body.total
          : Array.isArray(body.data)
          ? body.data.length
          : 0,
    };

    if (pagination) {
      result.pagination = pagination;
    }

    return result;
  }

  async getEvent(eventId: string): Promise<Event> {
    const response = await this.client.get<{
      success: boolean;
      data: Event;
    }>(`/api/events/${eventId}`);
    return response.data.data;
  }

  async placeBet(
    userId: string,
    request: PlaceBetRequest
  ): Promise<PlaceBetResponse> {
    const response = await this.client.post<{ success: boolean; data: any }>(
      `/api/bets`,
      {
        ...request,
        userId,
      }
    );
    return response.data.data;
  }

  async getUserBets(
    userId: string,
    filters?: {
      status?: string;
      limit?: number;
      offset?: number;
    }
  ): Promise<Bet[]> {
    const response = await this.client.get<{
      success: boolean;
      data: { bets: Bet[] };
    }>(`/api/bets/user/${userId}`, { params: filters });
    return response.data.data.bets;
  }

  async getBetById(betId: string): Promise<Bet | null> {
    try {
      const response = await this.client.get<{
        success: boolean;
        data: Bet;
      }>(`/api/bets/${betId}`);
      return response.data.data;
    } catch (error: any) {
      if (error?.response?.status === 404) {
        return null;
      }
      throw error;
    }
  }

  async getBalance(userId: string): Promise<number> {
    const response = await this.client.get<{
      success: boolean;
      data: { balance: number };
    }>(`/api/balance/${userId}`);
    return response.data.data.balance;
  }

  async updateBalance(userId: string, amount: number): Promise<number> {
    const response = await this.client.post<{
      success: boolean;
      data: { balance: number };
    }>(`/api/balance/${userId}/add`, { amount });
    return response.data.data.balance;
  }
}
