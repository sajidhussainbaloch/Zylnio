export type Plan = 'FREE' | 'PRO' | 'ENTERPRISE';

export type Difficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export type SpaceStatus = 'ACTIVE' | 'ARCHIVED' | 'COMPLETED';

export type LessonStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';

export type MasteryLevel = 'EXPOSED' | 'PRACTICED' | 'PROFICIENT' | 'MASTERED';

export type QuestionType = 'MCQ' | 'TRUE_FALSE' | 'FILL_BLANK' | 'SHORT_ANSWER';

export type ProjectStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';

export type AIProvider = 'openai' | 'anthropic' | 'google' | 'groq' | 'openrouter';

export type EaseRating = 'easy' | 'medium' | 'hard';

export interface ApiKeyConfig {
  openai?: string;
  anthropic?: string;
  google?: string;
  groq?: string;
  openrouter?: string;
}

export interface ModuleData {
  id: string;
  title: string;
  orderIndex: number;
  estimatedHours: number | null;
  difficulty: Difficulty;
  lessons: LessonData[];
  projects: ProjectData[];
}

export interface LessonData {
  id: string;
  title: string;
  orderIndex: number;
  content: string;
  learningObjectives: string[];
  keyConcepts: string[];
  summary: string | null;
  estimatedMinutes: number | null;
  status: LessonStatus;
  completedAt: string | null;
  videos: VideoData[];
}

export interface VideoData {
  id: string;
  youtubeVideoId: string;
  title: string;
  channelName: string;
  durationSeconds: number | null;
  thumbnailUrl: string | null;
  startTimestamp: number | null;
  endTimestamp: number | null;
}

export interface QuizData {
  id: string;
  type: 'LESSON_QUIZ' | 'REVIEW_QUIZ';
  questions: QuizQuestionData[];
}

export interface QuizQuestionData {
  id: string;
  questionType: QuestionType;
  questionText: string;
  options: string[] | null;
  correctAnswer: string;
  explanation: string | null;
  difficulty: string | null;
  orderIndex: number;
}

export interface FlashcardData {
  id: string;
  front: string;
  back: string;
  tags: string[] | null;
}

export interface ProjectData {
  id: string;
  title: string;
  brief: string;
  requirements: string[];
  deliverables: string[];
  rubric: Record<string, unknown> | null;
  difficulty: Difficulty;
  status: ProjectStatus;
}

export interface NoteData {
  id: string;
  title: string;
  content: string;
  isAiGenerated: boolean;
  isShared: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SkillProgressData {
  skillId: string;
  skillName: string;
  category: string | null;
  level: MasteryLevel;
  quizScoreAvg: number | null;
  flashcardAccuracy: number | null;
  projectCompleted: boolean;
}

export interface LearningSpaceSummary {
  id: string;
  title: string;
  goal: string;
  difficulty: Difficulty;
  status: SpaceStatus;
  progressPercent: number;
  moduleCount: number;
  lessonCount: number;
  completedLessonCount: number;
  lastActivityDate: string;
}

export interface GenerationProgress {
  stage: string;
  progress: number;
  message: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}
