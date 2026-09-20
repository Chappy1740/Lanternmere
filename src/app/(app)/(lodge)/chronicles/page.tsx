import Link from 'next/link';
import { BookOpen, Plus } from 'lucide-react';
import { notFound } from 'next/navigation';
import { getLodgeMemberships, getViewer } from '@/lib/hearth/context';
import { loadChronicles } from '@/lib/legends/content';
export default async function ChroniclesPage({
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
  const entries = await loadChronicles(supabase, selected.lodge_id);
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="border-border flex flex-col justify-between gap-5 border-b pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-accent flex items-center gap-2 text-sm">
            <BookOpen size={18} /> Lodge history
          </p>
          <h1 className="font-display text-text-primary mt-3 text-3xl font-bold sm:text-4xl">
            Chronicles
          </h1>
          <p className="text-text-muted mt-3">Stories kept by {selected.lodges.name}.</p>
        </div>
        <Link
          href={`/chronicles/new?lodge=${selected.lodge_id}`}
          className="bg-accent text-background inline-flex items-center gap-2 rounded-md px-5 py-2.5 font-medium"
        >
          <Plus size={18} /> Write a Chronicle
        </Link>
      </header>
      {entries === null ? (
        <p role="alert" className="text-text-muted">
          Chronicles could not be loaded. Please try again later.
        </p>
      ) : entries.length === 0 ? (
        <div className="border-border bg-surface rounded-lg border p-6">
          <p className="text-text-primary font-medium">
            The Chronicle is waiting for its first tale.
          </p>
        </div>
      ) : (
        <ul className="grid gap-4">
          {entries.map((entry) => (
            <li key={entry.id} className="border-border bg-surface rounded-lg border p-5">
              <Link
                href={`/chronicles/${entry.id}?lodge=${selected.lodge_id}`}
                className="font-display text-accent text-xl font-bold hover:underline"
              >
                {entry.title?.trim() || 'Untitled Chronicle'}
              </Link>
              <p className="text-text-primary mt-3 line-clamp-3 break-words">{entry.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
