import { aiRouter } from './router';

export class QuizGenerator {
  async generateQuiz(lessonContent: string, count: number = 5) {
    const prompt = `Based on this lesson content, generate ${count} quiz questions to test understanding.

Lesson content:
${lessonContent.slice(0, 4000)}

Return a JSON array of questions. Each question has:
- questionType: "MCQ" | "TRUE_FALSE" | "FILL_BLANK" | "SHORT_ANSWER"
- questionText: string
- options: string[] | null (for MCQ, provide 4 options)
- correctAnswer: string
- explanation: string
- difficulty: "easy" | "medium" | "hard"
- orderIndex: number

Mix question types. Only return valid JSON, no other text.`;

    const response = await aiRouter.generate(prompt, 'simple', { temperature: 0.7 });
    return JSON.parse(response);
  }
}

export const quizGenerator = new QuizGenerator();
