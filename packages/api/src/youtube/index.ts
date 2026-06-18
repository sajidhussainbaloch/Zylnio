import { youtube } from '@googleapis/youtube';
import { config } from '@zylnio/config';
import { scoreVideo } from './quality';
import { getCachedResults, cacheResults, getQuotaUsage, incrementQuotaUsage, getStaleCachedResults } from './cache';
import { searchExpander, type ModuleForSearch, type ModuleSearchQueries } from '@zylnio/ai';

export interface YouTubeSearchOptions {
  query: string;
  maxResults?: number;
  minDurationMin?: number;
  maxDurationMin?: number;
  maxAgeYears?: number;
}

export interface YouTubeVideoResult {
  videoId: string;
  title: string;
  description: string;
  channelName: string;
  channelId: string;
  durationSeconds: number;
  thumbnailUrl: string;
  viewCount: number;
  likeCount: number;
  publishedAt: string;
  qualityScore: number;
}

const youtubeClient = youtube({ version: 'v3' });

interface KeyState {
  key: string;
  failed: boolean;
  failedAt: number;
}

let keyStates: KeyState[] = [];
let lastKeyIndex = 0;
const KEY_COOLDOWN_MS = 60000;

function loadKeys(): void {
  if (keyStates.length > 0) return;
  const keys = [
    process.env.YOUTUBE_API_KEY,
    process.env.YOUTUBE_API_KEY_2,
    process.env.YOUTUBE_API_KEY_3,
  ].filter((k): k is string => k !== undefined && k !== '');
  keyStates = keys.map((key) => ({ key, failed: false, failedAt: 0 }));
}

function getApiKey(): string | null {
  loadKeys();
  const now = Date.now();
  for (let i = 0; i < keyStates.length; i++) {
    const idx = (lastKeyIndex + i) % keyStates.length;
    const ks = keyStates[idx];
    if (!ks) continue;
    if (ks.failed && now - ks.failedAt > KEY_COOLDOWN_MS) {
      ks.failed = false;
    }
    if (!ks.failed) {
      lastKeyIndex = idx;
      return ks.key;
    }
  }
  return null;
}

function markKeyFailed(): void {
  const ks = keyStates[lastKeyIndex];
  if (ks) {
    ks.failed = true;
    ks.failedAt = Date.now();
  }
}

function resetFailedKeys(): void {
  for (const ks of keyStates) {
    ks.failed = false;
    ks.failedAt = 0;
  }
}

function parseDuration(isoDuration: string): number {
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] ?? '0', 10);
  const minutes = parseInt(match[2] ?? '0', 10);
  const seconds = parseInt(match[3] ?? '0', 10);
  return hours * 3600 + minutes * 60 + seconds;
}

function daysSince(dateStr: string): number {
  const then = new Date(dateStr).getTime();
  const now = Date.now();
  return (now - then) / (1000 * 60 * 60 * 24);
}

export async function searchVideos(
  options: YouTubeSearchOptions,
): Promise<YouTubeVideoResult[]> {
  const apiKey = getApiKey();
  if (!apiKey) {
    const stale = await getStaleCachedResults(options.query);
    if (stale.length > 0) return stale;
    throw new Error('YouTube API key not configured. Set YOUTUBE_API_KEY in your environment.');
  }

  const quota = await getQuotaUsage();
  if (quota >= config.youtube.quotaUnitsPerDay) {
    const fresh = await getCachedResults(options.query);
    if (fresh.length > 0) return fresh;
    const stale = await getStaleCachedResults(options.query);
    if (stale.length > 0) return stale;
    return [];
  }

  const maxResults = options.maxResults ?? config.youtube.maxResultsPerSearch;

  try {
    const searchResponse = await youtubeClient.search.list({
      key: apiKey,
      part: ['snippet'],
      q: options.query,
      type: ['video'],
      maxResults: Math.min(maxResults * 2, 50),
      videoDuration: 'medium',
      relevanceLanguage: 'en',
    });

    await incrementQuotaUsage(100);
    resetFailedKeys();

    const searchItems = searchResponse.data.items ?? [];
    if (searchItems.length === 0) return [];

    const videoIds = searchItems
      .map((item) => item.id?.videoId)
      .filter((id): id is string => id !== null && id !== undefined)
      .slice(0, maxResults * 2);

    if (videoIds.length === 0) return [];

    const detailsResponse = await youtubeClient.videos.list({
      key: apiKey,
      part: ['contentDetails', 'statistics', 'snippet'],
      id: videoIds,
    });

    await incrementQuotaUsage(1);

    const detailsItems = detailsResponse.data.items ?? [];
    const maxAgeDays = (options.maxAgeYears ?? config.youtube.quality.maxAgeYears) * 365;
    const results: YouTubeVideoResult[] = [];

    for (const item of detailsItems) {
      const snippet = item.snippet;
      const stats = item.statistics;
      const contentDetails = item.contentDetails;
      if (!snippet || !stats || !contentDetails) continue;

      const viewCount = parseInt(stats.viewCount ?? '0', 10);
      const likeCount = parseInt(stats.likeCount ?? '0', 10);
      const durationSec = parseDuration(contentDetails.duration ?? 'PT0S');
      const publishedAt = snippet.publishedAt ?? '';
      const ageDays = daysSince(publishedAt);

      if (viewCount < config.youtube.quality.minViews) continue;
      if (durationSec < (options.minDurationMin ?? 3) * 60) continue;
      if (durationSec > (options.maxDurationMin ?? config.youtube.quality.maxDurationMinutes) * 60) continue;
      if (ageDays > maxAgeDays) continue;

      const qualityScore = scoreVideo({
        viewCount,
        likeCount,
        durationSeconds: durationSec,
        ageDays,
      });

      results.push({
        videoId: item.id ?? '',
        title: snippet.title ?? '',
        description: snippet.description ?? '',
        channelName: snippet.channelTitle ?? '',
        channelId: snippet.channelId ?? '',
        durationSeconds: durationSec,
        thumbnailUrl: snippet.thumbnails?.high?.url ?? snippet.thumbnails?.default?.url ?? '',
        viewCount,
        likeCount,
        publishedAt,
        qualityScore,
      });
    }

    results.sort((a, b) => b.qualityScore - a.qualityScore);
    const topResults = results.slice(0, maxResults);

    await cacheResults(options.query, topResults);

    return topResults;

  } catch (err: any) {
    if (err?.response?.status === 403 || err?.response?.status === 429) {
      markKeyFailed();
      const stale = await getStaleCachedResults(options.query);
      if (stale.length > 0) return stale;
    }
    throw err;
  }
}

