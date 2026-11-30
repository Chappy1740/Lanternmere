import { Building2, Crown, ShieldCheck, Swords } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { GuildCreationForm } from '@/components/guild-creation-form';
import { GuildMemberPortalControl } from '@/components/guild-member-portal-control';
import { GuildMemberRemovalControl } from '@/components/guild-member-removal-control';
import { GuildLeaveControl } from '@/components/guild-leave-control';
import { GuildCharacterSharingControl } from '@/components/guild-character-sharing-control';
import { GuildMemberRoleControl } from '@/components/guild-member-role-control';
import { GuildInvitationForm } from '@/components/guild-invitation-form';
import { GuildRosterImportForm } from '@/components/guild-roster-import-form';
import { GuildRankLabelForm } from '@/components/guild-rank-label-form';
import { GuildIdentityForm } from '@/components/guild-identity-form';
import { GuildRaidOperationCreate, GuildRaidOperations } from '@/components/guild-raid-operations';
import { CharacterFreshness } from '@/components/character-freshness';
import {
  getGuildMemberships,
  loadGuildMembers,
  loadGuildReadiness,
  loadOwnGuildCharacters,
  loadGuildRoster,
  loadGuildRankLabels,
  loadGuildRaidOperations,
  guildRoleLabel,
  isGuildRosterSnapshotFresh,
  isGuildLeadership,
  type GuildRole,
} from '@/lib/guilds';
import { getLodgeMemberships, getViewer } from '@/lib/hearth/context';

