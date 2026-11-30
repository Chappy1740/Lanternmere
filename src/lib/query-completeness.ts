// A requested limit cannot detect truncation below that limit by the API.
// Require an exact RLS-filtered count from the same response, or fail closed.
export function hasCompleteRows(
  result: { data: unknown; count: number | null; error: unknown },
  maximum: number,
) {
  return (
    !result.error &&
    Array.isArray(result.data) &&
    Number.isSafeInteger(result.count) &&
    result.count === result.data.length &&
    result.data.length <= maximum
  );
}
