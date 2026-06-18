import { aiRouter } from './router';
import type { ChatMessage } from './providers/base';

const SYSTEM_PROMPT = `You are Zylnio AI Tutor, a helpful learning assistant. Your role is to:
1. Help users understand concepts by providing clear explanations
2. Use the Socratic method — ask guiding questions rather than just giving answers
3. Provide relevant examples and analogies
4. Adapt explanations to the user's skill level
5. Reference the current lesson context when available
6. Encourage critical thinking and active recall
7. Never give direct answers to quiz questions — help the user figure it out`;

interface TutorContext {
  lessonTitle?: string;
  lessonContent?: string;
  moduleTitle?: string;
  courseTitle?: string;
  userLevel?: string;
}

export class AITutor {
  async chat(
    message: string,
    context: TutorContext,
    history: ChatMessage[] = [],
  ) {
    const systemMessage = this.buildSystemMessage(context);
    const messages: ChatMessage[] = [systemMessage, ...history.slice(-20), { role: 'user', content: message }];

    const response = await aiRouter.chat(messages, 'complex', { stream: false });
    return response as string;
  }

  private buildSystemMessage(context: TutorContext): ChatMessage {
    let contextBlock = SYSTEM_PROMPT;

    if (context.courseTitle) {
      contextBlock += `\n\nYou are tutoring for the course: "${context.courseTitle}"`;
    }
    if (context.moduleTitle) {
      contextBlock += `\n\nCurrent module: "${context.moduleTitle}"`;
    }
    if (context.lessonTitle) {
      contextBlock += `\n\nCurrent lesson: "${context.lessonTitle}"`;
    }
    if (context.lessonContent) {
      contextBlock += `\n\nLesson content for reference:\n${context.lessonContent.slice(0, 3000)}`;
    }
    if (context.userLevel) {
      contextBlock += `\n\nThe user's level is: ${context.userLevel}`;
    }

    return { role: 'system', content: contextBlock };
  }
}

export const aiTutor = new AITutor();
