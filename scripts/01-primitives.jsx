/* eslint-disable */
// ─────────────────────────────────────────────────────────
//  Primitives & helpers
//   • newId          — short unique id with a prefix
//   • hexToHsl       — color helper for derived palettes
//   • EditableText   — single/multi-line plain-text contentEditable
//   • RichEditableText — contentEditable that preserves HTML formatting
//                         (bold/italic/underline/links via document.execCommand).
//                         Listens for "/" to invoke the slash menu callback.
// ─────────────────────────────────────────────────────────

const { useState, useEffect, useRef, useLayoutEffect, useCallback, useMemo } = React;

function newId(prefix) {
  return prefix + '_' + Date.now() + Math.random().toString(36).slice(2, 6);
}

function hexToHsl(hex) {
  const m = (hex || '').replace('#', '').match(/.{2}/g);
  if (!m) return { h: 14, s: 60, l: 50 };
  const [r, g, b] = m.map(x => parseInt(x, 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h, s: s * 100, l: l * 100 };
}

// Plain-text contentEditable. textContent in / textContent out.
// Used for short single-line fields where we don't want HTML markup leaking in.
function EditableText({ tag: Tag = 'span', value, onChange, style, className, block, multiline }) {
  const ref = useRef();
  const focused = useRef(false);
  useEffect(() => {
    if (ref.current && !focused.current && ref.current.textContent !== value) {
      ref.current.textContent = value;
    }
  }, [value]);
  return (
    <Tag
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      onFocus={() => { focused.current = true; }}
      onBlur={(e) => {
        focused.current = false;
        onChange && onChange(e.currentTarget.textContent.trim());
      }}
      onKeyDown={(e) => {
        if (!multiline && e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); }
        if (e.key === 'Escape') e.currentTarget.blur();
      }}
      style={{ outline: 'none', ...style }}
      className={`${block ? 'editable-block' : 'editable-el'} ${className || ''}`}
    >
      {value}
    </Tag>
  );
}

// HTML-preserving contentEditable. Used by detail-editor text/quote blocks.
//
// Differences vs EditableText:
//   • innerHTML in / innerHTML out — bold/italic/underline/<a> survive blur
//   • Notifies parent via onSlashOpen({rect, search, close, applyAtCaret}) when "/" is typed at start
//   • Notifies parent via onSelectionChange(rect | null) so the format toolbar can position itself
function RichEditableText({
  tag: Tag = 'div',
  html,
  onChange,
  onSlashOpen,
  onSelectionChange,
  onCaretEvents,
  style,
  className,
  multiline = true,
  placeholder,
}) {
  const ref = useRef();
  const focused = useRef(false);
  const slashStartRef = useRef(null); // {node, offset} — start of the "/" trigger

  // Sync external html changes when not focused
  useEffect(() => {
    if (ref.current && !focused.current) {
      const current = ref.current.innerHTML;
      if (current !== (html || '')) ref.current.innerHTML = html || '';
    }
  }, [html]);

  const flush = () => {
    if (!ref.current) return;
    const next = ref.current.innerHTML;
    onChange && onChange(next);
  };

  const isAtTextStart = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return false;
    const r = sel.getRangeAt(0);
    if (!r.collapsed) return false;
    if (!ref.current) return false;
    const pre = r.cloneRange();
    pre.selectNodeContents(ref.current);
    pre.setEnd(r.endContainer, r.endOffset);
    const text = pre.toString();
    return text.length === 0;
  };

  // Track selection for the inline format toolbar
  const reportSelection = () => {
    if (!ref.current || !onSelectionChange) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
      onSelectionChange(null);
      return;
    }
    const range = sel.getRangeAt(0);
    if (!ref.current.contains(range.commonAncestorContainer)) {
      onSelectionChange(null);
      return;
    }
    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      onSelectionChange(null);
      return;
    }
    onSelectionChange({ top: rect.top, left: rect.left + rect.width / 2, bottom: rect.bottom });
  };

  useEffect(() => {
    const onSel = () => { if (focused.current) reportSelection(); };
    document.addEventListener('selectionchange', onSel);
    return () => document.removeEventListener('selectionchange', onSel);
  }, [onSelectionChange]);

  return (
    <Tag
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      data-placeholder={placeholder || ''}
      onFocus={() => {
        focused.current = true;
        onCaretEvents && onCaretEvents.onFocus && onCaretEvents.onFocus();
      }}
      onBlur={(e) => {
        focused.current = false;
        onSelectionChange && onSelectionChange(null);
        flush();
        onCaretEvents && onCaretEvents.onBlur && onCaretEvents.onBlur();
      }}
      onInput={(e) => {
        flush();
      }}
      onKeyDown={(e) => {
        // Slash menu trigger
        if (e.key === '/' && onSlashOpen && isAtTextStart()) {
          e.preventDefault();
          const sel = window.getSelection();
          const range = sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
          const rect = range
            ? range.getBoundingClientRect()
            : ref.current.getBoundingClientRect();
          onSlashOpen({
            top: rect.bottom > 0 ? rect.bottom : ref.current.getBoundingClientRect().bottom,
            left: rect.left > 0 ? rect.left : ref.current.getBoundingClientRect().left,
            element: ref.current,
          });
          return;
        }
        if (!multiline && e.key === 'Enter') {
          e.preventDefault();
          e.currentTarget.blur();
        }
        if (e.key === 'Escape') e.currentTarget.blur();
      }}
      style={{ outline: 'none', ...style }}
      className={`cv-rich ${className || ''}`}
    />
  );
}

// Convenience: small toast banner shown for a moment (auto-removes via CSS animation)
function Toast({ message }) {
  if (!message) return null;
  return <div className="cv-toast">{message}</div>;
}
