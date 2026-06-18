// AI service layer
export { AIProviderBase } from './providers/base';
export type { ChatMessage, ChatCompletionOptions } from './providers/base';
export { MiniMaxProvider } from './providers/minimax';
export { AIRouter, aiRouter } from './router';
export { KeyPool, keyPool, loadEnvKeys } from './keypool';
export { AITutor } from './tutor';
export { CourseGenerator } from './generator';
export { QuizGenerator } from './quiz-generator';
export { FlashcardGenerator } from './flashcard-generator';
export { ProjectGenerator } from './project-generator';
export { Summarizer } from './summarizer';
export { SearchExpander, searchExpander, type ModuleForSearch, type ModuleSearchQueries } from './search-expander';
