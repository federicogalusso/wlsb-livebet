export interface LLMConfig {
  
  grokApiKey: string;
  grokApiUrl?: string;
  model: string;
  temperature: number;
  maxTokens: number;

  
  eventsPerWeek: number;

  
  enableLLMGeneration: boolean;
  useFallbackData: boolean; 
}

export class LLMConfigManager {
  private config!: LLMConfig;

  constructor() {
    this.loadFromEnv();
    this.validate();
  }

  private loadFromEnv(): void {
    this.config = {
      
      grokApiKey: process.env.GROK_API_KEY || "",
      grokApiUrl: process.env.GROK_API_URL || undefined,
      model: process.env.GROK_MODEL || "grok-beta",
      temperature: parseFloat(process.env.GROK_TEMPERATURE || "0.7"),
      maxTokens: parseInt(process.env.GROK_MAX_TOKENS || "4000"),

      
      eventsPerWeek: parseInt(process.env.EVENTS_PER_WEEK || "20"),

      
      enableLLMGeneration: process.env.ENABLE_LLM_GENERATION !== "false",
      useFallbackData: process.env.USE_FALLBACK_DATA === "true",
    };
  }

  private validate(): void {
    if (this.config.enableLLMGeneration && !this.config.grokApiKey) {
      console.warn(
        "[LLMConfig] WARNING: GROK_API_KEY is not set. " +
          "LLM generation is enabled but will fail without an API key. " +
          "Set USE_FALLBACK_DATA=true to use hardcoded events."
      );
    }

    if (this.config.temperature < 0 || this.config.temperature > 2) {
      throw new Error("GROK_TEMPERATURE must be between 0 and 2");
    }

    if (this.config.eventsPerWeek < 1 || this.config.eventsPerWeek > 100) {
      throw new Error("EVENTS_PER_WEEK must be between 1 and 100");
    }
  }

  getConfig(): LLMConfig {
    return { ...this.config };
  }

  updateConfig(updates: Partial<LLMConfig>): void {
    this.config = { ...this.config, ...updates };
    this.validate();
  }
}
