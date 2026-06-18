import { NextRequest, NextResponse } from 'next/server';
import { AITutor } from '@zylnio/ai';
import { createServerSupabaseClient } from '@/lib/supabase-server';

export async function POST(request: NextRequest) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { message, context, history } = await request.json();
    if (!message) {
      return NextResponse.json({ error: 'Missing message' }, { status: 400 });
    }

    const tutor = new AITutor();
    const reply = await tutor.chat(message, context || {}, history || []);
    return NextResponse.json({ reply: reply });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Tutor error' }, { status: 500 });
  }
}
