import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getLodgeMemberships, getViewer } from '@/lib/hearth/context';
import { loadChronicle } from '@/lib/legends/content';
import { LegendEditForm } from '@/components/legend-form';
import { updateChronicle } from '../../../legends-actions';
export default async function Edit({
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
  if (
    !entry ||
    !(entry.author_id === user.id || selected.role === 'owner' || selected.role === 'caretaker')
  )
    notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href={`/chronicles/${id}?lodge=${selected.lodge_id}`}
        className="text-accent hover:underline"
      >
        Back to Chronicle
      </Link>
      <h1 className="font-display text-text-primary mt-6 text-3xl font-bold">Edit Chronicle</h1>
      <div className="mt-6">
        <LegendEditForm
          action={updateChronicle}
          lodgeId={selected.lodge_id}
          id={id}
          kind="chronicle"
          title={entry.title}
          text={entry.body}
        />
      </div>
    </div>
  );
}
