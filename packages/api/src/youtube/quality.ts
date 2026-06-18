export interface VideoQualityInput {
  viewCount: number;
  likeCount: number;
  durationSeconds: number;
  ageDays: number;
  subscriberCount?: number;
  channelVideoCount?: number;
}

export function scoreVideo(input: VideoQualityInput): number {
  const viewScore = scoreViews(input.viewCount);
  const engagementScore = scoreEngagement(input.likeCount, input.viewCount);
  const durationScore = scoreDuration(input.durationSeconds);
  const recencyScore = scoreRecency(input.ageDays);

  return Math.round(
    viewScore * 0.30 +
    engagementScore * 0.30 +
    durationScore * 0.20 +
    recencyScore * 0.20,
  );
}

function scoreViews(views: number): number {
  if (views <= 0) return 0;
  const logViews = Math.log10(views);
  if (logViews <= 3) return (logViews / 3) * 30;
  if (logViews >= 6) return 100;
  return 30 + ((logViews - 3) / 3) * 70;
}

function scoreEngagement(likes: number, views: number): number {
  if (views <= 0 || likes <= 0) return 0;
  const ratio = likes / views;
  const normalized = Math.min(ratio / 0.05, 1);
  return normalized * 100;
}

function scoreDuration(durationSeconds: number): number {
  const minutes = durationSeconds / 60;
  if (minutes < 3) return 0;
  if (minutes >= 5 && minutes <= 20) return 100;
  if (minutes < 5) return (minutes / 5) * 100;
  if (minutes <= 30) return 100 - ((minutes - 20) / 10) * 40;
  if (minutes <= 60) return 60 - ((minutes - 30) / 30) * 40;
  return 20;
}

function scoreRecency(ageDays: number): number {
  if (ageDays <= 0) return 100;
  if (ageDays <= 30) return 100;
  if (ageDays <= 365) return 100 - ((ageDays - 30) / 335) * 40;
  if (ageDays <= 730) return 60 - ((ageDays - 365) / 365) * 30;
  if (ageDays <= 1095) return 30 - ((ageDays - 730) / 365) * 20;
  return 10;
}
