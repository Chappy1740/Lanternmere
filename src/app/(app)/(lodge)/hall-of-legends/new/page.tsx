import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getLodgeMemberships } from '@/lib/hearth/context';
import { createAchievement } from '../../legends-actions';
import { LegendForm } from '@/components/legend-form';
export default async function NewHall({
  searchParams,
}: {
  searchParams: Promise<{ lodge?: string | string[] }>;
}) {
  const [memberships, query] = await Promise.all([getLodgeMemberships(), searchParams]);
  const selected =
    typeof query.lodge === 'string'
      ? memberships.find((m) => m.lodge_id === query.lodge)
      : undefined;
  if (!selected) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href={`/hall-of-legends?lodge=${selected.lodge_id}`}
        className="text-accent hover:underline"
      >
        Back to Hall of Legends
      </Link>
      <h1 className="font-display text-text-primary mt-6 text-3xl font-bold">
        Record an accomplishment
      </h1>
      <p className="text-text-muted mt-2">
        This Lodge-recorded entry will be visible to members of {selected.lodges.name}.
      </p>
      <div className="mt-8">
        <LegendForm action={createAchievement} lodgeId={selected.lodge_id} kind="achievement" />
      </div>
    </div>
  );
}
