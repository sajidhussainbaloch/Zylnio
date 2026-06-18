export const APP_NAME = 'Zylnio';
export const APP_DESCRIPTION = 'AI-powered learning operating system';

export const ROUTES = {
  home: '/',
  login: '/login',
  signup: '/signup',
  dashboard: '/dashboard',
  pricing: '/pricing',
  newSpace: '/spaces/new',
  space: (id: string) => `/spaces/${id}`,
  spaceLessons: (id: string) => `/spaces/${id}/lessons`,
  spaceQuiz: (id: string) => `/spaces/${id}/quiz`,
  spaceFlashcards: (id: string) => `/spaces/${id}/flashcards`,
  spaceNotes: (id: string) => `/spaces/${id}/notes`,
  spaceProjects: (id: string) => `/spaces/${id}/projects`,
  spaceTutor: (id: string) => `/spaces/${id}/tutor`,
  spaceSettings: (id: string) => `/spaces/${id}/settings`,
  groups: '/groups',
  profile: '/profile',
  settings: '/settings',
  admin: '/admin',
} as const;

export const PLANS = {
  FREE: 'FREE',
  PRO: 'PRO',
  ENTERPRISE: 'ENTERPRISE',
} as const;

export const MASTERY_LEVELS = {
  EXPOSED: 'EXPOSED',
  PRACTICED: 'PRACTICED',
  PROFICIENT: 'PROFICIENT',
  MASTERED: 'MASTERED',
} as const;
