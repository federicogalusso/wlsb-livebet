export interface Event {
  id: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  startTime: Date;
  status: "upcoming" | "live" | "finished" | "cancelled";
  homeOdds: number;
  drawOdds: number;
  awayOdds: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface EventListResponse {
  events: Event[];
  total: number;
  pagination?: {
    page: number;
    pageSize: number;
    totalPages: number;
    offset: number;
  };
}
