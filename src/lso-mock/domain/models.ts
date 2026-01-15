export type EventStatus = "upcoming" | "live" | "finished";

export interface Score {
  home: number;
  away: number;
}

export interface FootballEvent {
  eventId: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  startTime: Date;
  status: EventStatus;
  homeOdd: number;
  drawOdd: number;
  awayOdd: number;
  currentScore: Score;
  generatedAt: Date;
  lastOddsUpdate?: Date;
}

export interface Dividends {
  homeOdds: number;
  drawOdds: number;
  awayOdds: number;
}

export interface DividendUpdate extends Dividends {
  eventId: string;
  timestamp: Date;
}

export interface EventCatalogMessage {
  type: "event.catalog";
  events: FootballEvent[];
  timestamp: string;
}

export interface EventCreatedMessage {
  type: "event.created";
  event: FootballEvent & {
    dividends: Dividends;
  };
  timestamp: string;
}

export interface DividendUpdateMessage {
  type: "dividend.update";
  eventId: string;
  updates: Dividends;
  status?: EventStatus;
  timestamp: string;
}

export type LSOMessage =
  | EventCatalogMessage
  | EventCreatedMessage
  | DividendUpdateMessage;
