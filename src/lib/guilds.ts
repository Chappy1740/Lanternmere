import 'server-only';

import { cache } from 'react';
import { z } from 'zod';
import { getViewer } from '@/lib/hearth/context';
import { hasCompleteRows } from '@/lib/query-completeness';

const roleSchema = z.enum(['guild_master', 'officer', 'raid_leader', 'loot_council', 'recruiter']);
const membershipSchema = z.object({
  id: z.uuid(),
  guild_id: z.uuid(),
  guild_member_roles: z.array(z.object({ role: roleSchema, granted_at: z.string() })),
  guilds: z.object({
    id: z.uuid(),
    name: z.string(),
    description: z.string().nullable(),
    member_portal_enabled: z.boolean(),
    created_by: z.uuid(),
  }),
});

export type GuildRole = z.infer<typeof roleSchema>;
export type GuildMembership = z.infer<typeof membershipSchema> & { verified: boolean };

export const getGuildMemberships = cache(async () => {
  const { supabase, user } = await getViewer();
  const { data, error } = await supabase
    .from('guild_members')
    .select(
      'id, guild_id, guilds!inner(id, name, description, member_portal_enabled, created_by), guild_member_roles(role, granted_at)',
    )
    .eq('profile_id', user.id)
    .order('joined_at', { ascending: true })
    .order('id', { ascending: true });
  const parsed = z.array(membershipSchema).safeParse(data);
  if (error || !parsed.success) throw new Error('Unable to verify Guild membership.');
  if (!parsed.data.length) return [] as GuildMembership[];
  const { data: claims, error: claimError } = await supabase
    .from('guild_verified_claims')
    .select('guild_id, profile_id, claimed_at, expires_at')
    .in(
      'guild_id',
      parsed.data.map((membership) => membership.guild_id),
    );
  const verifiedClaims = z
    .array(
      z.object({
        guild_id: z.uuid(),
        profile_id: z.uuid(),
        claimed_at: z.string(),
        expires_at: z.string(),
      }),
    )
    .safeParse(claims);
  if (claimError || !verifiedClaims.success) throw new Error('Unable to verify Guild authority.');
  const byGuild = new Map(verifiedClaims.data.map((claim) => [claim.guild_id, claim]));
  const now = Date.now();
  return parsed.data.map((membership) => {
    const claim = byGuild.get(membership.guild_id);
    const verified = !!claim && Date.parse(claim.expires_at) > now;
    return {
      ...membership,
      verified,
      guild_member_roles: verified
        ? membership.guild_member_roles.filter(({ role, granted_at }) =>
            role === 'guild_master'
              ? claim.profile_id === user.id
              : Date.parse(granted_at) >= Date.parse(claim.claimed_at),
          )
        : [],
    };
  });
});

export function isGuildLeadership(roles: GuildRole[]) {
  return roles.some((role) => ['guild_master', 'officer', 'raid_leader'].includes(role));
}

export function guildRoleLabel(role: GuildRole) {
  return {
    guild_master: 'Guild Master',
    officer: 'Officer',
    raid_leader: 'Raid Leader',
    loot_council: 'Loot Council',
    recruiter: 'Recruiter',
  }[role];
}

const guildMemberSchema = z.object({
  id: z.uuid(),
  profile_id: z.uuid(),
  joined_at: z.string(),
  profiles: z.object({ display_name: z.string() }).nullable(),
  guild_member_roles: z.array(z.object({ role: roleSchema, granted_at: z.string() })),
});

export type GuildMember = z.infer<typeof guildMemberSchema>;

export async function loadGuildMembers(guildId: string, requireComplete = false) {
  const { supabase } = await getViewer();
  let query = supabase
    .from('guild_members')
    .select(
      'id, profile_id, joined_at, profiles(display_name), guild_member_roles(role, granted_at)',
      requireComplete ? { count: 'exact' } : {},
    )
    .eq('guild_id', guildId)
    .order('joined_at', { ascending: true })
    .order('id', { ascending: true });
  if (requireComplete) query = query.limit(1000);
  const result = await query;
  if (requireComplete && !hasCompleteRows(result, 1000)) return null;
  const { data, error } = result;
  const parsed = z.array(guildMemberSchema).safeParse(data);
  if (error || !parsed.success) return null;
  const { data: claim, error: claimError } = await supabase
    .from('guild_verified_claims')
    .select('profile_id, claimed_at, expires_at')
    .eq('guild_id', guildId)
    .maybeSingle();
  if (claimError) return null;
  const verified = claim && Date.parse(claim.expires_at) > Date.now();
  return parsed.data.map((member) => ({
    ...member,
    guild_member_roles: verified
      ? member.guild_member_roles.filter(({ role, granted_at }) =>
          role === 'guild_master'
            ? claim.profile_id === member.profile_id
            : Date.parse(granted_at) >= Date.parse(claim.claimed_at),
        )
      : [],
  }));
}

