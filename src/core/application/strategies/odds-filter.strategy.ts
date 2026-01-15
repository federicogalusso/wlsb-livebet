import { CriterionStrategy } from "./criterion-strategy.interface";
import { EventPayload } from "../../domain/value-objects/event-criterion.types";


export class OddsFilterStrategy implements CriterionStrategy {
  readonly type = "odds";

  evaluate(event: EventPayload, config: any): boolean {
    const minOdds = config.minOdds ?? 0;
    const maxOdds = config.maxOdds ?? Infinity;
    const target = config.target || "any";

    const homeOdds = (event.homeOdds as number) ?? 0;
    const drawOdds = (event.drawOdds as number) ?? 0;
    const awayOdds = (event.awayOdds as number) ?? 0;

    const odds = {
      home: homeOdds,
      draw: drawOdds,
      away: awayOdds,
      any: [homeOdds, drawOdds, awayOdds],
      all: [homeOdds, drawOdds, awayOdds],
    };

    switch (target) {
      case "home":
        return this.isOutOfRange(homeOdds, minOdds, maxOdds);

      case "draw":
        return this.isOutOfRange(drawOdds, minOdds, maxOdds);

      case "away":
        return this.isOutOfRange(awayOdds, minOdds, maxOdds);

      case "any":
        
        return odds.any.some((odd) => this.isOutOfRange(odd, minOdds, maxOdds));

      case "all":
        
        return odds.all.every((odd) =>
          this.isOutOfRange(odd, minOdds, maxOdds)
        );

      default:
        console.warn(`Unknown odds target: ${target}, defaulting to 'any'`);
        return odds.any.some((odd) => this.isOutOfRange(odd, minOdds, maxOdds));
    }
  }

  private isOutOfRange(value: number, min: number, max: number): boolean {
    return value < min || value > max;
  }
}
