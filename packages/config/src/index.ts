export const config = {
  app: {
    name: 'Zylnio',
    description: 'AI-powered learning operating system',
    url: process.env.VERCEL_URL ?? 'http://localhost:3000',
  },

  limits: {
    free: { maxLearningSpaces: 3, courseGenerations: 3 },
    pro: { maxLearningSpaces: Infinity, courseGenerations: Infinity },
    enterprise: { maxLearningSpaces: Infinity, courseGenerations: Infinity },
  },

  ai: {
    defaultModel: 'deepseek-v4-flash-free',
    maxRetries: 3,
    timeoutMs: 30000,
  },

  youtube: {
    maxResultsPerSearch: 10,
    cacheTtlHours: 48,
    quotaUnitsPerDay: 10000,
    quality: {
      minViews: 1000,
      maxDurationMinutes: 30,
      maxAgeYears: 3,
    },
  },

  spacedRepetition: {
    defaultIntervals: [1, 3, 7, 14, 30],
    easeMultipliers: { easy: 2.5, medium: 1.5, hard: 1.0 },
  },

  streaks: { graceDays: 1, milestones: [7, 30, 90, 365] },

  xp: {
    lessonComplete: 10, perfectQuiz: 25, streakDay: 5,
    projectComplete: 50, certificateEarned: 100, dailyLogin: 2,
  },

  pagination: { defaultPageSize: 20, maxPageSize: 100 },
} as const;

export type AppConfig = typeof config;
