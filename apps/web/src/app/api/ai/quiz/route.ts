import { NextRequest, NextResponse } from 'next/server';
import { aiRouter } from '@zylnio/ai';
import { createServerSupabaseClient } from '@/lib/supabase-server';

function robustParse(text: string): any {
  try { return JSON.parse(text); } catch {}

  // Extract markdown code blocks
  for (const block of ['```json', '```']) {
    const m = text.match(new RegExp(block + '\\s*([\\s\\S]*?)```'));
    if (m?.[1]) { try { return JSON.parse(m[1].trim()); } catch {} }
  }

  // Find outermost balanced brackets
  for (const [open, close] of [['[', ']'], ['{', '}']] as const) {
    let start = text.indexOf(open);
    while (start >= 0) {
      let depth = 0, end = -1;
      for (let i = start; i < text.length; i++) {
        if (text[i] === open) depth++;
        else if (text[i] === close) { depth--; if (depth === 0) { end = i; break; } }
      }
      if (end > start) {
        try { return JSON.parse(text.slice(start, end + 1)); } catch {}
        try { return JSON.parse(text.slice(start, end + 1).replace(/,\s*([}\]])/g, '$1')); } catch {}
      }
      start = text.indexOf(open, start + 1);
    }
  }

  return null;
}

export async function POST(request: NextRequest) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { lessonTitle, lessonContent, moduleTitle } = await request.json();
    if (!lessonContent) return NextResponse.json({ error: 'Missing lesson content' }, { status: 400 });

    const prompt = `Generate 5 multiple-choice quiz questions from this lesson. Return ONLY a JSON object: {"questions":[{"question":"...","options":["A","B","C","D"],"correctAnswer":"A","explanation":"..."}]}

Lesson: ${lessonTitle || ''}
Module: ${moduleTitle || ''}
Content: ${lessonContent.slice(0, 2500)}

Return ONLY the JSON object, no markdown, no extra text.`;

    let response = await aiRouter.generate(prompt, 'simple', { temperature: 0.5, maxTokens: 2048 });
    let result = robustParse(response);

    if (!result?.questions) {
      response = await aiRouter.generate(prompt + '\n\nCRITICAL: Output ONLY raw JSON. No markdown, no backticks, no explanation.', 'simple', { temperature: 0.3, maxTokens: 2048 });
      result = robustParse(response);
    }

    if (result?.questions?.length) {
      return NextResponse.json(result);
    }

    return NextResponse.json({
      questions: [
        { type: 'mcq', question: `What is the main focus of this lesson?`, options: [lessonTitle || 'This topic', 'Something else', 'Unrelated', 'None'], correctAnswer: lessonTitle || 'This topic', explanation: 'Review the lesson content.' },
        { type: 'mcq', question: `Which concept from ${lessonTitle || 'the lesson'} is most important?`, options: ['Core concepts covered', 'Unrelated', 'Skip this', 'None'], correctAnswer: 'Core concepts covered', explanation: 'Focus on the main ideas.' },
        { type: 'mcq', question: 'How should you practice after this lesson?', options: ['Apply the examples', 'Do nothing', 'Skip exercises', 'Forget it'], correctAnswer: 'Apply the examples', explanation: 'Practice reinforces learning.' },
      ],
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Quiz error' }, { status: 500 });
  }
}
