import { AIProviderBase, type ChatMessage, type ChatCompletionOptions } from './providers/base';
import { MiniMaxProvider } from './providers/minimax';
import { keyPool, loadEnvKeys } from './keypool';

export type TaskType = 'simple' | 'complex' | 'video';

export class AIRouter {
  private initPromise: Promise<void>;

  constructor() {
    this.initPromise = this.initialize();
  }

  private async initialize(): Promise<void> {
    const minimaxKeys = loadEnvKeys('MINIMAX_API_KEY');
    keyPool.addKeys(minimaxKeys, 'minimax');

    if (keyPool.getKeyCount() === 0) {
      throw new Error(
        'No MiniMax API key configured. Set MINIMAX_API_KEY in your environment.',
      );
    }
  }

  private isRateLimit(err: any): boolean {
    return (
      err?.status === 429 ||
      err?.message?.includes('429') ||
      err?.message?.includes('rate limit') ||
      err?.message?.includes('Too Many Requests') ||
      err?.message?.includes('quota')
    );
  }

  private createProvider(apiKey: string): AIProviderBase {
    return new MiniMaxProvider({ apiKey, model: 'deepseek-v4-flash-free' });
  }

  async chat(
    messages: ChatMessage[],
    _task: TaskType = 'complex',
    options?: ChatCompletionOptions,
  ) {
    await this.initPromise;

    for (let retry = 0; retry < 3; retry++) {
      const apiKey = keyPool.getNextKey('minimax');
      if (!apiKey) break;

      const client = this.createProvider(apiKey);

      try {
        const result = await client.chat(messages, options);
        keyPool.markKeySuccess(apiKey);
        return result;
      } catch (err: any) {
        if (this.isRateLimit(err)) {
          keyPool.markKeyFailed(apiKey);
          if (retry < 2) {
            const delay = Math.min(1000 * Math.pow(2, retry) + Math.random() * 1000, 10000);
            await new Promise((r) => setTimeout(r, delay));
          }
        } else {
          throw err;
        }
      }
    }

    throw new Error(
      'All MiniMax API keys are rate limited. Try again in 60 seconds or add more keys.',
    );
  }

  async generate(
    prompt: string,
    _task: TaskType = 'simple',
    options?: ChatCompletionOptions,
  ): Promise<string> {
    const result = await this.chat([{ role: 'user', content: prompt }], _task, { ...options, stream: false });
    return result as string;
  }

  addUserKey(key: string): void {
    keyPool.addKey(key, 'minimax');
  }
}

export const aiRouter = new AIRouter();
