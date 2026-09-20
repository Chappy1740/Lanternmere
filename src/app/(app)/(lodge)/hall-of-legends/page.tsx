import Link from 'next/link';
import { Trophy, Plus } from 'lucide-react';
import { notFound } from 'next/navigation';
import { getLodgeMemberships, getViewer } from '@/lib/hearth/context';
import { loadAchievements } from '@/lib/legends/content';
export default async function HallPage({
  searchParams,
}: {
  searchParams: Promise<{ lodge?: string | string[] }>;
}) {
  const [memberships, query, { supabase }] = await Promise.all([
    getLodgeMemberships(),
    searchParams,
    getViewer(),
  ]);
  const selected =
    query.lodge === undefined
      ? memberships[0]
      : typeof query.lodge === 'string'
        ? memberships.find((m) => m.lodge_id === query.lodge)
        : undefined;
  if (!selected) notFound();
  const entries = await loadAchievements(supabase, selected.lodge_id);
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="border-border flex flex-col justify-between gap-5 border-b pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-accent flex items-center gap-2 text-sm">
            <Trophy size={18} /> Shared accomplishments
          </p>
          <h1 className="font-display text-text-primary mt-3 text-3xl font-bold sm:text-4xl">
            Hall of Legends
          </h1>
          <p className="text-text-muted mt-3">
            Victories and milestones remembered by {selected.lodges.name}.
          </p>
        </div>
        <Link
          href={`/hall-of-legends/new?lodge=${selected.lodge_id}`}
          className="bg-accent text-background inline-flex items-center gap-2 rounded-md px-5 py-2.5 font-medium"
        >
          <Plus size={18} /> Record accomplishment
        </Link>
      </header>
      {entries === null ? (
        <p role="alert" className="text-text-muted">
          The Hall could not be loaded. Please try again later.
        </p>
      ) : entries.length === 0 ? (
        <div className="border-border bg-surface rounded-lg border p-6">
          <p className="text-text-primary font-medium">Your legends will appear here.</p>
          <p className="text-text-muted mt-2 text-sm">
            Every Lodge has a victory worth remembering.
          </p>
        </div>
      ) : (
        <ul className="grid gap-4">
          {entries.map((entry) => (
            <li key={entry.id} className="border-border bg-surface rounded-lg border p-5">
              <Link
                href={`/hall-of-legends/${entry.id}?lodge=${selected.lodge_id}`}
                className="font-display text-accent text-xl font-bold hover:underline"
              >
                {entry.title}
              </Link>
              <p className="text-text-muted mt-2 text-sm">
                {entry.source === 'blizzard'
                  ? 'World of Warcraft achievement'
                  : 'Lodge-recorded accomplishment'}
              </p>
              {entry.description && (
                <p className="text-text-primary mt-3 break-words">{entry.description}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
