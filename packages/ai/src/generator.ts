import { aiRouter } from './router';

function extractJson(text: string): string {
  const trimmed = text.trim();
  const codeBlockMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlockMatch?.[1]) return codeBlockMatch[1].trim();
  return trimmed;
}

function tryParseJson(text: string): any {
  try { return JSON.parse(text); } catch {}

  // Remove trailing commas
  const noTrailing = text.replace(/,\s*([}\]])/g, '$1');
  try { return JSON.parse(noTrailing); } catch {}

  // Extract first complete JSON array from mixed text
  const arrMatch = text.match(/\[([\s\S]*?)\]/);
  if (arrMatch) {
    try { return JSON.parse(arrMatch[0]); } catch {}
    try { return JSON.parse(arrMatch[0].replace(/,\s*\]/g, ']')); } catch {}
  }

  // Extract first complete JSON object
  const objMatch = text.match(/\{([\s\S]*?)\}/);
  if (objMatch) {
    try { return JSON.parse(objMatch[0]); } catch {}
    try { return JSON.parse(objMatch[0].replace(/,\s*\}/g, '}')); } catch {}
  }

  // Try to find any balanced brackets
  let depth = 0, start = -1;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '{' || ch === '[') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === '}' || ch === ']') {
      depth--;
      if (depth === 0 && start >= 0) {
        const candidate = text.slice(start, i + 1);
        try { return JSON.parse(candidate); } catch {}
        try { return JSON.parse(candidate.replace(/,\s*([}\]])/g, '$1')); } catch {}
        start = -1;
      }
    }
  }

  // Last resort: try to fix common free-model mistakes
  const fixed = text
    .replace(/,\s*([}\]])/g, '$1')
    .replace(/'/g, '"')
    .replace(/([{,]\s*)(\w+)(\s*:)/g, '$1"$2"$3')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/^[^{[]*/, '')
    .replace(/[^}\]]*$/, '');
  try { return JSON.parse(fixed); } catch {}

  throw new Error('Could not parse JSON');
}

function parseModuleList(text: string, goal: string): { title: string; description: string; orderIndex: number; estimatedHours: number }[] {
  const modules: { title: string; description: string; orderIndex: number; estimatedHours: number }[] = [];

  // Try to extract modules from markdown / numbered list
  const lines = text.split('\n');
  let current: { title: string; description: string } | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Match "1. Title" or "Module 1: Title" or "**Title**" or "### Title"
    const titleMatch = trimmed.match(/^(?:\d+[\.\)]\s*|Module\s*\d+[:\-]\s*|#{1,3}\s+|[-*]\s*\*{0,2})(.+?)(?:\*{0,2}\s*$)/);
      if (titleMatch && titleMatch[1]) {
        const title = titleMatch[1].replace(/\*+/g, '').trim();
        if (current) {
        modules.push({
          title: current.title,
          description: current.description,
          orderIndex: modules.length,
          estimatedHours: 2,
        });
      }
      current = { title, description: '' };
    } else if (current && current.description.length < 200) {
      current.description += (current.description ? ' ' : '') + trimmed;
    }
  }

  if (current) {
    modules.push({
      title: current.title,
      description: current.description || `${current.title} module for ${goal}`,
      orderIndex: modules.length,
      estimatedHours: 2,
    });
  }

  return modules;
}

async function generateWithRetry(
  prompt: string,
  taskType: 'simple' | 'complex',
  maxTokens: number,
  isArray: boolean,
): Promise<any> {
  // First attempt with moderate temperature for quality
  let response = await aiRouter.generate(prompt, taskType, { temperature: 0.3, maxTokens });
  let cleaned = extractJson(response);

  try {
    const result = tryParseJson(cleaned);
    if (isArray && !Array.isArray(result)) throw new Error('Not an array');
    return result;
  } catch {}

  // Retry with format example — preserves quality better than lowering temp
  const example = isArray
    ? '\nExample: [{"title":"Intro","description":"Learn basics","orderIndex":0,"estimatedHours":2}]'
    : '\nExample: {"title":"Lesson","learningObjectives":["Learn X"],"keyConcepts":["X"],"summary":"Overview","estimatedMinutes":30}';
  const retryPrompt = `${prompt}\n\nCRITICAL: Return ONLY a raw ${isArray ? 'JSON array' : 'JSON object'}. No markdown, no code blocks, no explanation.\n${example}\nYour response must start with "${isArray ? '[' : '{'}" and end with "${isArray ? ']' : '}'}".`;
  response = await aiRouter.generate(retryPrompt, taskType, { temperature: 0.3, maxTokens });
  cleaned = extractJson(response);

  try {
    const result = tryParseJson(cleaned);
    if (isArray && !Array.isArray(result)) throw new Error('Not an array');
    return result;
  } catch {}

  throw new Error(`Failed to parse JSON after retry. Response: ${response.slice(0, 300)}`);
}

