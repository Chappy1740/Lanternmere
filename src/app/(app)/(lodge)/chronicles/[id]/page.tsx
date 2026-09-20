import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getLodgeMemberships, getViewer } from '@/lib/hearth/context';
import { loadChronicle } from '@/lib/legends/content';
import { LegendDeleteControl } from '@/components/legend-delete-control';
import { deleteChronicle } from '../../legends-actions';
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
  const entry = await loadChronicle(supabase, id, selected.lodge_id);
  if (!entry) notFound();
  const canManage =
    entry.author_id === user.id || selected.role === 'owner' || selected.role === 'caretaker';
  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/chronicles?lodge=${selected.lodge_id}`} className="text-accent hover:underline">
        Back to Chronicles
      </Link>
      <article className="border-border bg-surface mt-6 rounded-lg border p-6 sm:p-8">
        <h1 className="font-display text-text-primary text-3xl font-bold break-words">
          {entry.title?.trim() || 'Untitled Chronicle'}
        </h1>
        <p className="text-text-muted mt-4">
          <time dateTime={entry.created_at}>
            {new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(
              new Date(entry.created_at),
            )}
          </time>
        </p>
        <p className="text-text-primary mt-6 break-words whitespace-pre-line">
          {entry.body || 'No text has been added to this entry.'}
        </p>
        {canManage && (
          <div className="mt-8 flex gap-3">
            <Link
              href={`/chronicles/${entry.id}/edit?lodge=${selected.lodge_id}`}
              className="bg-accent text-background rounded-md px-4 py-2"
            >
              Edit Chronicle
            </Link>
            <LegendDeleteControl
              id={entry.id}
              lodgeId={selected.lodge_id}
              action={deleteChronicle}
              label="Remove Chronicle"
            />
          </div>
        )}
      </article>
    </div>
  );
}
