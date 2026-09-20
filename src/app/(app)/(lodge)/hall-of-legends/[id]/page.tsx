import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getLodgeMemberships, getViewer } from '@/lib/hearth/context';
import { loadAchievement } from '@/lib/legends/content';
import { LegendDeleteControl } from '@/components/legend-delete-control';
import { deleteAchievement } from '../../legends-actions';
export default async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lodge?: string | string[] }>;
}) {
  const [{ id }, query, memberships, { supabase, user }] = await Promise.all([
    params,
    searchParams,
    getLodgeMemberships(),
    getViewer(),
  ]);
  const selected =
    typeof query.lodge === 'string'
      ? memberships.find((m) => m.lodge_id === query.lodge)
      : undefined;
  if (!selected) notFound();
  const entry = await loadAchievement(supabase, id, selected.lodge_id);
  if (!entry) notFound();
  const canManage =
    entry.created_by === user.id || selected.role === 'owner' || selected.role === 'caretaker';
  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href={`/hall-of-legends?lodge=${selected.lodge_id}`}
        className="text-accent hover:underline"
      >
        Back to Hall of Legends
      </Link>
      <article className="border-border bg-surface mt-6 rounded-lg border p-6 sm:p-8">
        <p className="text-accent text-sm">
          {entry.source === 'blizzard'
            ? 'World of Warcraft achievement'
            : 'Lodge-recorded accomplishment'}
        </p>
        <h1 className="font-display text-text-primary mt-2 text-3xl font-bold break-words">
          {entry.title}
        </h1>
        {entry.achieved_at && (
          <p className="text-text-muted mt-4">
            <time dateTime={entry.achieved_at}>
              {new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(
                new Date(entry.achieved_at),
              )}
            </time>
          </p>
        )}
        {entry.description && (
          <p className="text-text-primary mt-6 break-words whitespace-pre-line">
            {entry.description}
          </p>
        )}
        {canManage && (
          <div className="mt-8 flex gap-3">
            <Link
              href={`/hall-of-legends/${entry.id}/edit?lodge=${selected.lodge_id}`}
              className="bg-accent text-background rounded-md px-4 py-2"
            >
              Edit accomplishment
            </Link>
            <LegendDeleteControl
              id={entry.id}
              lodgeId={selected.lodge_id}
              action={deleteAchievement}
              label="Remove accomplishment"
            />
          </div>
        )}
      </article>
    </div>
  );
}
