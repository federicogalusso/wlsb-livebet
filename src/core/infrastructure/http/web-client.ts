import axios, { AxiosInstance } from 'axios';

export interface WebClientConfig {
  baseURL: string;
  timeout?: number;
}

export class WebClient {
  private readonly client: AxiosInstance;

  constructor(config: WebClientConfig) {
    this.client = axios.create({
      baseURL: config.baseURL,
      timeout: config.timeout || 5000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.client.interceptors.request.use((config) => {
      console.log(`📤 Sending event to Web: ${config.method?.toUpperCase()} ${config.url}`);
      return config;
    });

    this.client.interceptors.response.use(
      (response) => {
        console.log(`✅ Web responded: ${response.status}`);
        return response;
      },
      (error) => {
        console.error(`❌ Web request failed:`, error.message);
        throw error;
      }
    );
  }

  async sendEvent(event: unknown): Promise<void> {
    try {
      await this.client.post('/api/events', event);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`Failed to send event to Web: ${error.message}`);
      }
      throw error;
    }
  }
}
