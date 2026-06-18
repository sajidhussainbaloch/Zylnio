import { aiRouter } from './router';

export interface ModuleForSearch {
  title: string;
  description: string;
  keyConcepts?: string[];
}

export interface ModuleSearchQueries {
  moduleTitle: string;
  queries: string[];
}

export class SearchExpander {
  async expandQueries(
    goal: string,
    modules: ModuleForSearch[],
  ): Promise<ModuleSearchQueries[]> {
    const moduleList = modules
      .map((m) => `- "${m.title}": ${m.description}`)
      .join('\n');

    const prompt = `You are a YouTube search expert. For the learning goal "${goal}", generate optimized YouTube search queries for each module below.

For each module, provide 3-4 specific search queries that would find the BEST educational videos. Queries should:
- Be specific and targeted (not generic)
- Include relevant technologies, frameworks, or concepts
- Target tutorial-style content
- Be 3-8 words each
- Cover different aspects of the module

Modules:
${moduleList}

Return a JSON array of objects with:
- "moduleTitle": the exact module title
- "queries": array of 3-4 search query strings

Only return valid JSON, no other text.`;

    const response = await aiRouter.generate(prompt, 'complex', { temperature: 0.7 });

    try {
      const cleaned = response.trim().replace(/```(?:json)?\s*([\s\S]*?)```/g, '$1').trim();
      const parsed = JSON.parse(cleaned) as ModuleSearchQueries[];
      return parsed;
    } catch {
      return modules.map((m) => ({
        moduleTitle: m.title,
        queries: [
          `${goal} ${m.title} tutorial`,
          `${m.title} explained`,
          `learn ${m.title}`,
          `best ${m.title} course`,
        ],
      }));
    }
  }
}

export const searchExpander = new SearchExpander();
