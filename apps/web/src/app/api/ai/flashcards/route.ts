import { NextRequest, NextResponse } from 'next/server';
import { aiRouter } from '@zylnio/ai';
import { createServerSupabaseClient } from '@/lib/supabase-server';

function robustParse(text: string): any {
  try { return JSON.parse(text); } catch {}
  for (const block of ['```json', '```']) {
    const m = text.match(new RegExp(block + '\\s*([\\s\\S]*?)```'));
    if (m?.[1]) { try { return JSON.parse(m[1].trim()); } catch {} }
  }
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
    const { lessonId, lessonTitle, lessonContent, moduleTitle } = await request.json();
    if (!lessonContent) return NextResponse.json({ error: 'Missing lesson content' }, { status: 400 });

    const prompt = `Extract 5-8 key concepts from this lesson as flashcards. Return ONLY a JSON array: [{"front":"concept or question","back":"explanation or answer","tags":["tag"]}]

Lesson: ${lessonTitle || ''}
Module: ${moduleTitle || ''}
Content: ${lessonContent.slice(0, 2500)}

Return ONLY the JSON array, no markdown, no extra text.`;

    let response = await aiRouter.generate(prompt, 'simple', { temperature: 0.5, maxTokens: 2048 });
    let cards = robustParse(response);

    if (!Array.isArray(cards) || cards.length === 0) {
      response = await aiRouter.generate(prompt + '\n\nCRITICAL: Output ONLY a raw JSON array. No markdown, no backticks, no explanation.', 'simple', { temperature: 0.3, maxTokens: 2048 });
      cards = robustParse(response);
    }

    if (!Array.isArray(cards) || cards.length === 0) {
      return NextResponse.json({ cards: [], message: 'Could not generate flashcards from this content.' });
    }

    const valid = cards.slice(0, 10).filter((c: any) => c.front && c.back);

    if (lessonId) {
      const inserts = valid.map((card: any) =>
        supabase.from('flashcards').insert({
          id: crypto.randomUUID(), lessonId,
          front: card.front, back: card.back,
          tags: Array.isArray(card.tags) ? card.tags : [],
          createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        }),
      );
      await Promise.all(inserts);
    }

    return NextResponse.json({ cards: valid, count: valid.length });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Flashcard generation failed' }, { status: 500 });
  }
}
