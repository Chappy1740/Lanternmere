'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
export type LegendState = { error: string | null; success: string | null };
const id = z.uuid();
const achievementInput = z.object({
  lodgeId: z.uuid(),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000),
  achievedAt: z.string().refine((v) => !v || !Number.isNaN(Date.parse(v))),
  characterId: z.uuid().or(z.literal('')),
});
const chronicleInput = z.object({
  lodgeId: z.uuid(),
  title: z.string().trim().max(160),
  body: z.string().trim().min(1).max(8000),
});
async function session() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    return error || !user ? null : { supabase, user };
  } catch {
    return null;
  }
}
function refresh() {
  revalidatePath('/hall-of-legends');
  revalidatePath('/hall-of-legends/[id]', 'page');
  revalidatePath('/chronicles');
  revalidatePath('/chronicles/[id]', 'page');
  revalidatePath('/hearth');
}
function achievementData(formData: FormData) {
  return achievementInput.safeParse({
    lodgeId: formData.get('lodgeId'),
    title: formData.get('title'),
    description: formData.get('description'),
    achievedAt: formData.get('achievedAt'),
    characterId: formData.get('characterId'),
  });
}
function chronicleData(formData: FormData) {
  return chronicleInput.safeParse({
    lodgeId: formData.get('lodgeId'),
    title: formData.get('title'),
    body: formData.get('body'),
  });
}
export async function createAchievement(_: LegendState, formData: FormData): Promise<LegendState> {
  const input = achievementData(formData);
  const current = await session();
  if (!input.success)
    return { error: 'Check the accomplishment details and try again.', success: null };
  if (!current)
    return { error: 'Please sign in before recording an accomplishment.', success: null };
  const { error } = await current.supabase
    .from('achievements')
    .insert({
      lodge_id: input.data.lodgeId,
      created_by: current.user.id,
      title: input.data.title,
      description: input.data.description || null,
      achieved_at: input.data.achievedAt || null,
      character_id: input.data.characterId || null,
      source: 'manual',
    });
  if (error)
    return {
      error: 'The accomplishment could not be recorded. Check your Lodge access and try again.',
      success: null,
    };
  refresh();
  redirect(`/hall-of-legends?lodge=${input.data.lodgeId}`);
}
export async function createChronicle(_: LegendState, formData: FormData): Promise<LegendState> {
  const input = chronicleData(formData);
  const current = await session();
  if (!input.success) return { error: 'Add a title or story before saving.', success: null };
  if (!current) return { error: 'Please sign in before writing a Chronicle.', success: null };
  const { error } = await current.supabase
    .from('chronicle_entries')
    .insert({
      lodge_id: input.data.lodgeId,
      author_id: current.user.id,
      title: input.data.title || null,
      body: input.data.body,
    });
  if (error)
    return {
      error: 'The Chronicle could not be saved. Check your Lodge access and try again.',
      success: null,
    };
  refresh();
  redirect(`/chronicles?lodge=${input.data.lodgeId}`);
}
export async function updateAchievement(_: LegendState, formData: FormData): Promise<LegendState> {
  const input = achievementData(formData);
  const parsed = id.safeParse(formData.get('id'));
  const current = await session();
  if (!input.success || !parsed.success || !current)
    return { error: 'Check the accomplishment details and try again.', success: null };
  const { error } = await current.supabase
    .from('achievements')
    .update({
      title: input.data.title,
      description: input.data.description || null,
      achieved_at: input.data.achievedAt || null,
      character_id: input.data.characterId || null,
    })
    .eq('id', parsed.data)
    .eq('lodge_id', input.data.lodgeId);
  if (error) return { error: 'The accomplishment could not be updated.', success: null };
  refresh();
  return { error: null, success: 'Accomplishment updated.' };
}
export async function updateChronicle(_: LegendState, formData: FormData): Promise<LegendState> {
  const input = chronicleData(formData);
  const parsed = id.safeParse(formData.get('id'));
  const current = await session();
  if (!input.success || !parsed.success || !current)
    return { error: 'Check the Chronicle and try again.', success: null };
  const { error } = await current.supabase
    .from('chronicle_entries')
    .update({ title: input.data.title || null, body: input.data.body })
    .eq('id', parsed.data)
    .eq('lodge_id', input.data.lodgeId);
  if (error) return { error: 'The Chronicle could not be updated.', success: null };
  refresh();
  return { error: null, success: 'Chronicle updated.' };
}
export async function deleteAchievement(_: LegendState, formData: FormData): Promise<LegendState> {
  const parsed = id.safeParse(formData.get('id'));
  const current = await session();
  if (!parsed.success || !current)
    return { error: 'This accomplishment is not available.', success: null };
  const { error } = await current.supabase.from('achievements').delete().eq('id', parsed.data);
  if (error) return { error: 'The accomplishment could not be removed.', success: null };
  refresh();
  return { error: null, success: 'Accomplishment removed.' };
}
export async function deleteChronicle(_: LegendState, formData: FormData): Promise<LegendState> {
  const parsed = id.safeParse(formData.get('id'));
  const current = await session();
  if (!parsed.success || !current)
    return { error: 'This Chronicle is not available.', success: null };
  const { error } = await current.supabase.from('chronicle_entries').delete().eq('id', parsed.data);
  if (error) return { error: 'The Chronicle could not be removed.', success: null };
  refresh();
  return { error: null, success: 'Chronicle removed.' };
}
