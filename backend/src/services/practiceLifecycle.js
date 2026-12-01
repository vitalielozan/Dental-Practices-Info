export const activePractice = { archivedAt: null };

// Standalone MongoDB cannot atomically write across collections. Serialize the
// affected operations per practice or owner within this API process.
const pending = new Map();

export async function withMutationScope(scope, identifier, operation) {
  const key = `${scope}:${String(identifier).toLowerCase()}`;
  const previous = pending.get(key);
  let release;
  const next = new Promise((resolve) => { release = resolve; });
  pending.set(key, next);
  try {
    await previous;
    return await operation();
  } finally {
    release();
    if (pending.get(key) === next) pending.delete(key);
  }
}