const ownGuildCharacterSchema = z.object({
  id: z.uuid(),
  character_name: z.string(),
  realm_slug: z.string(),
  class: z.string().nullable(),
  character_guild_sharing: z.array(
    z.object({ guild_id: z.uuid(), visibility: z.enum(['leadership', 'members']) }),
  ),
});
export async function loadOwnGuildCharacters(_guildId: string) {
  const { supabase, user } = await getViewer();
  const { data, error } = await supabase
    .from('characters')
    .select(
      'id, character_name, realm_slug, class, character_guild_sharing(visibility, guild_id), games!inner(slug)',
    )
    .eq('profile_id', user.id)
    .eq('games.slug', 'wow')
    .order('character_name');
  const parsed = z.array(ownGuildCharacterSchema).safeParse(data);
  return error || !parsed.success ? [] : parsed.data;
}

export async function loadGuildReadiness(guildId: string) {
  const { supabase } = await getViewer();
  const { data, error } = await supabase
    .from('characters')
    .select(
      'id, profile_id, character_name, realm_slug, class, character_guild_sharing!inner(visibility, guild_id), character_snapshots(source, last_refreshed_at, snapshot_data)',
    )
    .eq('character_guild_sharing.guild_id', guildId)
    .order('character_name');
  const parsed = z
    .array(
      z.object({
        id: z.uuid(),
        profile_id: z.uuid(),
        character_name: z.string(),
        realm_slug: z.string(),
        class: z.string().nullable(),
        character_guild_sharing: z.array(
          z.object({ visibility: z.enum(['leadership', 'members']), guild_id: z.uuid() }),
        ),
        character_snapshots: z.array(
          z.object({
            source: z.string(),
            last_refreshed_at: z.string(),
            snapshot_data: z
              .object({ active_spec: z.object({ name: z.string() }).optional() })
              .passthrough(),
          }),
        ),
      }),
    )
    .safeParse(data);
  return error || !parsed.success ? null : parsed.data;
}

const rosterEntrySchema = z.object({
  blizzard_character_id: z.number().int(),
  character_name: z.string(),
  realm_slug: z.string(),
  class_name: z.string().nullable(),
  rank_index: z.number().int(),
  source_refreshed_at: z.string(),
});
const rosterSnapshotSchema = z.object({
  guild_name: z.string(),
  realm_slug: z.string(),
  region: z.string(),
  refreshed_at: z.string(),
  source_url: z.string().url(),
  failure_message: z.string().nullable(),
});

export function isGuildRosterSnapshotFresh(refreshedAt: string, now = Date.now()) {
  const refreshed = Date.parse(refreshedAt);
  return Number.isFinite(refreshed) && now - refreshed < 24 * 60 * 60 * 1000;
}

export async function loadGuildRoster(
  guildId: string,
  sort: 'rank' | 'name' | 'class' = 'rank',
  page = 1,
) {
  const { supabase } = await getViewer();
  const start = (page - 1) * 50;
  const [snapshot, entries] = await Promise.all([
    supabase
      .from('guild_blizzard_roster_snapshots')
      .select('guild_name, realm_slug, region, refreshed_at, source_url, failure_message')
      .eq('guild_id', guildId)
      .maybeSingle(),
    (() => {
      const query = supabase
        .from('guild_roster_entries')
        .select(
          'blizzard_character_id, character_name, realm_slug, class_name, rank_index, source_refreshed_at',
          { count: 'exact' },
        )
        .eq('guild_id', guildId);
      return sort === 'name'
        ? query
            .order('character_name')
            .order('blizzard_character_id')
            .range(start, start + 49)
        : sort === 'class'
          ? query
              .order('class_name')
              .order('character_name')
              .order('blizzard_character_id')
              .range(start, start + 49)
          : query
              .order('rank_index')
              .order('character_name')
              .order('blizzard_character_id')
              .range(start, start + 49);
    })(),
  ]);
  const parsedSnapshot = rosterSnapshotSchema.safeParse(snapshot.data);
  const parsedEntries = z.array(rosterEntrySchema).safeParse(entries.data);
  return snapshot.error || entries.error || !parsedSnapshot.success || !parsedEntries.success
    ? null
    : { snapshot: parsedSnapshot.data, entries: parsedEntries.data, total: entries.count ?? 0 };
}

