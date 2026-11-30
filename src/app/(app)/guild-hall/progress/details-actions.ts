'use server';

import { z } from 'zod';
import { getGuildMemberships, isGuildLeadership } from '@/lib/guilds';
import { loadSharedWeeklyRaiderDetails } from '@/lib/guild-weekly-progress';
import { weeklyResetForRegion } from '@/lib/war-table';
import type { WeeklyRaiderDetailsResult } from '@/lib/weekly-raider-progress';

const scopeSchema = z.object({
  guildId: z.uuid(),
  operationId: z.uuid().nullable(),
  region: z.enum(['us', 'eu']),
  resetOn: z.iso.date(),
});

export async function loadWeeklyRaiderDetails(
  scope: { guildId: string; operationId: string | null; region: string; resetOn: string },
  characterId: string,
): Promise<WeeklyRaiderDetailsResult> {
  const unavailable = {
    ok: false as const,
    message: 'Details unavailable. Reload the roster and check your access.',
  };
  const parsed = scopeSchema.safeParse(scope);
  if (!parsed.success || !z.uuid().safeParse(characterId).success) return unavailable;
  try {
    const reset = weeklyResetForRegion(parsed.data.region)!;
    if (reset.isoDate !== parsed.data.resetOn) return unavailable;
    const membership = (await getGuildMemberships()).find(
      (row) => row.guild_id === parsed.data.guildId,
    );
    if (
      !membership?.verified ||
      !isGuildLeadership(membership.guild_member_roles.map(({ role }) => role))
    )
      return unavailable;
    const previous = weeklyResetForRegion(
      parsed.data.region,
      new Date(Date.parse(reset.at) - 8 * 86400_000),
    )!;
    const details = await loadSharedWeeklyRaiderDetails({
      ...parsed.data,
      characterId,
      weekStartsAt: previous.at,
      weekEndsAt: reset.at,
    });
    return details ? { ok: true, details } : unavailable;
  } catch {
    return unavailable;
  }
}
