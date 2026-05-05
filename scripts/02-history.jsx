/* eslint-disable */
// ─────────────────────────────────────────────────────────
//  useHistory — a generic undo/redo hook
//
//  Stores a stack of immutable snapshots of `state`.
//  push(next, { coalesce })  → adds a new entry (or merges with last entry within debounce window)
//  undo() / redo()           → moves the cursor
//  canUndo / canRedo         → booleans for UI state
//
//  We coalesce rapid changes (e.g. typing) into a single history step
//  so Ctrl+Z doesn't undo letter-by-letter.
// ─────────────────────────────────────────────────────────

function useHistory(initial, { coalesceMs = 700, max = 50 } = {}) {
  // We keep the stack and cursor in a ref so pushes don't re-render needlessly.
  const stateRef = useRef({
    stack: [initial],
    cursor: 0,
    lastPushAt: 0,
    coalesceKey: null,
  });

  const [, force] = useState(0);
  const rerender = () => force(n => n + 1);

  const push = useCallback((next, opts = {}) => {
    const s = stateRef.current;
    const now = Date.now();
    const key = opts.coalesceKey || null;
    const within = now - s.lastPushAt < coalesceMs;

    // Discard any redo branch
    if (s.cursor < s.stack.length - 1) {
      s.stack = s.stack.slice(0, s.cursor + 1);
    }

    // Coalesce rapid identical-key updates
    if (within && key && key === s.coalesceKey) {
      s.stack[s.cursor] = next;
    } else {
      s.stack.push(next);
      s.cursor = s.stack.length - 1;
      if (s.stack.length > max) {
        const drop = s.stack.length - max;
        s.stack.splice(0, drop);
        s.cursor -= drop;
      }
    }
    s.lastPushAt = now;
    s.coalesceKey = key;
    rerender();
  }, [coalesceMs, max]);

  // Replace the entire history (used when switching projects)
  const reset = useCallback((next) => {
    stateRef.current = { stack: [next], cursor: 0, lastPushAt: 0, coalesceKey: null };
    rerender();
  }, []);

  const undo = useCallback(() => {
    const s = stateRef.current;
    if (s.cursor <= 0) return null;
    s.cursor -= 1;
    s.coalesceKey = null;
    rerender();
    return s.stack[s.cursor];
  }, []);

  const redo = useCallback(() => {
    const s = stateRef.current;
    if (s.cursor >= s.stack.length - 1) return null;
    s.cursor += 1;
    s.coalesceKey = null;
    rerender();
    return s.stack[s.cursor];
  }, []);

  const s = stateRef.current;
  return {
    state: s.stack[s.cursor],
    push,
    reset,
    undo,
    redo,
    canUndo: s.cursor > 0,
    canRedo: s.cursor < s.stack.length - 1,
  };
}
