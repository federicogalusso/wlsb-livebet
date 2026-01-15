export type EventStatus = "upcoming" | "live" | "finished" | "cancelled";

export interface Event {
  id: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  status: EventStatus;
  startTime: Date;
  homeOdds?: number;
  drawOdds?: number;
  awayOdds?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface LiveEvent extends Event {
  status: "live";
  homeOdds: number;
  drawOdds: number;
  awayOdds: number;
}

export interface UpcomingEvent extends Event {
  status: "upcoming";
}
