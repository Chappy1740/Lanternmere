import 'server-only';
import { z } from 'zod';
import { getViewer } from '@/lib/hearth/context';
import { hasCompleteRows } from '@/lib/query-completeness';
import {
  buildProgressRows,
  weeklyReportSchema,
  weeklyRequirementSchema,
} from '@/lib/weekly-raider-progress';

export const reportColumns =
  'id, character_id, reset_on, mythic_run_levels, weekly_raid_bosses, raid_vault_slots, dungeon_vault_slots, world_vault_slots, reported_at';
const characterSchema = z.object({
  id: z.uuid(),
  profile_id: z.uuid(),
  character_name: z.string(),
  realm_slug: z.string(),
  region: z.string(),
  class: z.string().nullable(),
  character_snapshots: z.array(
    z.object({
      source: z.string(),
      last_refreshed_at: z.string(),
      snapshot_data: z.unknown(),
    }),
  ),
});
const summaryCharacterSchema = characterSchema.extend({
  character_snapshots: z
    .array(
      z.object({
        source: z.string(),
        last_refreshed_at: z.string(),
        equipped_item_level: z.number().nonnegative().nullable().catch(null),
      }),
    )
    .max(1),
});

export async function loadWeeklyRequirement(
  guildId: string,
  operationId: string | null,
  region: string,
  resetOn: string,
) {
  const { supabase } = await getViewer();
  const result = await supabase
    .from('guild_weekly_requirements')
    .select('id, mythic_runs_required, minimum_key_level, raid_bosses_required, updated_at')
    .eq('guild_id', guildId)
    .eq('scope_key', operationId ?? 'guild')
    .eq('region', region)
    .eq('reset_on', resetOn)
    .maybeSingle();
  const parsed = weeklyRequirementSchema.nullable().safeParse(result.data);
  return result.error || !parsed.success
    ? { ok: false as const }
    : { ok: true as const, requirement: parsed.data };
}

// Leadership is verified by the page. Cookie-client RLS remains a second boundary.
// Return one small Blizzard projection per character, never all stored snapshots.
export async function loadSharedWeeklyProgress(
  guildId: string,
  region: string,
  resetOn: string,
  characterIds?: string[],
) {
  if (characterIds && !characterIds.length) return { characters: [], reports: [] };
  const { supabase } = await getViewer();
  let characterQuery = supabase
    .from('characters')
    .select(
      'id, profile_id, character_name, realm_slug, region, class, character_guild_sharing!inner(guild_id), character_snapshots(source, last_refreshed_at, equipped_item_level:snapshot_data->equipped_item_level), games!inner(slug)',
      { count: 'exact' },
    )
    .eq('character_guild_sharing.guild_id', guildId)
    .eq('games.slug', 'wow')
    .eq('region', region)
    .eq('character_snapshots.source', 'blizzard')
    .lte('character_snapshots.last_refreshed_at', new Date().toISOString())
    .order('last_refreshed_at', { referencedTable: 'character_snapshots', ascending: false })
    .order('id', { referencedTable: 'character_snapshots', ascending: false })
    .limit(1, { referencedTable: 'character_snapshots' })
    .order('character_name')
    .order('id')
    .limit(1000);
  let sharedQuery = supabase
    .from('guild_vault_sharing')
    .select(`vault_progress_id, weekly_vault_progress!inner(${reportColumns})`, { count: 'exact' })
    .eq('guild_id', guildId)
    .eq('weekly_vault_progress.reset_on', resetOn)
    .order('id')
    .limit(1000);
  if (characterIds) {
    characterQuery = characterQuery.in('id', characterIds);
    sharedQuery = sharedQuery.in('weekly_vault_progress.character_id', characterIds);
  }
  const [characters, shared] = await Promise.all([characterQuery, sharedQuery]);
  const parsedCharacters = z.array(summaryCharacterSchema).max(1000).safeParse(characters.data);
  const parsedShared = z
    .array(z.object({ weekly_vault_progress: weeklyReportSchema }))
    .max(1000)
    .safeParse(shared.data);
  if (
    !hasCompleteRows(characters, 1000) ||
    !hasCompleteRows(shared, 1000) ||
    !parsedCharacters.success ||
    !parsedShared.success
  )
    return null;
  return {
    characters: parsedCharacters.data.map((character) => ({
      ...character,
      character_snapshots: character.character_snapshots.map((snapshot) => ({
        source: snapshot.source,
        last_refreshed_at: snapshot.last_refreshed_at,
        snapshot_data: { equipped_item_level: snapshot.equipped_item_level ?? undefined },
      })),
    })),
    reports: parsedShared.data.map((row) => row.weekly_vault_progress),
  };
}

