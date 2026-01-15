import { schedule } from "node-cron";
import express from "express";
import { config } from "./config/config";
import { LLMConfigManager } from "./config/llm-config";
import { SimulationConfigManager } from "./config/simulation-config";
import { RabbitMQClient } from "./infrastructure/messaging/rabbitmq-client";
import { EventPublisher } from "./application/event-publisher";
import { GrokEventGenerator } from "./infrastructure/llm/grok-client";
import { MatchSimulator } from "./application/match-simulator";

const llmConfig = new LLMConfigManager();
const simulationConfig = new SimulationConfigManager();

let rabbitmqClient: RabbitMQClient;
let eventPublisher: EventPublisher;
let eventGenerator: GrokEventGenerator;
let matchSimulator: MatchSimulator;

async function main() {
  console.log("========================================");
  console.log("=== LSO Mock Platform Starting... ===");
  console.log("========================================");
  console.log(`Environment: ${config.environment}`);
  console.log(`RabbitMQ Exchange: ${config.rabbitmq.exchange}`);
  console.log("========================================\n");

  rabbitmqClient = new RabbitMQClient(config);
  try {
    await rabbitmqClient.connect();
    console.log("[App] Successfully connected to RabbitMQ\n");
  } catch (error) {
    console.error("[App] Failed to connect to RabbitMQ:", error);
    process.exit(1);
  }

  eventPublisher = new EventPublisher(rabbitmqClient);
  matchSimulator = new MatchSimulator(simulationConfig);

  const llmConfigData = llmConfig.getConfig();

  console.log("========================================");
  console.log("Configuration:");
  console.log(
    `LLM Generation: ${
      llmConfigData.enableLLMGeneration ? "ENABLED" : "DISABLED"
    }`
  );
  if (llmConfigData.enableLLMGeneration) {
    console.log(`Model: ${llmConfigData.model}`);
    console.log(`Events per week: ${llmConfigData.eventsPerWeek}`);
    console.log(
      `API Key: ${
        llmConfigData.grokApiKey
          ? "***" + llmConfigData.grokApiKey.slice(-4)
          : "NOT SET"
      }`
    );
  }
  console.log(
    `Fallback data: ${llmConfigData.useFallbackData ? "ENABLED" : "DISABLED"}`
  );

  const simConfig = simulationConfig.getConfig();
  console.log(`\nSimulation Probabilities:`);
  console.log(
    `  Home Goal: ${(simConfig.homeGoalProbability * 100).toFixed(1)}%`
  );
  console.log(
    `  Away Goal: ${(simConfig.awayGoalProbability * 100).toFixed(1)}%`
  );
  console.log(`  No Goal: ${(simConfig.noGoalProbability * 100).toFixed(1)}%`);
  console.log("========================================\n");

  if (llmConfigData.enableLLMGeneration && llmConfigData.grokApiKey) {
    eventGenerator = new GrokEventGenerator(llmConfigData);
  }

  schedule("0 0 * * 1", async () => {
    await generateWeeklyEvents();
  });

  startDividendUpdateCycle();

  console.log("\n========================================");
  console.log("Schedulers configured:");
  console.log("- Weekly event generation: Every Monday at 00:00");
  console.log("- Dividend updates: Every 1 minute");
  console.log("========================================");
  console.log("LSO Mock Platform Ready");
  console.log("========================================\n");

  const app = express();
  app.use(express.json());

  const httpPort = parseInt(process.env.LSO_PORT || "3005", 10);

  app.post("/events/regenerate", async (_req, res) => {
    try {
      await generateWeeklyEvents();
      res.status(202).json({
        success: true,
        message: "Weekly events regeneration triggered",
      });
    } catch (error) {
      console.error(
        "[HTTP] Error triggering weekly event generation:",
        error
      );
      res.status(500).json({
        success: false,
        error: "Failed to regenerate events",
      });
    }
  });

  app.get("/events", (_req, res) => {
    try {
      const events = eventPublisher.getAllEvents();
      res.status(200).json({
        success: true,
        data: events,
        total: events.length,
      });
    } catch (error) {
      console.error("[HTTP] Error listing LSO events:", error);
      res.status(500).json({
        success: false,
        error: "Failed to list events",
      });
    }
  });

  app.post("/events/:eventId/start", (req, res) => {
    try {
      const { eventId } = req.params;
      if (!eventId) {
        res.status(400).json({
          success: false,
          error: "eventId is required",
        });
        return;
      }

      const result = eventPublisher.forceStartEvent(eventId);
      if (!result) {
        res.status(404).json({
          success: false,
          error: "Event not found in LSO catalog",
        });
        return;
      }

      if (!result.started) {
        res.status(400).json({
          success: false,
          error: result.error || "Event could not be started",
          data: result.event,
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: `Event ${eventId} manually started`,
        data: result.event,
      });
    } catch (error) {
      console.error("[HTTP] Error manually starting event:", error);
      res.status(500).json({
        success: false,
        error: "Failed to start event manually",
      });
    }
  });

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.listen(httpPort, () => {
    console.log(
      `[HTTP] LSO Mock API listening on port ${httpPort} (POST /events/regenerate)`
    );
  });

  process.on("SIGINT", async () => {
    console.log("\n[App] Shutting down gracefully...");
    await rabbitmqClient.close();
    console.log("[App] Shutdown complete");
    process.exit(0);
  });

  process.on("SIGTERM", async () => {
    console.log("\n[App] Shutting down gracefully...");
    await rabbitmqClient.close();
    console.log("[App] Shutdown complete");
    process.exit(0);
  });
}

async function generateWeeklyEvents(): Promise<void> {
  console.log("========================================");
  console.log("[Weekly Generation] Starting weekly event generation...");
  console.log("========================================");

  try {
    const llmConfigData = llmConfig.getConfig();
    let weeklyEvents: any[] = [];

    if (llmConfigData.enableLLMGeneration && eventGenerator) {
      try {
        weeklyEvents = await eventGenerator.generateWeeklyEvents();
        console.log(
          `[Weekly Generation] Generated ${weeklyEvents.length} events using Grok`
        );
      } catch (error) {
        console.error("[Weekly Generation] Grok generation failed:", error);
        weeklyEvents = [];
      }
    } else {
      console.log("[Weekly Generation] LLM generation is disabled");
      weeklyEvents = [];
    }

    eventPublisher.clearCatalog();
    await eventPublisher.publishInitialEvents(weeklyEvents || []);

    const stats = eventPublisher.getStats();
    console.log(`[Weekly Generation] Current stats: ${JSON.stringify(stats)}`);
    console.log(
      "[Weekly Generation] Weekly event generation completed successfully"
    );
  } catch (error) {
    console.error(
      "[Weekly Generation] Error in weekly event generation:",
      error
    );
  }

  console.log("========================================\n");
}

function startDividendUpdateCycle(): void {
  setInterval(async () => {
    const startTime = Date.now();

    try {
      const liveEvents = eventPublisher.getLiveEvents();

      if (liveEvents.length === 0) {
        console.log("[Dividends] No live events at the moment");
        return;
      }

      console.log(`[Dividends] Processing ${liveEvents.length} live events...`);

      for (const event of liveEvents) {
        try {
          const goalEvent = matchSimulator.simulateMinuteInterval();

          event.currentScore = matchSimulator.updateScore(
            event.currentScore,
            goalEvent
          );

          const newOdds = matchSimulator.calculateNewOdds(
            {
              homeOdds: event.homeOdd,
              drawOdds: event.drawOdd,
              awayOdds: event.awayOdd,
            },
            event.currentScore,
            goalEvent
          );

          await eventPublisher.publishDividendUpdate(event.eventId, newOdds);

          const goalInfo =
            goalEvent.type === "HOME_GOAL"
              ? "⚽ HOME GOAL!"
              : goalEvent.type === "AWAY_GOAL"
              ? "⚽ AWAY GOAL!"
              : "No goal";

          console.log(
            `[Dividends] ${event.homeTeam} ${event.currentScore.home}-${event.currentScore.away} ${event.awayTeam} | ` +
              `${goalInfo} | Odds: ${newOdds.homeOdds.toFixed(
                2
              )} / ${newOdds.drawOdds.toFixed(2)} / ${newOdds.awayOdds.toFixed(
                2
              )}`
          );
        } catch (error) {
          console.error(
            `[Dividends] Error updating dividends for event ${event.eventId}:`,
            error
          );
        }
      }

      const duration = Date.now() - startTime;
      console.log(`[Dividends] Cycle completed in ${duration}ms\n`);
    } catch (error) {
      console.error("[Dividends] Error in dividend update cycle:", error);
    }
  }, 60000);
}

main().catch((error) => {
  console.error("[App] Fatal error:", error);
  process.exit(1);
});
