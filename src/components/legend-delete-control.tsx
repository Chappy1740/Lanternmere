'use client';
import { useActionState } from 'react';
import type { LegendState } from '@/app/(app)/(lodge)/legends-actions';
const initial: LegendState = { error: null, success: null };
export function LegendDeleteControl({
  id,
  lodgeId,
  action,
  label,
}: {
  id: string;
  lodgeId: string;
  action: (s: LegendState, f: FormData) => Promise<LegendState>;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(action, initial);
  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="lodgeId" value={lodgeId} />
      <button
        disabled={pending}
        className="border border-red-400 px-4 py-2 text-sm text-red-400 disabled:opacity-60"
      >
        {pending ? 'Removing…' : label}
      </button>
      {state.error && (
        <p role="alert" className="mt-3 text-sm text-red-400">
          {state.error}
        </p>
      )}
    </form>
  );
}
