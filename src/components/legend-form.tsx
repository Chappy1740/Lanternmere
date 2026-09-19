'use client';
import { useActionState } from 'react';
import type { LegendState } from '@/app/(app)/(lodge)/legends-actions';
const initial: LegendState = { error: null, success: null };
type Action = (state: LegendState, formData: FormData) => Promise<LegendState>;
export function LegendForm({
  action,
  lodgeId,
  kind,
}: {
  action: Action;
  lodgeId: string;
  kind: 'achievement' | 'chronicle';
}) {
  const [state, formAction, pending] = useActionState(action, initial);
  const chronicle = kind === 'chronicle';
  return (
    <form action={formAction} className="border-border bg-surface rounded-lg border p-6 sm:p-8">
      <input type="hidden" name="lodgeId" value={lodgeId} />
      <label className="text-text-primary flex flex-col gap-2 text-sm font-medium">
        {chronicle ? 'Title (optional)' : 'Accomplishment title'}
        <input
          name="title"
          required={!chronicle}
          maxLength={chronicle ? 160 : 120}
          className="border-border bg-background rounded-md border px-3 py-2 font-normal"
        />
      </label>
      {chronicle ? (
        <label className="text-text-primary mt-6 flex flex-col gap-2 text-sm font-medium">
          Your story
          <textarea
            name="body"
            required
            rows={12}
            maxLength={8000}
            className="border-border bg-background rounded-md border px-3 py-2 font-normal"
          />
        </label>
      ) : (
        <>
          <label className="text-text-primary mt-6 flex flex-col gap-2 text-sm font-medium">
            Details{' '}
            <textarea
              name="description"
              rows={6}
              maxLength={2000}
              className="border-border bg-background rounded-md border px-3 py-2 font-normal"
            />
          </label>
          <label className="text-text-primary mt-6 flex flex-col gap-2 text-sm font-medium">
            Date achieved{' '}
            <input
              name="achievedAt"
              type="date"
              className="border-border bg-background rounded-md border px-3 py-2 font-normal"
            />
          </label>
          <input type="hidden" name="characterId" value="" />
        </>
      )}{' '}
      {state.error && (
        <p role="alert" className="mt-5 text-sm text-red-400">
          {state.error}
        </p>
      )}
      <button
        disabled={pending}
        className="bg-accent text-background hover:bg-accent-hover mt-6 rounded-md px-5 py-2.5 font-medium disabled:opacity-60"
      >
        {pending ? 'Saving…' : chronicle ? 'Save Chronicle' : 'Record accomplishment'}
      </button>
    </form>
  );
}
export function LegendEditForm({
  action,
  lodgeId,
  id,
  kind,
  title,
  text,
  date,
}: {
  action: Action;
  lodgeId: string;
  id: string;
  kind: 'achievement' | 'chronicle';
  title: string | null;
  text: string | null;
  date?: string | null;
}) {
  const [state, formAction, pending] = useActionState(action, initial);
  return (
    <form action={formAction} className="border-border bg-surface rounded-lg border p-6">
      <input type="hidden" name="lodgeId" value={lodgeId} />
      <input type="hidden" name="id" value={id} />
      <label className="text-text-primary flex flex-col gap-2 text-sm font-medium">
        Title
        <input
          name="title"
          defaultValue={title ?? ''}
          required={kind === 'achievement'}
          className="border-border bg-background rounded-md border px-3 py-2 font-normal"
        />
      </label>
      {kind === 'achievement' ? (
        <>
          <label className="text-text-primary mt-5 flex flex-col gap-2 text-sm font-medium">
            Details
            <textarea
              name="description"
              defaultValue={text ?? ''}
              rows={6}
              className="border-border bg-background rounded-md border px-3 py-2 font-normal"
            />
          </label>
          <label className="text-text-primary mt-5 flex flex-col gap-2 text-sm font-medium">
            Date achieved
            <input
              name="achievedAt"
              type="date"
              defaultValue={date?.slice(0, 10) ?? ''}
              className="border-border bg-background rounded-md border px-3 py-2 font-normal"
            />
          </label>
          <input type="hidden" name="characterId" value="" />
        </>
      ) : (
        <label className="text-text-primary mt-5 flex flex-col gap-2 text-sm font-medium">
          Story
          <textarea
            name="body"
            defaultValue={text ?? ''}
            required
            rows={12}
            className="border-border bg-background rounded-md border px-3 py-2 font-normal"
          />
        </label>
      )}
      {state.error && (
        <p role="alert" className="mt-4 text-sm text-red-400">
          {state.error}
        </p>
      )}
      <button
        className="bg-accent text-background mt-5 rounded-md px-5 py-2.5 font-medium"
        disabled={pending}
      >
        {pending ? 'Saving…' : 'Save changes'}
      </button>
    </form>
  );
}
