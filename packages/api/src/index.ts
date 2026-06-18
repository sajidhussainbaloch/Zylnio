// API business logic layer
// These services are shared between web, mobile, and desktop apps.

export * as spaces from './spaces';
export * as generation from './generation';
export * as youtube from './youtube';
export { findVideosForModules, type YouTubeVideoResult } from './youtube';
export * as quiz from './quiz';
export * as flashcards from './flashcards';
export * as notes from './notes';
export * as projects from './projects';
export * as groups from './groups';
export * as certificates from './certificates';
export * as progress from './progress';
export * as streaks from './streaks';
export * as notifications from './notifications';
export * as admin from './admin';
