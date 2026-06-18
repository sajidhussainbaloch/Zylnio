import OpenAI from 'openai';
import { AIProviderBase, type ChatMessage, type ChatCompletionOptions } from './base';

export class MiniMaxProvider extends AIProviderBase {
  private client: OpenAI;

  constructor(config: { apiKey: string; model?: string }) {
    super({ ...config, model: config.model ?? 'deepseek-v4-flash-free' });
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: 'https://opencode.ai/zen/v1',
    });
  }

  get name() {
    return 'minimax';
  }

  async chat(messages: ChatMessage[], options?: ChatCompletionOptions) {
    const response = await this.client.chat.completions.create({
      model: this.config.model ?? 'deepseek-v4-flash-free',
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      stream: options?.stream ?? false,
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 4096,
    });

    if (options?.stream) {
      return response as unknown as AsyncIterable<string>;
    }

    return (response as OpenAI.Chat.Completions.ChatCompletion).choices[0]?.message?.content ?? '';
  }

  async generate(prompt: string, options?: ChatCompletionOptions) {
    const result = await this.chat([{ role: 'user', content: prompt }], { ...options, stream: false });
    return result as string;
  }

  getModelForTask(_task: 'simple' | 'complex' | 'video') {
    return this.config.model ?? 'deepseek-v4-flash-free';
  }
}