export async function loadOwnWeeklyProgress(guildId: string, region: string, resetOn: string) {
  const { supabase, user } = await getViewer();
  const characters = await supabase
    .from('characters')
    .select(
      'id, character_name, realm_slug, character_guild_sharing(guild_id), games!inner(slug)',
      { count: 'exact' },
    )
    .eq('profile_id', user.id)
    .eq('region', region)
    .eq('games.slug', 'wow')
    .eq('character_guild_sharing.guild_id', guildId)
    .order('character_name')
    .order('id')
    .limit(100);
  const parsed = z
    .array(
      z.object({
        id: z.uuid(),
        character_name: z.string(),
        realm_slug: z.string(),
        character_guild_sharing: z.array(z.object({ guild_id: z.uuid() })).max(1),
      }),
    )
    .max(100)
    .safeParse(characters.data);
  if (!hasCompleteRows(characters, 100) || !parsed.success) return null;
  if (!parsed.data.length)
    return {
      characters: [],
      reports: [],
      sharedIds: [] as string[],
      sharedElsewhereIds: [] as string[],
    };
  const reports = await supabase
    .from('weekly_vault_progress')
    .select(reportColumns, { count: 'exact' })
    .eq('profile_id', user.id)
    .eq('reset_on', resetOn)
    .in(
      'character_id',
      parsed.data.map((row) => row.id),
    )
    .order('id')
    .limit(100);
  const parsedReports = z.array(weeklyReportSchema).max(100).safeParse(reports.data);
  if (!hasCompleteRows(reports, 100) || !parsedReports.success) return null;
  if (!parsedReports.data.length)
    return {
      characters: parsed.data,
      reports: [],
      sharedIds: [] as string[],
      sharedElsewhereIds: [] as string[],
    };
  const sharing = await supabase
    .from('guild_vault_sharing')
    .select('vault_progress_id, guild_id', { count: 'exact' })
    .eq('profile_id', user.id)
    .in(
      'vault_progress_id',
      parsedReports.data.map((row) => row.id),
    )
    .order('id')
    .limit(1000);
  const parsedSharing = z
    .array(z.object({ vault_progress_id: z.uuid(), guild_id: z.uuid() }))
    .max(1000)
    .safeParse(sharing.data);
  if (!hasCompleteRows(sharing, 1000) || !parsedSharing.success) return null;
  return {
    characters: parsed.data,
    reports: parsedReports.data,
    sharedIds: parsedSharing.data
      .filter((row) => row.guild_id === guildId)
      .map((row) => row.vault_progress_id),
    sharedElsewhereIds: parsedSharing.data
      .filter((row) => row.guild_id !== guildId)
      .map((row) => row.vault_progress_id),
  };
}

// The Server Action verifies leadership. Every read also rechecks character
// sharing, current owner membership and selected raid scope with cookie RLS.
export async function loadSharedWeeklyRaiderDetails(input: {
  guildId: string;
  characterId: string;
  region: string;
  operationId: string | null;
  resetOn: string;
  weekStartsAt: string;
  weekEndsAt: string;
}) {
  const { supabase } = await getViewer();
  const result = await supabase
    .from('characters')
    .select(
      'id, profile_id, character_name, realm_slug, region, class, character_guild_sharing!inner(guild_id), character_snapshots(source, last_refreshed_at, snapshot_data), games!inner(slug)',
    )
    .eq('id', input.characterId)
    .eq('region', input.region)
    .eq('games.slug', 'wow')
    .eq('character_guild_sharing.guild_id', input.guildId)
    .eq('character_snapshots.source', 'blizzard')
    .lte('character_snapshots.last_refreshed_at', new Date().toISOString())
    .order('last_refreshed_at', { referencedTable: 'character_snapshots', ascending: false })
    .order('id', { referencedTable: 'character_snapshots', ascending: false })
    .limit(1, { referencedTable: 'character_snapshots' })
    .maybeSingle();
  const character = characterSchema.safeParse(result.data);
  if (result.error || !character.success) return null;
  const membership = await supabase
    .from('guild_members')
    .select('id')
    .eq('guild_id', input.guildId)
    .eq('profile_id', character.data.profile_id)
    .maybeSingle();
  const member = z.object({ id: z.uuid() }).safeParse(membership.data);
  if (membership.error || !member.success) return null;
  if (input.operationId) {
    const operation = await supabase
      .from('guild_raid_operations')
      .select('id')
      .eq('id', input.operationId)
      .eq('guild_id', input.guildId)
      .maybeSingle();
    const selection = await supabase
      .from('guild_raid_operation_members')
      .select('id')
      .eq('operation_id', input.operationId)
      .eq('guild_member_id', member.data.id)
      .eq('character_id', input.characterId)
      .in('planning_status', ['selected', 'bench'])
      .maybeSingle();
    if (operation.error || !operation.data || selection.error || !selection.data) return null;
  }
  const row = buildProgressRows({
    members: [{ id: member.data.id, profile_id: character.data.profile_id, name: '' }],
    characters: [character.data],
    reports: [],
    requirement: null,
    selection: null,
    region: input.region,
    resetOn: input.resetOn,
    weekStartsAt: input.weekStartsAt,
    weekEndsAt: input.weekEndsAt,
  })[0];
  if (!row) return null;
  return {
    snapshotAt: row.snapshotAt,
    snapshotStale: row.snapshotStale,
    equipment: row.equipment,
    observedBosses: row.observedBosses,
    observedRuns: row.observedRuns,
  };
}
