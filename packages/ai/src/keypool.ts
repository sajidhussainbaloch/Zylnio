export interface PooledKey {
  key: string;
  provider: string;
  failed: boolean;
  lastUsed: number;
  requestCount: number;
}

export interface KeyPoolConfig {
  maxRetriesPerKey: number;
  retryDelayMs: number;
  cooldownMs: number;
}

export class KeyPool {
  private keys: PooledKey[] = [];
  private cycleIndex = 0;
  private config: KeyPoolConfig;

  constructor(config: Partial<KeyPoolConfig> = {}) {
    this.config = {
      maxRetriesPerKey: 3,
      retryDelayMs: 1000,
      cooldownMs: 60000,
      ...config,
    };
  }

  addKey(key: string, provider: string): void {
    if (!key || this.keys.some(k => k.key === key)) return;
    this.keys.push({
      key,
      provider,
      failed: false,
      lastUsed: Date.now(),
      requestCount: 0,
    });
  }

  addKeys(keys: string[], provider: string): void {
    for (const key of keys) {
      this.addKey(key, provider);
    }
  }

  getNextKey(provider?: string): string | null {
    const candidates = provider
      ? this.keys.filter(k => k.provider === provider && !k.failed)
      : this.keys.filter(k => !k.failed);

    if (candidates.length === 0) {
      const cooldownTime = Date.now() - this.config.cooldownMs;
      for (const k of provider
        ? this.keys.filter(k => k.provider === provider)
        : this.keys) {
        if (k.lastUsed < cooldownTime) {
          k.failed = false;
        }
      }
      const resetCandidates = provider
        ? this.keys.filter(k => k.provider === provider && !k.failed)
        : this.keys.filter(k => !k.failed);
      if (resetCandidates.length === 0) return null;

      this.cycleIndex = (this.cycleIndex + 1) % resetCandidates.length;
      const key = resetCandidates[this.cycleIndex];
      if (key) key.lastUsed = Date.now();
      return key?.key ?? null;
    }

    this.cycleIndex = (this.cycleIndex + 1) % candidates.length;
    const key = candidates[this.cycleIndex];
    if (key) {
      key.lastUsed = Date.now();
      key.requestCount++;
    }
    return key?.key ?? null;
  }

  markKeyFailed(key: string): void {
    const entry = this.keys.find(k => k.key === key);
    if (entry) {
      entry.failed = true;
    }
  }

  markKeySuccess(key: string): void {
    const entry = this.keys.find(k => k.key === key);
    if (entry) {
      entry.failed = false;
    }
  }

  getProviders(): string[] {
    return [...new Set(this.keys.map(k => k.provider))];
  }

  getKeyCount(provider?: string): number {
    if (provider) {
      return this.keys.filter(k => k.provider === provider).length;
    }
    return this.keys.length;
  }

  getActiveKeyCount(provider?: string): number {
    if (provider) {
      return this.keys.filter(k => k.provider === provider && !k.failed).length;
    }
    return this.keys.filter(k => !k.failed).length;
  }

  resetAllFailed(): void {
    for (const k of this.keys) {
      k.failed = false;
    }
  }
}

export function loadEnvKeys(prefix: string): string[] {
  const keys: string[] = [];
  if (process.env[prefix]) keys.push(process.env[prefix]!);
  for (let i = 2; i <= 5; i++) {
    const envKey = `${prefix}_${i}`;
    if (process.env[envKey]) keys.push(process.env[envKey]!);
  }
  return keys;
}

export const keyPool = new KeyPool({
  maxRetriesPerKey: 3,
  retryDelayMs: 1000,
  cooldownMs: 60000,
});