export async function loadGuildRankLabels(guildId: string) {
  const { supabase } = await getViewer();
  const { data } = await supabase
    .from('guild_rank_labels')
    .select('rank_index, label')
    .eq('guild_id', guildId);
  return new Map(
    z.array(z.object({ rank_index: z.number().int(), label: z.string() })).safeParse(data).success
      ? (data as { rank_index: number; label: string }[]).map((row) => [row.rank_index, row.label])
      : [],
  );
}

const guildRaidOperationSchema = z.object({
  id: z.uuid(),
  event_id: z.uuid(),
  title: z.string(),
  activity_type: z.string().nullable(),
  event_date: z.string(),
  event_time: z.string().nullable(),
  difficulty: z.string().nullable(),
  operational_notes: z.string(),
  authorized_at: z.string(),
});
const guildRaidLootOperationSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  event_date: z.string(),
  event_time: z.string().nullable(),
});
export type GuildRaidLootOperation = z.infer<typeof guildRaidLootOperationSchema>;
const guildRaidOperationMemberSchema = z.object({
  id: z.uuid(),
  operation_id: z.uuid(),
  guild_member_id: z.uuid(),
  planning_status: z.enum(['selected', 'bench']),
  raid_role: z.enum(['tank', 'healer', 'dps']),
  character_id: z.uuid().nullable(),
});
const guildRaidAssignmentSchema = z.object({
  id: z.uuid(),
  operation_id: z.uuid(),
  title: z.string(),
  details: z.string(),
  assigned_guild_member_id: z.uuid().nullable(),
});
const guildRaidAttendanceSchema = z.object({
  id: z.uuid(),
  operation_id: z.uuid(),
  guild_member_id: z.uuid(),
  attendance_status: z.enum(['invited', 'confirmed', 'attended', 'late', 'absent', 'benched']),
  context_note: z.string(),
});
export type GuildRaidOperation = z.infer<typeof guildRaidOperationSchema>;
export type GuildRaidOperationMember = z.infer<typeof guildRaidOperationMemberSchema>;
export type GuildRaidAssignment = z.infer<typeof guildRaidAssignmentSchema>;
export type GuildRaidAttendance = z.infer<typeof guildRaidAttendanceSchema>;

