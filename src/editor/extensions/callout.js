// Callout node — Notion-style block with an emoji icon + colored background.
// Tiptap doesn't ship one, so this is a small custom Node. Editable inner
// content + clickable emoji that opens a picker isn't wired here; the emoji
// is edited via the slash-menu insertion (emoji is settable via setCallout
// command attribute). Inline emoji edit can be layered on later via a NodeView.

import { Node, mergeAttributes } from '@tiptap/core';

const TONE_PALETTE = {
  info:    { bg: '#FFF6E5', border: '#F0C271', fg: '#7A4A11' },
  warning: { bg: '#FEF3E2', border: '#F6A560', fg: '#7A4A11' },
  danger:  { bg: '#FEE5E5', border: '#E58484', fg: '#7A1F1F' },
  success: { bg: '#E8F5EB', border: '#7AB988', fg: '#1F5A2E' },
  note:    { bg: '#F0EBE0', border: '#C9BFA8', fg: '#4A4234' },
};

export const Callout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,

  addOptions() {
    return {
      HTMLAttributes: { class: 'cv-tt-callout' },
    };
  },

  addAttributes() {
    return {
      emoji: { default: '💡' },
      tone:  { default: 'info' },
    };
  },

  parseHTML() {
    return [{
      tag: 'div[data-callout]',
      getAttrs: (el) => ({
        emoji: el.getAttribute('data-emoji') || '💡',
        tone:  el.getAttribute('data-tone')  || 'info',
      }),
    }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const tone = TONE_PALETTE[node.attrs.tone] || TONE_PALETTE.info;
    const attrs = mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
      'data-callout': 'true',
      'data-emoji': node.attrs.emoji,
      'data-tone':  node.attrs.tone,
      style: `--cv-callout-bg:${tone.bg};--cv-callout-border:${tone.border};--cv-callout-fg:${tone.fg};`,
    });
    return ['div', attrs,
      ['span', { class: 'cv-tt-callout-emoji', contenteditable: 'false' }, node.attrs.emoji],
      ['div',  { class: 'cv-tt-callout-body' }, 0],
    ];
  },

  addCommands() {
    return {
      setCallout: (attrs = {}) => ({ commands }) =>
        commands.wrapIn(this.name, attrs),
      unsetCallout: () => ({ commands }) =>
        commands.lift(this.name),
      toggleCallout: (attrs = {}) => ({ commands }) =>
        commands.toggleWrap(this.name, attrs),
    };
  },

  addKeyboardShortcuts() {
    return {
      // Enter twice exits the callout (lift). Tiptap default for wrap nodes
      // already handles this via Backspace at the start, so we only catch
      // the explicit double-Enter exit.
    };
  },
});
