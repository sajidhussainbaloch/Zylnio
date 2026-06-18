import { prisma } from '@zylnio/database';
import { config } from '@zylnio/config';
import type { YouTubeVideoResult } from './index';

interface QuotaState {
  used: number;
  date: string;
}

let quotaState: QuotaState = { used: 0, date: getTodayDate() };

function getTodayDate(): string {
  return new Date().toISOString().split('T')[0] ?? '';
}

function ensureQuotaReset(): void {
  const today = getTodayDate();
  if (quotaState.date !== today) {
    quotaState = { used: 0, date: today };
  }
}

export async function getQuotaUsage(): Promise<number> {
  ensureQuotaReset();
  return quotaState.used;
}

export async function incrementQuotaUsage(units: number): Promise<void> {
  ensureQuotaReset();
  quotaState.used += units;
}

function mapRecord(v: {
  youtubeVideoId: string;
  title: string;
  description: string | null;
  channelName: string;
  channelId: string;
  durationSeconds: number | null;
  thumbnailUrl: string | null;
  tags: unknown;
  relevanceScore: number | null;
}): YouTubeVideoResult {
  return {
    videoId: v.youtubeVideoId,
    title: v.title,
    description: v.description ?? '',
    channelName: v.channelName,
    channelId: v.channelId,
    durationSeconds: v.durationSeconds ?? 0,
    thumbnailUrl: v.thumbnailUrl ?? '',
    viewCount: ((v.tags as Record<string, number> | null)?.viewCount) ?? 0,
    likeCount: ((v.tags as Record<string, number> | null)?.likeCount) ?? 0,
    publishedAt: ((v.tags as Record<string, string> | null)?.publishedAt) ?? '',
    qualityScore: v.relevanceScore ?? 0,
  };
}

export async function getCachedResults(query: string): Promise<YouTubeVideoResult[]> {
  try {
    const cacheTtlMs = config.youtube.cacheTtlHours * 60 * 60 * 1000;
    const cutoff = new Date(Date.now() - cacheTtlMs);

    const cached = await prisma.videoLibrary.findMany({
      where: {
        searchQuery: query.toLowerCase().trim(),
        cachedUntil: { gte: cutoff },
      },
      orderBy: { relevanceScore: 'desc' },
      take: config.youtube.maxResultsPerSearch,
    });

    return cached.map(mapRecord);
  } catch {
    return [];
  }
}

export async function getStaleCachedResults(query: string): Promise<YouTubeVideoResult[]> {
  try {
    const stale = await prisma.videoLibrary.findMany({
      where: {
        searchQuery: query.toLowerCase().trim(),
      },
      orderBy: { relevanceScore: 'desc' },
      take: config.youtube.maxResultsPerSearch,
    });

    return stale.map(mapRecord);
  } catch {
    return [];
  }
}

export async function cacheResults(
  query: string,
  results: YouTubeVideoResult[],
): Promise<void> {
  try {
    const cacheTtlMs = config.youtube.cacheTtlHours * 60 * 60 * 1000;
    const cachedUntil = new Date(Date.now() + cacheTtlMs);

    const data = results.map((r) => ({
      youtubeVideoId: r.videoId,
      title: r.title,
      description: r.description,
      channelName: r.channelName,
      channelId: r.channelId,
      durationSeconds: r.durationSeconds,
      thumbnailUrl: r.thumbnailUrl,
      tags: {
        viewCount: r.viewCount,
        likeCount: r.likeCount,
        publishedAt: r.publishedAt,
      },
      relevanceScore: r.qualityScore,
      searchQuery: query.toLowerCase().trim(),
      cachedUntil,
    }));

    for (const entry of data) {
      await prisma.videoLibrary.upsert({
        where: { youtubeVideoId: entry.youtubeVideoId },
        update: {
          relevanceScore: entry.relevanceScore,
          searchQuery: entry.searchQuery,
          cachedUntil: entry.cachedUntil,
          tags: entry.tags,
        },
        create: entry,
      });
    }
  } catch {
    // Cache write failures are non-critical
  }
}
