import { aiRouter } from './router';

export class ProjectGenerator {
  async generateProject(
    moduleTitle: string,
    moduleLessons: string[],
    difficulty: string,
  ) {
    const prompt = `Create a hands-on project for the module "${moduleTitle}" to help learners apply what they've learned.

Lessons in this module:
${moduleLessons.map((l) => `- ${l}`).join('\n')}

Difficulty: ${difficulty}

Return a JSON object with:
- title: string
- brief: string (project overview and objective)
- requirements: string[] (3-7 specific requirements)
- deliverables: string[] (2-4 expected deliverables)
- rubric: { criteria: { name: string, description: string, weight: number }[] }

Only return valid JSON, no other text.`;

    const response = await aiRouter.generate(prompt, 'complex', { temperature: 0.7 });
    return JSON.parse(response);
  }
}

export const projectGenerator = new ProjectGenerator();
