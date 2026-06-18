export interface AIProviderConfig {
  apiKey: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatCompletionOptions {
  stream?: boolean;
  temperature?: number;
  maxTokens?: number;
}

export abstract class AIProviderBase {
  protected config: AIProviderConfig;

  constructor(config: AIProviderConfig) {
    this.config = config;
  }

  abstract get name(): string;

  abstract chat(
    messages: ChatMessage[],
    options?: ChatCompletionOptions,
  ): Promise<AsyncIterable<string> | string>;

  abstract generate(prompt: string, options?: ChatCompletionOptions): Promise<string>;

  abstract getModelForTask(task: 'simple' | 'complex' | 'video'): string;
}