const guildRaidEncounterSchema = z.object({
  id: z.uuid(),
  operation_id: z.uuid(),
  title: z.string(),
  encounter_order: z.number().int(),
  strategy: z.string(),
  visibility: z.literal('leadership'),
  created_by: z.uuid(),
  updated_by: z.uuid(),
  created_at: z.string(),
  updated_at: z.string(),
});
const guildRaidEncounterDirectiveSchema = z.object({
  id: z.uuid(),
  encounter_id: z.uuid(),
  directive_type: z.enum(['assignment', 'interrupt', 'cooldown', 'marker', 'note']),
  title: z.string(),
  details: z.string(),
  assigned_guild_member_id: z.uuid().nullable(),
  directive_order: z.number().int(),
  visibility: z.literal('leadership'),
  created_by: z.uuid(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type GuildRaidEncounter = z.infer<typeof guildRaidEncounterSchema>;
export type GuildRaidEncounterDirective = z.infer<typeof guildRaidEncounterDirectiveSchema>;
const guildRaidLootDropSchema = z.object({
  id: z.uuid(),
  operation_id: z.uuid(),
  item_name: z.string(),
  item_level: z.number().int().nullable(),
  equipment_slot: z.string(),
  source_note: z.string(),
});
const guildRaidLootCandidateSchema = z.object({
  id: z.uuid(),
  loot_drop_id: z.uuid(),
  guild_member_id: z.uuid().nullable(),
  member_label: z.string(),
  interest: z.enum(['need', 'offspec', 'pass']),
  factual_context: z.string(),
});
const guildRaidLootVoteSchema = z.object({
  id: z.uuid(),
  loot_drop_id: z.uuid(),
  candidate_id: z.uuid(),
  voter_id: z.uuid(),
  rationale: z.string(),
});
const guildRaidLootAwardSchema = z.object({
  id: z.uuid(),
  loot_drop_id: z.uuid(),
  candidate_id: z.uuid(),
  reason: z.string(),
  awarded_by: z.uuid(),
  awarded_at: z.string(),
});
export type GuildRaidLootDrop = z.infer<typeof guildRaidLootDropSchema>;
export type GuildRaidLootCandidate = z.infer<typeof guildRaidLootCandidateSchema>;
export type GuildRaidLootVote = z.infer<typeof guildRaidLootVoteSchema>;
export type GuildRaidLootAward = z.infer<typeof guildRaidLootAwardSchema>;

const guildRaidAuditSchema = z.object({
  id: z.uuid(),
  action: z.string(),
  actor_id: z.uuid().nullable(),
  created_at: z.string(),
});
export type GuildRaidAuditEvent = z.infer<typeof guildRaidAuditSchema>;

export async function loadGuildRaidAudit(guildId: string) {
  const { supabase } = await getViewer();
  const [raid, loot] = await Promise.all([
    supabase
      .from('guild_audit_events')
      .select('id, action, actor_id, created_at')
      .eq('guild_id', guildId)
      .like('action', 'guild.raid_%')
      .order('created_at', { ascending: false })
      .limit(30),
    supabase
      .from('guild_audit_events')
      .select('id, action, actor_id, created_at')
      .eq('guild_id', guildId)
      .like('action', 'guild.loot_%')
      .order('created_at', { ascending: false })
      .limit(30),
  ]);
  const parsedRaid = z.array(guildRaidAuditSchema).safeParse(raid.data);
  const parsedLoot = z.array(guildRaidAuditSchema).safeParse(loot.data);
  if (raid.error || loot.error || !parsedRaid.success || !parsedLoot.success) return null;
  return [...parsedRaid.data, ...parsedLoot.data]
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .slice(0, 30);
}

export async function loadGuildRaidOperations(
  guildId: string,
  requireComplete = false,
  selectedOperationId?: string | null,
) {
  const { supabase } = await getViewer();
  let query = supabase.rpc(
    'list_guild_raid_operations',
    { p_guild_id: guildId },
    requireComplete ? { count: 'exact' } : {},
  );
  if (requireComplete) query = query.limit(1000);
  const result = await query;
  if (requireComplete && !hasCompleteRows(result, 1000)) return null;
  const { data, error } = result;
  const operations = z.array(guildRaidOperationSchema).safeParse(data);
  if (error || !operations.success) return null;
  const ids = operations.data
    .filter(
      (operation) => selectedOperationId === undefined || operation.id === selectedOperationId,
    )
    .map((operation) => operation.id);
  if (!ids.length)
    return { operations: operations.data, members: [], assignments: [], attendance: [] };
  let memberQuery = supabase
    .from('guild_raid_operation_members')
    .select(
      'id, operation_id, guild_member_id, planning_status, raid_role, character_id',
      requireComplete ? { count: 'exact' } : {},
    )
    .in('operation_id', ids)
    .order('id');
  if (requireComplete) memberQuery = memberQuery.limit(1000);
  const [members, assignments, attendance] = await Promise.all([
    memberQuery,
    requireComplete
      ? Promise.resolve({ data: [], error: null, count: 0 })
      : supabase
          .from('guild_raid_assignments')
          .select('id, operation_id, title, details, assigned_guild_member_id')
          .in('operation_id', ids),
    requireComplete
      ? Promise.resolve({ data: [], error: null, count: 0 })
      : supabase
          .from('guild_raid_attendance')
          .select('id, operation_id, guild_member_id, attendance_status, context_note')
          .in('operation_id', ids),
  ]);
  if (requireComplete && !hasCompleteRows(members, 1000)) return null;
  const parsedMembers = z.array(guildRaidOperationMemberSchema).safeParse(members.data);
  const parsedAssignments = z.array(guildRaidAssignmentSchema).safeParse(assignments.data);
  const parsedAttendance = z.array(guildRaidAttendanceSchema).safeParse(attendance.data);
  return members.error ||
    assignments.error ||
    attendance.error ||
    !parsedMembers.success ||
    !parsedAssignments.success ||
    !parsedAttendance.success
    ? null
    : {
        operations: operations.data,
        members: parsedMembers.data,
        assignments: parsedAssignments.data,
        attendance: parsedAttendance.data,
      };
}

export async function loadGuildRaidEncounters(operationId: string) {
  const { supabase } = await getViewer();
  const encounters = await supabase
    .from('guild_raid_encounters')
    .select(
      'id, operation_id, title, encounter_order, strategy, visibility, created_by, updated_by, created_at, updated_at',
    )
    .eq('operation_id', operationId)
    .order('encounter_order')
    .order('created_at');
  const parsedEncounters = z.array(guildRaidEncounterSchema).safeParse(encounters.data);
  if (encounters.error || !parsedEncounters.success) return null;
  const encounterIds = parsedEncounters.data.map((encounter) => encounter.id);
  if (!encounterIds.length) return { encounters: parsedEncounters.data, directives: [] };
  const directives = await supabase
    .from('guild_raid_encounter_directives')
    .select(
      'id, encounter_id, directive_type, title, details, assigned_guild_member_id, directive_order, visibility, created_by, created_at, updated_at',
    )
    .in('encounter_id', encounterIds)
    .order('directive_order')
    .order('created_at');
  const parsedDirectives = z.array(guildRaidEncounterDirectiveSchema).safeParse(directives.data);
  if (directives.error || !parsedDirectives.success) return null;
  return {
    encounters: parsedEncounters.data,
    directives: parsedDirectives.data,
  };
}

export async function loadGuildRaidLoot(operationId: string) {
  const { supabase } = await getViewer();
  const drops = await supabase
    .from('guild_raid_loot_drops')
    .select('id, operation_id, item_name, item_level, equipment_slot, source_note')
    .eq('operation_id', operationId)
    .order('created_at');
  const parsedDrops = z.array(guildRaidLootDropSchema).safeParse(drops.data);
  if (drops.error || !parsedDrops.success) return null;
  const ids = parsedDrops.data.map((drop) => drop.id);
  if (!ids.length) return { drops: parsedDrops.data, candidates: [], votes: [], awards: [] };
  const [candidates, votes, awards] = await Promise.all([
    supabase
      .from('guild_raid_loot_candidates')
      .select('id, loot_drop_id, guild_member_id, member_label, interest, factual_context')
      .in('loot_drop_id', ids),
    supabase
      .from('guild_raid_loot_votes')
      .select('id, loot_drop_id, candidate_id, voter_id, rationale')
      .in('loot_drop_id', ids),
    supabase
      .from('guild_raid_loot_awards')
      .select('id, loot_drop_id, candidate_id, reason, awarded_by, awarded_at')
      .in('loot_drop_id', ids),
  ]);
  const parsedCandidates = z.array(guildRaidLootCandidateSchema).safeParse(candidates.data),
    parsedVotes = z.array(guildRaidLootVoteSchema).safeParse(votes.data),
    parsedAwards = z.array(guildRaidLootAwardSchema).safeParse(awards.data);
  return candidates.error ||
    votes.error ||
    awards.error ||
    !parsedCandidates.success ||
    !parsedVotes.success ||
    !parsedAwards.success
    ? null
    : {
        drops: parsedDrops.data,
        candidates: parsedCandidates.data,
        votes: parsedVotes.data,
        awards: parsedAwards.data,
      };
}

export async function loadGuildRaidLootOperations(guildId: string) {
  const { supabase } = await getViewer();
  const { data, error } = await supabase.rpc('list_guild_raid_loot_operations', {
    p_guild_id: guildId,
  });
  const parsed = z.array(guildRaidLootOperationSchema).safeParse(data);
  return error || !parsed.success ? null : parsed.data;
}