export interface GenerationInput {
  goal: string;
  difficulty: string;
  dailyMinutes: number;
}

export interface ModuleOutput {
  title: string;
  description: string;
  orderIndex: number;
  estimatedHours: number;
}

export interface LessonOutput {
  title: string;
  content: string;
  learningObjectives: string[];
  keyConcepts: string[];
  summary: string;
  estimatedMinutes: number;
}

export interface RoadmapResult {
  modules: ModuleOutput[];
  totalHours: number;
}

export class CourseGenerator {
  async generateRoadmap(input: GenerationInput): Promise<ModuleOutput[]> {
    const prompt = `You are an expert curriculum designer. Design a learning roadmap.

GOAL: "${input.goal}"
LEVEL: ${input.difficulty}
DAILY TIME: ${input.dailyMinutes} minutes/day

Return a JSON array of 6-12 modules, ordered from basics to advanced. Each module:
- "title": clear, specific name
- "description": what the student will learn (1-2 sentences)
- "orderIndex": number starting from 0
- "estimatedHours": how many hours to complete (1-8)

Return ONLY a JSON array. Start with [ and end with ].`;

    try {
      const modules = await generateWithRetry(prompt, 'complex', 2048, true);
      return modules.slice(0, 12);
    } catch (err: any) {
      // Last resort: try to parse from text format
      const response = err.message.includes('Response:')
        ? err.message.split('Response:')[1]?.trim() || ''
        : '';
      const parsed = parseModuleList(response, input.goal);
      if (parsed.length >= 3) return parsed;
      throw err;
    }
  }

  async generateLessonMeta(
    moduleTitle: string,
    lessonTitle: string,
    moduleDescription: string,
    goal: string,
    difficulty: string,
  ): Promise<{ title: string; learningObjectives: string[]; keyConcepts: string[]; summary: string; estimatedMinutes: number }> {
    const prompt = `You are a lesson designer. Create metadata for one lesson.

COURSE GOAL: "${goal}"
MODULE: "${moduleTitle}"
MODULE DESCRIPTION: "${moduleDescription}"
LESSON: "${lessonTitle}"
LEVEL: ${difficulty}

Return a JSON object:
{
  "title": "string",
  "learningObjectives": ["3-5 specific objectives"],
  "keyConcepts": ["3-7 key concepts taught"],
  "summary": "2-3 sentence summary",
  "estimatedMinutes": number between 15-60
}

Return ONLY a JSON object. Start with { and end with }.`;

    try {
      return await generateWithRetry(prompt, 'complex', 1024, false);
    } catch {
      return {
        title: lessonTitle,
        learningObjectives: [`Understand ${moduleTitle} concepts`],
        keyConcepts: [moduleTitle],
        summary: `Overview of ${moduleTitle}`,
        estimatedMinutes: 30,
      };
    }
  }