export default async function GuildHallPage({
  searchParams,
}: {
  searchParams: Promise<{ guild?: string | string[]; sort?: string | string[]; page?: string | string[] }>;
}) {
  const [memberships, params] = await Promise.all([getGuildMemberships(), searchParams]);
  if (!memberships.length) {
    return (
      <div className="mx-auto max-w-2xl">
        <section className="lodge-panel p-7 sm:p-10">
          <Building2 className="text-accent" size={30} aria-hidden="true" />
          <p className="lodge-kicker mt-6">The Guild Hall</p>
          <h1 className="font-display text-text-primary mt-2 text-3xl font-bold">
            Establish a Guild workspace
          </h1>
          <p className="text-text-muted mt-4 leading-7">
            Guilds are independent of Lodges. Creating a workspace does not make you its in-game
            Guild Master. Leadership requires Battle.net character verification; character and
            external-data sharing remain opt-in.
          </p>
          <GuildCreationForm />
        </section>
      </div>
    );
  }

  const selected =
    params.guild === undefined
      ? memberships[0]
      : typeof params.guild === 'string'
        ? memberships.find((membership) => membership.guild_id === params.guild)
        : undefined;
  if (!selected) notFound();
  const roles = selected.guild_member_roles.map((entry) => entry.role as GuildRole);
  const leadership = isGuildLeadership(roles);
  const canManage = roles.includes('guild_master') || roles.includes('officer');
  const pendingCreator =
    !selected.verified && selected.guilds.created_by === (await getViewer()).user.id;
  const sort = params.sort === 'name' || params.sort === 'class' ? params.sort : 'rank';
  const parsedPage = typeof params.page === 'string' ? Number(params.page) : 1;
  const page = Number.isSafeInteger(parsedPage) && parsedPage > 0 && parsedPage <= 1000 ? parsedPage : 1;
  const [
    roster,
    rankLabels,
    guildMembers,
    ownCharacters,
    readiness,
    raidOperations,
    lodgeMemberships,
    viewer,
  ] = await Promise.all([
    leadership || selected.guilds.member_portal_enabled
      ? await loadGuildRoster(selected.guild_id, sort, page)
      : null,
    loadGuildRankLabels(selected.guild_id),
    leadership ? loadGuildMembers(selected.guild_id) : null,
    loadOwnGuildCharacters(selected.guild_id),
    leadership ? loadGuildReadiness(selected.guild_id) : Promise.resolve([]),
    leadership ? loadGuildRaidOperations(selected.guild_id) : Promise.resolve(null),
    leadership ? getLodgeMemberships() : Promise.resolve([]),
    leadership ? getViewer() : Promise.resolve(null),
  ]);
  const eligibleLodgeIds = new Set(
    lodgeMemberships
      .filter((membership) => membership.role === 'owner' || membership.role === 'caretaker')
      .map((membership) => membership.lodge_id),
  );
  const { data: candidateEvents } =
    leadership && viewer
      ? await viewer.supabase
          .from('events')
          .select('id, lodge_id, created_by, title, event_date, event_time')
          .gte('event_date', new Date().toISOString().slice(0, 10))
          .order('event_date')
          .order('event_time', { nullsFirst: false })
          .limit(100)
      : {
          data: [] as {
            id: string;
            lodge_id: string;
            created_by: string;
            title: string;
            event_date: string;
            event_time: string | null;
          }[],
        };
  const authorizableEvents = (candidateEvents ?? []).filter(
    (event) => event.created_by === viewer?.user.id || eligibleLodgeIds.has(event.lodge_id),
  );

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="lodge-panel p-6 sm:p-8">
        <p className="text-accent flex items-center gap-2 text-sm">
          <Building2 size={18} aria-hidden="true" /> The Guild Hall
        </p>
        <h1 className="font-display text-text-primary mt-3 text-3xl font-bold sm:text-4xl">
          {selected.guilds.name}
        </h1>
        <p className="text-text-muted mt-3">
          {selected.guilds.description || 'A Guild workspace, separate from every Lodge.'}
        </p>
        <p className="text-text-muted mt-4 text-sm">
          Your role{roles.length === 1 ? '' : 's'}:{' '}
          {roles.map(guildRoleLabel).join(' · ') || 'Member'}
        </p>
        {!selected.verified && (
          <p
            role="status"
            className="mt-4 rounded-lg border border-amber-400/40 p-4 text-sm text-amber-200"
          >
            In-game leadership is unverified. Guild and Raid Room leadership actions are locked;
            this workspace and its existing records are preserved. The actual Guild Master must
            connect Battle.net to claim rank 0.
          </p>
        )}
      </header>

      {selected.verified && (
        <div className="flex flex-wrap gap-3">
          <Link href={`/guild-hall/progress?guild=${selected.guild_id}`} className="lodge-button-secondary inline-flex px-4 py-2 text-sm font-medium">
            Open weekly raider progress
          </Link>
          <Link
            href={`/muster?guild=${selected.guild_id}`}
            className="lodge-button-secondary inline-flex px-4 py-2 text-sm font-medium"
          >
            Open The Muster · recruitment and trials
          </Link>
          <Link
            href={`/artisan-hall?guild=${selected.guild_id}`}
            className="lodge-button-secondary inline-flex px-4 py-2 text-sm font-medium"
          >
            Open The Artisan Hall · crafting and supplies
          </Link>
          <Link
            href={`/expedition-board?guild=${selected.guild_id}`}
            className="lodge-button-secondary inline-flex px-4 py-2 text-sm font-medium"
          >
            Open The Expedition Board · Mythic+ groups
          </Link>
        </div>
      )}

      {!selected.verified && pendingCreator && (
        <section className="lodge-panel p-6 sm:p-8">
          <p className="lodge-kicker">Verification setup</p>
          <h2 className="font-display text-text-primary mt-2 text-xl font-bold">
            Locate the official Guild roster
          </h2>
          <p className="text-text-muted mt-2 text-sm">
            Importing a roster does not grant any role. After import, share this verification link
            with the actual Guild Master; only a rank-0 character on their Battle.net account can
            claim leadership.
          </p>
          <GuildRosterImportForm guildId={selected.guild_id} />
          <a
            href={`/api/guild-claim/start?guild=${selected.guild_id}`}
            className="lodge-button-secondary mt-4 inline-block px-4 py-2 text-sm"
          >
            Verify Guild Master with Battle.net
          </a>
        </section>
      )}

      {memberships.length > 1 && (
        <nav aria-label="Your Guilds" className="flex flex-wrap gap-3">
          {memberships.map((membership) => (
            <a
              key={membership.guild_id}
              href={`/guild-hall?guild=${membership.guild_id}`}
              className="lodge-button-secondary px-4 py-2 text-sm font-medium"
            >
              {membership.guilds.name}
            </a>
          ))}
        </nav>
      )}

      <section className="lodge-panel p-6">
        <p className="lodge-kicker">Membership</p>
        <h2 className="font-display text-text-primary mt-2 text-xl font-bold">Leave this Guild</h2>
        <p className="text-text-muted mt-2 text-sm">
          Leaving revokes any Guild-specific character sharing. Your Travelers and Lodge memberships
          are unchanged.
        </p>
        <GuildLeaveControl
          guildId={selected.guild_id}
          isGuildMaster={roles.includes('guild_master')}
        />
      </section>

      <section className="lodge-panel p-6">
        <p className="lodge-kicker">Traveler consent</p>
        <h2 className="font-display text-text-primary mt-2 text-xl font-bold">
          Share your Travelers
        </h2>
        <p className="text-text-muted mt-2 text-sm">
          This is Guild-only consent and does not alter Lodge sharing or the official roster.
        </p>
        <div className="mt-4 space-y-3">
          {ownCharacters.map((character) => (
            <div
              key={character.id}
              className="lodge-list-row flex flex-wrap items-center justify-between gap-3 p-3"
            >
              <p className="text-sm">
                {character.character_name} · {character.class ?? 'Unknown class'}
              </p>
              <GuildCharacterSharingControl
                guildId={selected.guild_id}
                characterId={character.id}
                visibility={
                  character.character_guild_sharing.find(
                    (sharing) => sharing.guild_id === selected.guild_id,
                  )?.visibility
                }
              />
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <div className="lodge-panel p-6">
          <Swords className="text-accent" size={24} aria-hidden="true" />
          <h2 className="font-display text-text-primary mt-4 text-xl font-bold">Raid operations</h2>
          <p className="text-text-muted mt-3 leading-6">
            Authorized Quest Board events anchor Guild-owned planning, attendance, encounter
            workspaces, and Loot Council. Verified leadership controls raid plans; assigned Loot
            Council members manage loot decisions.
          </p>
          {roles.includes('loot_council') && (
            <a
              href={`/guild-hall/loot-council?guild=${selected.guild_id}`}
              className="text-accent mt-4 inline-block text-sm underline underline-offset-4"
            >
              Open Loot Council
            </a>
          )}
        </div>
        <div className="lodge-panel p-6">
          <ShieldCheck className="text-accent" size={24} aria-hidden="true" />
          <h2 className="font-display text-text-primary mt-4 text-xl font-bold">Access boundary</h2>
          <p className="text-text-muted mt-3 leading-6">
            {leadership
              ? 'Leadership access is active. Guild tools appear according to your verified role and event permissions.'
              : selected.guilds.member_portal_enabled
                ? 'The member portal is enabled. Leadership-only operational information remains private.'
                : 'This Guild currently uses leadership-only access.'}
          </p>
        </div>
      </section>

      {leadership && guildMembers && (
        <section className="lodge-panel p-6 sm:p-8" aria-labelledby="raid-operations-heading">
          <p className="lodge-kicker">Raid operations</p>
          <h2
            id="raid-operations-heading"
            className="font-display text-text-primary mt-2 text-2xl font-bold"
          >
            Canonical Quest Board operations
          </h2>
          <p className="text-text-muted mt-2 text-sm">
            Only a Guild leader who also created the event or administers its Lodge can authorize
            it. This grants the Guild operation a narrow event projection, never Lodge-wide event or
            RSVP access.
          </p>
          <GuildRaidOperationCreate
            guildId={selected.guild_id}
            events={authorizableEvents.map((event) => ({
              id: event.id,
              label: `${event.title} · ${event.event_date}${event.event_time ? ` ${event.event_time.slice(0, 5)} UTC` : ''}`,
            }))}
          />
          {raidOperations ? (
            <GuildRaidOperations
              guildId={selected.guild_id}
              {...raidOperations}
              guildMembers={guildMembers}
              readiness={readiness ?? []}
            />
          ) : (
            <p role="alert" className="text-text-muted mt-4 text-sm">
              Raid operations could not be loaded.
            </p>
          )}
        </section>
      )}

      {leadership && (
        <section className="lodge-panel p-6">
          <p className="lodge-kicker">Guild readiness</p>
          <h2 className="font-display text-text-primary mt-2 text-2xl font-bold">
            Consented Travelers
          </h2>
          <p className="text-text-muted mt-2 text-sm">
            Only explicitly Guild-shared Travelers appear here. Snapshot freshness is shown without
            changing the source record.
          </p>
          {readiness === null ? (
            <p role="alert" className="text-text-muted mt-4 text-sm">
              Consented Travelers could not be loaded.
            </p>
          ) : readiness.length ? (
            <ul className="mt-4 space-y-2">
              {readiness.map((character) => (
                <li key={character.id} className="lodge-list-row p-3 text-sm">
                  <p className="text-text-primary">
                    {character.character_name} · {character.class ?? 'Unknown class'} ·{' '}
                    {character.character_guild_sharing[0]?.visibility === 'members'
                      ? 'Shared with members'
                      : 'Leadership-only'}
                  </p>
                  <p className="text-text-muted mt-1 text-xs">
                    Source: {character.character_snapshots[0]?.source ?? 'Unavailable'}
                  </p>
                  <CharacterFreshness
                    refreshedAt={character.character_snapshots[0]?.last_refreshed_at}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-text-muted mt-4 text-sm">
              No Travelers have been shared with this Guild yet.
            </p>
          )}
        </section>
      )}

      {roster && (
        <section className="lodge-panel p-6 sm:p-8" aria-labelledby="roster-heading">
          <p className="lodge-kicker">Official Blizzard roster</p>
          <h2
            id="roster-heading"
            className="font-display text-text-primary mt-2 text-2xl font-bold"
          >
            {roster.snapshot.guild_name} · {roster.snapshot.realm_slug}
          </h2>
          <p className="text-text-muted mt-2 text-sm">
            Imported{' '}
            {new Intl.DateTimeFormat('en-US', {
              dateStyle: 'medium',
              timeStyle: 'short',
              timeZone: 'UTC',
            }).format(new Date(roster.snapshot.refreshed_at))}{' '}
            UTC ·{' '}
            {isGuildRosterSnapshotFresh(roster.snapshot.refreshed_at)
              ? 'Updated within 24 hours'
              : 'Update is older than 24 hours'}{' '}
            · Showing {roster.entries.length} of {roster.total} entries (page {page}).
          </p>
          <a
            href={roster.snapshot.source_url}
            target="_blank"
            rel="noreferrer"
            className="text-accent mt-3 inline-block text-sm underline underline-offset-4"
          >
            Open Blizzard source
          </a>
          {roster.snapshot.failure_message && (
            <p className="text-text-muted mt-3 text-sm">
              Latest refresh: {roster.snapshot.failure_message} Showing the last successful roster.
            </p>
          )}
          <nav aria-label="Roster sorting" className="mt-4 flex gap-2 text-sm">
            {(['rank', 'name', 'class'] as const).map((option) => (
              <a
                key={option}
                href={`/guild-hall?guild=${selected.guild_id}&sort=${option}&page=1`}
                className="lodge-button-secondary px-3 py-1.5 capitalize"
              >
                Sort: {option}
              </a>
            ))}
          </nav>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {roster.entries.map((entry) => (
              <li
                key={entry.blizzard_character_id}
                className="lodge-list-row p-4"
              >
                <p className="text-text-primary font-medium">{entry.character_name}</p>
                <p className="text-text-muted mt-1 text-sm">
                  {entry.class_name ?? 'Class unavailable'} ·{' '}
                  {rankLabels.get(entry.rank_index) ?? `Guild rank ${entry.rank_index}`}
                </p>
                <p className="text-text-muted mt-1 text-xs">Unclaimed roster entry</p>
              </li>
            ))}
          </ul>
          {roster.total > 50 && (
            <nav aria-label="Roster pages" className="mt-5 flex items-center gap-3 text-sm">
              {page > 1 && (
                <a className="lodge-button-secondary px-3 py-1.5" href={`/guild-hall?guild=${selected.guild_id}&sort=${sort}&page=${page - 1}`}>
                  Previous
                </a>
              )}
              <span>Page {page} of {Math.ceil(roster.total / 50)}</span>
              {page * 50 < roster.total && (
                <a className="lodge-button-secondary px-3 py-1.5" href={`/guild-hall?guild=${selected.guild_id}&sort=${sort}&page=${page + 1}`}>
                  Next
                </a>
              )}
            </nav>
          )}
        </section>
      )}

      {guildMembers && (
        <section className="lodge-panel p-6 sm:p-8" aria-labelledby="guild-members-heading">
          <p className="lodge-kicker">Guild members</p>
          <h2
            id="guild-members-heading"
            className="font-display text-text-primary mt-2 text-2xl font-bold"
          >
            Member operations
          </h2>
          <p className="text-text-muted mt-2 text-sm">
            Membership is separate from the Blizzard roster. Roles are additive and enforced on the
            server.
          </p>
          <ul className="mt-5 space-y-3">
            {guildMembers.map((member) => {
              const memberRoles = member.guild_member_roles.map((entry) => entry.role);
              const isMemberMaster = memberRoles.includes('guild_master');
              return (
                <li
                  key={member.id}
                  className="lodge-list-row flex flex-wrap items-center justify-between gap-4 p-4"
                >
                  <div>
                    <p className="text-text-primary font-medium">
                      {member.profiles?.display_name ?? 'Guild member'}
                    </p>
                    <p className="text-text-muted mt-1 text-sm">
                      {memberRoles.length
                        ? memberRoles.map(guildRoleLabel).join(' · ')
                        : 'Guild Member'}
                    </p>
                  </div>
                  {!isMemberMaster && (
                    <div className="flex flex-wrap gap-2">
                      {(['officer', 'raid_leader', 'loot_council', 'recruiter'] as const).map((role) => (
                        <GuildMemberRoleControl
                          key={role}
                          membershipId={member.id}
                          role={role}
                          enabled={memberRoles.includes(role)}
                          editable={
                            roles.includes('guild_master') ||
                            (roles.includes('officer') && role !== 'officer')
                          }
                        />
                      ))}
                      {roles.includes('guild_master') && (
                        <GuildMemberRemovalControl membershipId={member.id} />
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {roles.includes('guild_master') && (
        <section className="lodge-panel p-6" aria-labelledby="ownership-heading">
          <p className="lodge-kicker">Guild stewardship</p>
          <h2
            id="ownership-heading"
            className="font-display text-text-primary mt-2 text-2xl font-bold"
          >
            Guild Master ownership
          </h2>
          <p className="text-text-muted mt-3 text-sm">
            Guild Master authority follows a verified in-game rank-0 character. To change leaders,
            update the in-game Guild rank, then have the new rank-0 leader connect Battle.net and
            verify this Guild. The new claim replaces the old leadership grant.
          </p>
        </section>
      )}

      {canManage && (
        <section className="lodge-panel p-6">
          <p className="text-text-muted flex items-center gap-2 text-sm">
            <Crown size={16} className="text-accent" aria-hidden="true" />
            {roles.includes('guild_master')
              ? 'You are the verified Guild Master. Leadership changes require a new in-game rank-0 claim.'
              : 'Officers can configure member-facing Guild access.'}
          </p>
          <GuildMemberPortalControl
            guildId={selected.guild_id}
            enabled={selected.guilds.member_portal_enabled}
          />
          <GuildIdentityForm
            guildId={selected.guild_id}
            name={selected.guilds.name}
            description={selected.guilds.description}
          />
          <GuildInvitationForm guildId={selected.guild_id} />
          <GuildRosterImportForm guildId={selected.guild_id} />
          {roster && (
            <div className="mt-5 space-y-2">
              <p className="text-sm font-medium">Guild rank labels</p>
              {[...new Set(roster.entries.map((entry) => entry.rank_index))].map((rank) => (
                <GuildRankLabelForm
                  key={rank}
                  guildId={selected.guild_id}
                  rank={rank}
                  label={rankLabels.get(rank)}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
