import { aiRouter } from './router';

export class FlashcardGenerator {
  async generateFlashcards(lessonContent: string, count: number = 10) {
    const prompt = `Extract the most important terms, concepts, and definitions from this lesson content. Create ${count} flashcards.

Lesson content:
${lessonContent.slice(0, 4000)}

Return a JSON array of flashcards. Each flashcard has:
- front: string (the term or question)
- back: string (the definition or answer)
- tags: string[] (relevant skill/category tags)

Only return valid JSON, no other text.`;

    const response = await aiRouter.generate(prompt, 'simple', { temperature: 0.5 });
    return JSON.parse(response);
  }
}

export const flashcardGenerator = new FlashcardGenerator();
