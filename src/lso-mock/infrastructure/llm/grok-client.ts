import { FootballEvent, EventStatus } from "../../domain/models";
import { randomUUID } from "crypto";
import { EventParser } from "./event-parser";
import { LLMConfig } from "../../config/llm-config";

export interface GeneratedEventData {
  homeTeam: string;
  awayTeam: string;
  championship: string;
  homeOdd: number;
  drawOdd: number;
  awayOdd: number;
  startDate: string; 
  startTime: string; 
}

export class GrokEventGenerator {
  private parser: EventParser;
  private config: LLMConfig;

  constructor(config: LLMConfig) {
    this.config = config;
    this.parser = new EventParser();
  }

  async generateWeeklyEvents(): Promise<FootballEvent[]> {
    console.log("[Grok] Starting weekly event generation...");

    try {
      const prompt = this.buildPrompt();
      const rawResponse = await this.callGrok(prompt);
      const parsedEvents = this.parser.parseResponse(rawResponse);
      const validatedEvents = this.validateAndEnrichEvents(parsedEvents);

      console.log(
        `[Grok] Successfully generated ${validatedEvents.length} events`
      );
      return validatedEvents;
    } catch (error) {
      console.error("[Grok] Error generating events:", error);
      throw new Error(
        `Event generation failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  private buildPrompt(): string {
    const now = new Date();
    const nextWeekEnd = this.getNextWeekEnd();

    const formatUruguayLocal = (date: Date): string => {
      return date.toLocaleString("en-CA", {
        timeZone: "America/Montevideo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      });
    };

    const nowUy = formatUruguayLocal(now);
    const nextWeekUy = formatUruguayLocal(nextWeekEnd);

    return `You are a sports data generator for a betting platform. Generate realistic football match events for live betting.

Requirements:
- Generate exactly ${this.config.eventsPerWeek || 20} football matches
- The platform operates in Uruguay (America/Montevideo, UTC-3). All dates and times you return must be in the local time of Uruguay.
- Current time (Uruguay local time, America/Montevideo): ${nowUy}
- Time period for match start times (Uruguay local time): from now up to ${nextWeekUy}
- At least 5 matches must already be LIVE at the current local time (their startDate/startTime should be within the last 60 minutes relative to now in Uruguay)
- The remaining matches should be UPCOMING within the next week (scheduled in local time for Uruguay)
- Include matches from major leagues: Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Champions League
- Distribute matches across different days and times (realistic scheduling)
- Use real team names from these leagues
- Generate realistic odds based on team strengths

For each match, provide:
1. homeTeam: The home team name (use real team names)
2. awayTeam: The away team name (use real team names)
3. championship: The league/competition name
4. homeOdd: Decimal odd for home win (realistic range: 1.2 - 8.0)
5. drawOdd: Decimal odd for draw (realistic range: 2.5 - 5.0)
6. awayOdd: Decimal odd for away win (realistic range: 1.2 - 8.0)
7. startDate: Match start date in ISO format (YYYY-MM-DD)
8. startTime: Match start time in HH:mm format (24-hour, use realistic match times like 15:00, 18:00, 20:45)

Rules for odds:
- Lower odds = higher probability of winning
- Odds should reflect realistic team strengths
- Strong home team vs weak away team: homeOdd ~1.5, drawOdd ~4.0, awayOdd ~6.0
- Evenly matched teams: homeOdd ~2.5, drawOdd ~3.2, awayOdd ~2.8
- Weak home team vs strong away team: homeOdd ~5.0, drawOdd ~3.8, awayOdd ~1.7
- The sum of implied probabilities (1/odd) should be approximately 1.0 to 1.1

Return ONLY a valid JSON object with an "events" array. No additional text or markdown formatting.
Format:
{
  "events": [
    {
      "homeTeam": "Manchester City",
      "awayTeam": "Liverpool",
      "championship": "Premier League",
      "homeOdd": 2.1,
      "drawOdd": 3.4,
      "awayOdd": 3.2,
      "startDate": "2025-11-20",
      "startTime": "20:00"
    }
  ]
}`;
  }

 private async callGrok(prompt: string): Promise<string> {
  console.log("[Grok] Calling Groq API...");

  const model = this.config.model || "llama-3.3-70b-versatile";

  const rawBaseUrl =
    this.config.grokApiUrl || "https://api.groq.com/openai/v1";
  const baseUrl = rawBaseUrl.replace(/\/+$/, "");

  const endpoint = `${baseUrl}/chat/completions`;

  const payload = {
    model,
    messages: [
      {
        role: "system",
        content:
          "You are a sports data generator for a betting platform. Generate realistic football match events in JSON format.",
      },
      {
        role: "user",
        content: prompt,
      },
    ],
    stream: false,
    temperature: this.config.temperature ?? 0.7,
    max_tokens: this.config.maxTokens ?? 2048,
  };

  const body = JSON.stringify(payload);

  console.log("[Grok] Endpoint:", endpoint);
  console.log("[Grok] Request body length:", body.length);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.config.grokApiKey}`,
        "Content-Type": "application/json",
      },
      body,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Grok API error (${response.status}): ${errorText}`);
    }

    const data: any = await response.json();

    let generatedText: string | undefined;
    if (data.choices?.[0]?.message?.content) {
      generatedText = data.choices[0].message.content;
    } else if (data.choices?.[0]?.text) {
      generatedText = data.choices[0].text;
    } else if (typeof data === "string") {
      generatedText = data;
    }

    if (!generatedText) {
      console.error(
        "[Grok] Unexpected response format:",
        JSON.stringify(data, null, 2)
      );
      throw new Error("Empty or unexpected response from Grok API");
    }

    console.log(
      `[Grok] Response received (${generatedText.length} characters)`
    );

    const jsonMatch = generatedText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return jsonMatch[0];
    }

    return generatedText;
  } catch (error) {
    console.error("[Grok] API call failed:", error);
    throw error;
  }
}


  private validateAndEnrichEvents(
    parsedEvents: GeneratedEventData[]
  ): FootballEvent[] {
    const now = new Date();

    return parsedEvents.map((eventData) => {
      const eventId = this.generateEventId();

      const startDate = new Date(
        `${eventData.startDate}T${eventData.startTime}`
      );

      this.validateOdds(eventData);

      let status: EventStatus = "upcoming";
      const matchEndTime = new Date(startDate.getTime() + 120 * 60 * 1000);

      if (now >= startDate && now < matchEndTime) {
        status = "live";
      } else if (now >= matchEndTime) {
        status = "finished";
      }

      const event: FootballEvent = {
        eventId: eventId,
        homeTeam: eventData.homeTeam.trim(),
        awayTeam: eventData.awayTeam.trim(),
        league: eventData.championship.trim(),
        homeOdd: this.roundOdd(eventData.homeOdd),
        drawOdd: this.roundOdd(eventData.drawOdd),
        awayOdd: this.roundOdd(eventData.awayOdd),
        startTime: startDate,
        status,
        currentScore: {
          home: 0,
          away: 0,
        },
        generatedAt: new Date(),
      };

      return event;
    });
  }

  private generateEventId(): string {
    return randomUUID();
  }

  private validateOdds(eventData: GeneratedEventData): void {
    const { homeOdd, drawOdd, awayOdd } = eventData;

    if (homeOdd < 1.1 || homeOdd > 20.0) {
      throw new Error(
        `Invalid homeOdd: ${homeOdd} for ${eventData.homeTeam} vs ${eventData.awayTeam}`
      );
    }
    if (drawOdd < 2.0 || drawOdd > 10.0) {
      throw new Error(
        `Invalid drawOdd: ${drawOdd} for ${eventData.homeTeam} vs ${eventData.awayTeam}`
      );
    }
    if (awayOdd < 1.1 || awayOdd > 20.0) {
      throw new Error(
        `Invalid awayOdd: ${awayOdd} for ${eventData.homeTeam} vs ${eventData.awayTeam}`
      );
    }

    const impliedProbSum = 1 / homeOdd + 1 / drawOdd + 1 / awayOdd;
    if (impliedProbSum < 0.95 || impliedProbSum > 1.15) {
      console.warn(
        `[Grok] Unusual implied probability sum: ${impliedProbSum.toFixed(
          3
        )} for ` + `${eventData.homeTeam} vs ${eventData.awayTeam}`
      );
    }
  }

  private roundOdd(odd: number): number {
    return Math.round(odd * 100) / 100;
  }

  private getNextWeekStart(): Date {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const daysUntilMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;

    const nextMonday = new Date(now);
    nextMonday.setDate(now.getDate() + daysUntilMonday);
    nextMonday.setHours(0, 0, 0, 0);

    return nextMonday;
  }

  private getNextWeekEnd(): Date {
    const nextMonday = this.getNextWeekStart();
    const nextSunday = new Date(nextMonday);
    nextSunday.setDate(nextMonday.getDate() + 6);
    nextSunday.setHours(23, 59, 59, 999);

    return nextSunday;
  }

  private getWeekNumber(date: Date): number {
    const d = new Date(
      Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
    );
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  }
}