export async function findVideosForModules(
  goal: string,
  modules: ModuleForSearch[],
): Promise<Map<string, YouTubeVideoResult[]>> {
  const result = new Map<string, YouTubeVideoResult[]>();

  let expanded: ModuleSearchQueries[];
  try {
    expanded = await searchExpander.expandQueries(goal, modules);
  } catch (err: any) {
    console.warn('Search expansion failed, using fallback queries:', err?.message);
    expanded = modules.map((m) => ({
      moduleTitle: m.title,
      queries: [
        `${goal} ${m.title} tutorial`,
        `${m.title} explained`,
        `learn ${m.title}`,
        `${m.title} beginner guide`,
      ],
    }));
  }

  const moduleSearches = expanded.map(async (entry) => {
    const seen = new Set<string>();
    const moduleResults: YouTubeVideoResult[] = [];

    const querySearches = entry.queries.map(async (query) => {
      try {
        const videos = await searchVideos({
          query,
          maxResults: 3,
        });
        return videos;
      } catch {
        return [];
      }
    });

    const allQueryResults = await Promise.all(querySearches);
    for (const videos of allQueryResults) {
      for (const v of videos) {
        if (!seen.has(v.videoId)) {
          seen.add(v.videoId);
          moduleResults.push(v);
        }
      }
    }

    if (moduleResults.length === 0) {
      const fallbackQueries = [
        `${goal} ${entry.moduleTitle}`,
        `${entry.moduleTitle} course`,
      ];
      for (const fq of fallbackQueries) {
        try {
          const fbVideos = await searchVideos({ query: fq, maxResults: 2, minDurationMin: 1 });
          for (const v of fbVideos) {
            if (!seen.has(v.videoId)) {
              seen.add(v.videoId);
              moduleResults.push(v);
            }
          }
        } catch {}
        if (moduleResults.length > 0) break;
      }
    }

    if (moduleResults.length === 0) {
      console.warn(`No videos found for module: "${entry.moduleTitle}"`);
    }

    moduleResults.sort((a, b) => b.qualityScore - a.qualityScore);
    return { moduleTitle: entry.moduleTitle, videos: moduleResults.slice(0, 4) };
  });

  const moduleResults = await Promise.all(moduleSearches);
  for (const { moduleTitle, videos } of moduleResults) {
    result.set(moduleTitle, videos);
  }

  return result;
}

export async function getVideoDetails(videoId: string): Promise<YouTubeVideoResult | null> {
  const apiKey = getApiKey();
  if (!apiKey) return null;

  try {
    const response = await youtubeClient.videos.list({
      key: apiKey,
      part: ['contentDetails', 'statistics', 'snippet'],
      id: [videoId],
    });

    await incrementQuotaUsage(1);

    const item = response.data.items?.[0];
    if (!item) return null;

    const snippet = item.snippet;
    const stats = item.statistics;
    const contentDetails = item.contentDetails;
    if (!snippet || !stats || !contentDetails) return null;

    const viewCount = parseInt(stats.viewCount ?? '0', 10);
    const likeCount = parseInt(stats.likeCount ?? '0', 10);
    const durationSec = parseDuration(contentDetails.duration ?? 'PT0S');
    const publishedAt = snippet.publishedAt ?? '';
    const ageDays = daysSince(publishedAt);

    return {
      videoId: item.id ?? '',
      title: snippet.title ?? '',
      description: snippet.description ?? '',
      channelName: snippet.channelTitle ?? '',
      channelId: snippet.channelId ?? '',
      durationSeconds: durationSec,
      thumbnailUrl: snippet.thumbnails?.high?.url ?? snippet.thumbnails?.default?.url ?? '',
      viewCount,
      likeCount,
      publishedAt,
      qualityScore: scoreVideo({ viewCount, likeCount, durationSeconds: durationSec, ageDays }),
    };
  } catch {
    return null;
  }
}
