import { CriterionStrategy } from "./criterion-strategy.interface";
import { EventPayload } from "../../domain/value-objects/event-criterion.types";


export class LeagueFilterStrategy implements CriterionStrategy {
  readonly type = "league";

  evaluate(event: EventPayload, config: any): boolean {
    const league = event.league as string;

    if (!league) {
      
      return true; 
    }

    
    if (config.league && !config.allowedLeagues && !config.blockedLeagues) {
      
      const targetLeague = config.league as string;
      const matches = league.toLowerCase().includes(targetLeague.toLowerCase());
      return !matches; 
    }

    
    const mode = config.mode || "whitelist";
    const allowedLeagues = config.allowedLeagues || [];
    const blockedLeagues = config.blockedLeagues || [];

    
    if (mode === "whitelist" && allowedLeagues.length === 0) {
      return false; 
    }

    if (mode === "whitelist") {
      
      const isAllowed = allowedLeagues.some((allowed: string) =>
        league.toLowerCase().includes(allowed.toLowerCase())
      );
      return !isAllowed; 
    } else {
      
      const isBlocked = blockedLeagues.some((blocked: string) =>
        league.toLowerCase().includes(blocked.toLowerCase())
      );
      return isBlocked; 
    }
  }
}
