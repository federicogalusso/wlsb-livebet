import { GeneratedEventData } from "./grok-client";

export class EventParser {
  parseResponse(rawResponse: string): GeneratedEventData[] {
    try {
      let parsed = JSON.parse(rawResponse);

      if (parsed.events && Array.isArray(parsed.events)) {
        parsed = parsed.events;
      } else if (parsed.matches && Array.isArray(parsed.matches)) {
        parsed = parsed.matches;
      } else if (!Array.isArray(parsed)) {
        parsed = [parsed];
      }

      if (!Array.isArray(parsed)) {
        throw new Error("Response is not an array");
      }

      const events = parsed.map((event, index) => {
        return this.validateEventStructure(event, index);
      });

      return events;
    } catch (error) {
      console.error("[EventParser] Failed to parse LLM response:", error);
      console.error(
        "[EventParser] Raw response:",
        rawResponse.substring(0, 500)
      );
      throw new Error(
        `JSON parsing failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  private validateEventStructure(
    event: any,
    index: number
  ): GeneratedEventData {
    const requiredFields = [
      "homeTeam",
      "awayTeam",
      "championship",
      "homeOdd",
      "drawOdd",
      "awayOdd",
      "startDate",
      "startTime",
    ];

    for (const field of requiredFields) {
      if (!(field in event)) {
        throw new Error(`Event ${index} missing required field: ${field}`);
      }
    }

    if (
      typeof event.homeTeam !== "string" ||
      event.homeTeam.trim().length === 0
    ) {
      throw new Error(`Event ${index} has invalid homeTeam`);
    }
    if (
      typeof event.awayTeam !== "string" ||
      event.awayTeam.trim().length === 0
    ) {
      throw new Error(`Event ${index} has invalid awayTeam`);
    }
    if (
      typeof event.championship !== "string" ||
      event.championship.trim().length === 0
    ) {
      throw new Error(`Event ${index} has invalid championship`);
    }

    const homeOdd = parseFloat(event.homeOdd);
    const drawOdd = parseFloat(event.drawOdd);
    const awayOdd = parseFloat(event.awayOdd);

    if (isNaN(homeOdd) || isNaN(drawOdd) || isNaN(awayOdd)) {
      throw new Error(`Event ${index} has invalid odds`);
    }

    if (!this.isValidDate(event.startDate)) {
      throw new Error(
        `Event ${index} has invalid startDate: ${event.startDate}`
      );
    }

    if (!this.isValidTime(event.startTime)) {
      throw new Error(
        `Event ${index} has invalid startTime: ${event.startTime}`
      );
    }

    return {
      homeTeam: event.homeTeam,
      awayTeam: event.awayTeam,
      championship: event.championship,
      homeOdd: homeOdd,
      drawOdd: drawOdd,
      awayOdd: awayOdd,
      startDate: event.startDate,
      startTime: event.startTime,
    };
  }

  private isValidDate(dateString: string): boolean {
    const regex = /^\d{4}-\d{2}-\d{2}$/;
    if (!regex.test(dateString)) {
      return false;
    }

    const date = new Date(dateString);
    return !isNaN(date.getTime());
  }

  private isValidTime(timeString: string): boolean {
    const regex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
    return regex.test(timeString);
  }
}
