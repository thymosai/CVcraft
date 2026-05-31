import React, { useState, useEffect, useRef } from 'react';

// Short unique ids with a prefix.
export function newId(prefix) {
  return prefix + '_' + Date.now() + Math.random().toString(36).slice(2, 6);
}

// Hex → HSL conversion (used for derived palette colors).
export function hexToHsl(hex) {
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
// Used for short single-line fields in the project header / metadata.
export function EditableText({
  tag: Tag = 'span',
  value,
  onChange,
  onIndent,
  onEnter,
  onBackspaceEmpty,
  style,
  className,
  block,
  multiline,
  autoFocus,
}) {
  const ref = useRef();
  const focused = useRef(false);

  useEffect(() => {
    if (ref.current && !focused.current && ref.current.textContent !== value) {
      ref.current.textContent = value;
    }
  }, [value]);

  useEffect(() => {
    if (autoFocus && ref.current) {
      ref.current.focus();
      const range = document.createRange();
      range.selectNodeContents(ref.current);
      range.collapse(false);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
  }, [autoFocus]);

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
        if (e.key === 'Tab' && onIndent) {
          e.preventDefault();
          onIndent(e.shiftKey ? -1 : 1);
          return;
        }
        if (e.key === 'Enter' && !e.shiftKey && onEnter) {
          e.preventDefault();
          onChange && onChange(e.currentTarget.textContent.trim());
          onEnter();
          return;
        }
        if (e.key === 'Backspace' && onBackspaceEmpty) {
          const txt = (e.currentTarget.textContent || '').replace(/​/g, '');
          if (txt.length === 0) {
            e.preventDefault();
            onBackspaceEmpty();
            return;
          }
        }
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

// Small toast banner.
export function Toast({ message }) {
  if (!message) return null;
  return <div className="cv-toast">{message}</div>;
}
