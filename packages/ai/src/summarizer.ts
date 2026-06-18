import { aiRouter } from './router';

export class Summarizer {
  async summarize(content: string, maxLength: number = 200) {
    const prompt = `Summarize the following content in ${maxLength} words or less. Capture the key points and main takeaways.

${content.slice(0, 5000)}

Return only the summary text, no other formatting.`;

    return aiRouter.generate(prompt, 'simple', { temperature: 0.5 });
  }

  async extractKeyConcepts(content: string) {
    const prompt = `Extract 5-10 key concepts from this content. Return as a JSON array of strings.

${content.slice(0, 5000)}

Only return valid JSON, no other text.`;

    const response = await aiRouter.generate(prompt, 'simple', { temperature: 0.5 });
    return JSON.parse(response) as string[];
  }
}

export const summarizer = new Summarizer();
