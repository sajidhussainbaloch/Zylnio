import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient, createServiceRoleClient } from '@/lib/supabase-server';
import { CourseGenerator } from '@zylnio/ai';
import { findVideosForModules } from '@zylnio/api';
import { v4 as uuidv4 } from 'uuid';

const generationStore = new Map<string, {
  status: 'analyzing' | 'roadmap' | 'lessons' | 'videos' | 'complete' | 'error';
  progress: number;
  error?: string;
  result?: { spaceId: string; moduleCount: number; lessonCount: number };
  createdAt: number;
}>();

export async function POST(request: NextRequest) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { goal, difficulty, dailyMinutes, userAnswers, spaceId } = await request.json();
  if (!goal) {
    return NextResponse.json({ error: 'Missing goal' }, { status: 400 });
  }

  const generationId = uuidv4();
  generationStore.set(generationId, { status: 'analyzing', progress: 0, createdAt: Date.now() });

  generateCourse(generationId, {
    goal,
    difficulty: difficulty || 'intermediate',
    dailyMinutes: dailyMinutes || 30,
    userId: user.id,
    userAnswers,
    resumeSpaceId: spaceId,
  }).catch((err) => {
    const entry = generationStore.get(generationId);
    if (entry) { entry.status = 'error'; entry.error = err.message; }
  });

  return NextResponse.json({ generationId });
}

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('id');
  if (!id || !generationStore.has(id)) {
    return NextResponse.json({ error: 'Generation not found' }, { status: 404 });
  }
  return NextResponse.json(generationStore.get(id));
}

async function generateCourse(
  id: string,
  input: {
    goal: string; difficulty: string; dailyMinutes: number; userId: string;
    userAnswers?: Record<number, string>; resumeSpaceId?: string;
  },
) {
  const supabase = createServiceRoleClient();
  const generator = new CourseGenerator();
  const entry = generationStore.get(id)!;
  const now = new Date().toISOString();

  try {
    const { data: existingUser } = await supabase
      .from('users').select('id').eq('id', input.userId).single();

    if (!existingUser) {
      await supabase.from('users').upsert({
        id: input.userId, email: input.userId, name: 'Learner',
        createdAt: now, updatedAt: now,
      });
    }

    if (input.userAnswers) {
      const refined = await generator.combineGoalWithAnswers(input.goal, input.userAnswers);
      input.goal = refined.goal;
      input.difficulty = refined.difficulty;
      input.dailyMinutes = refined.dailyMinutes;
    }

    entry.status = 'roadmap';
    entry.progress = 20;
    const modules = await generator.generateRoadmap({
      goal: input.goal,
      difficulty: input.difficulty,
      dailyMinutes: input.dailyMinutes,
    });

    let spaceId = input.resumeSpaceId;
    if (!spaceId) {
      spaceId = uuidv4();
      const { error: spaceError } = await supabase
        .from('learning_spaces').insert({
          id: spaceId, userId: input.userId, title: input.goal.slice(0, 100),
          goal: input.goal, difficulty: input.difficulty.toUpperCase(),
          status: 'ACTIVE', progressPercent: 0, createdAt: now, updatedAt: now,
        });
      if (spaceError) throw new Error(`Failed to create space: ${spaceError.message}`);
    }

    const moduleInserts = await Promise.all(
      modules.map((mod) =>
        supabase.from('modules').insert({
          id: uuidv4(), learningSpaceId: spaceId, title: mod.title,
          orderIndex: mod.orderIndex, estimatedHours: mod.estimatedHours,
          difficulty: input.difficulty.toUpperCase(), createdAt: now, updatedAt: now,
        }).select().single(),
      ),
    );
    const moduleRecords = moduleInserts.map((r) => r.data).filter(Boolean) as any[];

    entry.status = 'lessons';
    entry.progress = 40;

    const lessonTasks = modules.map(async (modDef, i) => {
      const mod = moduleRecords[i];
      if (!mod) return null;
      const lessonTitle = `${modDef.title} Overview`;
      try {
        const lesson = await generator.generateLesson(
          modDef.title, lessonTitle, modDef.description,
          input.goal, input.difficulty,
        );
        const { data: lessonRecord } = await supabase.from('lessons').insert({
          id: uuidv4(), moduleId: mod.id, title: lesson.title,
          orderIndex: 0, content: lesson.content,
          learningObjectives: lesson.learningObjectives,
          keyConcepts: lesson.keyConcepts, summary: lesson.summary,
          estimatedMinutes: lesson.estimatedMinutes,
          status: 'NOT_STARTED', createdAt: now, updatedAt: now,
        }).select().single();
        return lessonRecord;
      } catch (err: any) {
        console.warn(`Lesson '${lessonTitle}' for module '${modDef.title}' failed: ${err?.message}`);
        return null;
      }
    });

    const settled = await Promise.allSettled(lessonTasks);
    const allLessons = settled
      .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
      .map((r) => r.value)
      .filter(Boolean) as any[];

    entry.status = 'videos';
    entry.progress = 70;

    try {
      const moduleDefs = moduleRecords.map((mod, i) => ({
        title: mod.title,
        description: modules[i]?.description ?? '',
      }));

      entry.progress = 72;
      const moduleVideos = await findVideosForModules(input.goal, moduleDefs);
      entry.progress = 85;

      const moduleLessonMap = new Map<string, any>();
      for (const lesson of allLessons) {
        if (lesson) {
          const mod = moduleRecords.find((m: any) => m && m.id === lesson.moduleId);
          if (mod) moduleLessonMap.set(mod.title, lesson);
        }
      }

      let videoCount = 0;
      const videoInserts = [];
      for (let i = 0; i < moduleRecords.length; i++) {
        const mod = moduleRecords[i];
        if (!mod) continue;
        const lesson = moduleLessonMap.get(mod.title);
        if (!lesson) {
          console.warn(`No lesson found for module "${mod.title}" — video skipped`);
          continue;
        }
        const videos = moduleVideos.get(mod.title) ?? [];
        if (videos.length === 0) {
          console.warn(`No videos found for module: "${mod.title}"`);
          continue;
        }
        for (const video of videos.slice(0, 1)) {
          videoCount++;
          videoInserts.push(supabase.from('videos').insert({
            id: uuidv4(), lessonId: lesson.id, youtubeVideoId: video.videoId,
            title: video.title, channelName: video.channelName, channelId: video.channelId,
            durationSeconds: video.durationSeconds, thumbnailUrl: video.thumbnailUrl,
            relevanceScore: video.qualityScore, createdAt: now, updatedAt: now,
          }));
        }
      }
      if (videoInserts.length > 0) await Promise.all(videoInserts);
      console.log(`Inserted ${videoCount} videos for ${moduleRecords.length} modules`);
      entry.progress = 80;
    } catch (err: any) {
      console.warn('Video search failed (non-critical):', err?.message);
    }

    entry.status = 'complete';
    entry.progress = 100;
    entry.result = { spaceId: spaceId!, moduleCount: moduleRecords.length, lessonCount: allLessons.length };

    setTimeout(() => generationStore.delete(id), 3600000);
  } catch (error: any) {
    entry.status = 'error';
    entry.error = error.message || 'Generation failed';
  }
}

// Also export analyze endpoint for the pre-generation chat
export async function PUT(request: NextRequest) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { goal } = await request.json();
  if (!goal) {
    return NextResponse.json({ error: 'Missing goal' }, { status: 400 });
  }

  try {
    const generator = new CourseGenerator();
    const analysis = await generator.analyzeGoal(goal);
    return NextResponse.json(analysis);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Analysis failed' }, { status: 500 });
  }
}