  async generateLessonContent(
    moduleTitle: string,
    lessonTitle: string,
    moduleDescription: string,
    goal: string,
    difficulty: string,
    objectives: string[],
    concepts: string[],
  ): Promise<string> {
    const prompt = `You are an expert teacher. Write lesson content in markdown.

COURSE GOAL: "${goal}"
MODULE: "${moduleTitle}" — ${moduleDescription}
LESSON: "${lessonTitle}"
LEVEL: ${difficulty}
OBJECTIVES: ${objectives.join('; ')}
KEY CONCEPTS: ${concepts.join('; ')}

Write 300-800 words of educational content in markdown. Include:
- Clear explanations with examples
- Code snippets where relevant (with language tag)
- Practical tips

Return ONLY markdown content. No JSON, no preamble.`;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const content = await aiRouter.generate(prompt, 'complex', { temperature: 0.7, maxTokens: 2048 });
        const trimmed = content.trim();
        if (trimmed.length > 20) return trimmed;
      } catch (err: any) {
        console.warn(`Content generation attempt ${attempt + 1} failed for '${lessonTitle}':`, err?.message);
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 2000));
        }
      }
    }

    return [
      `# ${lessonTitle}`,
      '',
      moduleDescription,
      '',
      '## Learning Objectives',
      ...objectives.map((o) => `- ${o}`),
      '',
      '## Key Concepts',
      ...concepts.map((c) => `- ${c}`),
      '',
      '> This content was auto-generated as a fallback. Please regenerate for full lesson content.',
    ].join('\n');
  }

  async generateLesson(
    moduleTitle: string,
    lessonTitle: string,
    moduleDescription: string,
    goal: string,
    difficulty: string,
  ): Promise<LessonOutput> {
    const meta = await this.generateLessonMeta(moduleTitle, lessonTitle, moduleDescription, goal, difficulty);
    const content = await this.generateLessonContent(
      moduleTitle,
      meta.title || lessonTitle,
      moduleDescription,
      goal,
      difficulty,
      meta.learningObjectives,
      meta.keyConcepts,
    );

    return {
      title: meta.title || lessonTitle,
      content,
      learningObjectives: meta.learningObjectives,
      keyConcepts: meta.keyConcepts,
      summary: meta.summary,
      estimatedMinutes: meta.estimatedMinutes || 30,
    };
  }

  async analyzeGoal(goal: string): Promise<{ needsQuestions: boolean; questions: string[]; difficulty: string; dailyMinutes: number; refinedGoal: string }> {
    const prompt = `Analyze this learning goal. Return a JSON object:
{
  "needsQuestions": true or false,
  "questions": ["2-5 questions if needed, else empty array"],
  "difficulty": "beginner" or "intermediate" or "advanced",
  "dailyMinutes": number 15-120,
  "refinedGoal": "clearer version of the goal"
}

GOAL: "${goal}"
Rules: If goal is clear like "Learn React for 30 days", needsQuestions=false. If vague like "learn programming", needsQuestions=true.

Return ONLY JSON. Start with { and end with }.`;

    try {
      const result = await generateWithRetry(prompt, 'simple', 1024, false);
      return {
        needsQuestions: result.needsQuestions ?? false,
        questions: result.questions ?? [],
        difficulty: result.difficulty ?? 'intermediate',
        dailyMinutes: result.dailyMinutes ?? 30,
        refinedGoal: result.refinedGoal ?? goal,
      };
    } catch {
      return { needsQuestions: true, questions: [
        "What's your current experience level with this topic?",
        "How many hours per day can you dedicate to learning?",
        "What's your main goal — getting a job, building a project, or learning fundamentals?",
      ], difficulty: 'beginner', dailyMinutes: 30, refinedGoal: goal };
    }
  }

  async combineGoalWithAnswers(originalGoal: string, answers: Record<number, string>): Promise<GenerationInput> {
    const answersStr = Object.entries(answers)
      .map(([i, a]) => `Q${Number(i) + 1}: ${a}`)
      .join('\n');

    const prompt = `Based on the goal and user answers, create a generation config. Return JSON:
{
  "goal": "refined learning goal",
  "difficulty": "beginner" or "intermediate" or "advanced",
  "dailyMinutes": number 15-120
}

ORIGINAL GOAL: "${originalGoal}"
ANSWERS:
${answersStr}

Return ONLY JSON. Start with { and end with }.`;

    try {
      const result = await generateWithRetry(prompt, 'simple', 512, false);
      return {
        goal: result.goal || originalGoal,
        difficulty: result.difficulty || 'intermediate',
        dailyMinutes: result.dailyMinutes || 30,
      };
    } catch {
      return { goal: originalGoal, difficulty: 'intermediate', dailyMinutes: 30 };
    }
  }
}

export const courseGenerator = new CourseGenerator();
