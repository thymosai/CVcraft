import { useRef, useState, useCallback } from 'react';

// Generic undo/redo hook (kept as-is from the legacy CVcraft `useHistory`).
// Used for metadata edits (title/desc/tags/cover…). BlockNote handles its own
// undo/redo for block content.
export function useHistory(initial, { coalesceMs = 700, max = 50 } = {}) {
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

    if (s.cursor < s.stack.length - 1) {
      s.stack = s.stack.slice(0, s.cursor + 1);
    }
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
