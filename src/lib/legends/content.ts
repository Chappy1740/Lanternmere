import 'server-only';
import { z } from 'zod';
import type { createClient } from '@/lib/supabase/server';

const achievement = z.object({
  id: z.uuid(),
  lodge_id: z.uuid(),
  character_id: z.uuid().nullable(),
  created_by: z.uuid(),
  title: z.string(),
  description: z.string().nullable(),
  achieved_at: z.string().nullable(),
  source: z.enum(['blizzard', 'manual']),
  created_at: z.string(),
});
const chronicle = z.object({
  id: z.uuid(),
  lodge_id: z.uuid(),
  author_id: z.uuid(),
  title: z.string().nullable(),
  body: z.string().nullable(),
  image_url: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type Achievement = z.infer<typeof achievement>;
export type Chronicle = z.infer<typeof chronicle>;
type Client = Awaited<ReturnType<typeof createClient>>;
async function rows<T>(
  schema: z.ZodType<T>,
  query: () => PromiseLike<{ data: unknown; error: unknown }>,
) {
  try {
    const result = await query();
    const parsed = z.array(schema).safeParse(result.data);
    return result.error || !parsed.success ? null : parsed.data;
  } catch {
    return null;
  }
}
export async function loadAchievements(supabase: Client, lodgeId: string) {
  return rows(achievement, () =>
    supabase
      .from('achievements')
      .select('id,lodge_id,character_id,created_by,title,description,achieved_at,source,created_at')
      .eq('lodge_id', lodgeId)
      .order('achieved_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false }),
  );
}
export async function loadChronicles(supabase: Client, lodgeId: string) {
  return rows(chronicle, () =>
    supabase
      .from('chronicle_entries')
      .select('id,lodge_id,author_id,title,body,image_url,created_at,updated_at')
      .eq('lodge_id', lodgeId)
      .order('created_at', { ascending: false }),
  );
}
export async function loadAchievement(supabase: Client, id: string, lodgeId: string) {
  const all = await rows(achievement, () =>
    supabase
      .from('achievements')
      .select('id,lodge_id,character_id,created_by,title,description,achieved_at,source,created_at')
      .eq('id', id)
      .eq('lodge_id', lodgeId),
  );
  return all?.[0] ?? null;
}
export async function loadChronicle(supabase: Client, id: string, lodgeId: string) {
  const all = await rows(chronicle, () =>
    supabase
      .from('chronicle_entries')
      .select('id,lodge_id,author_id,title,body,image_url,created_at,updated_at')
      .eq('id', id)
      .eq('lodge_id', lodgeId),
  );
  return all?.[0] ?? null;
}
