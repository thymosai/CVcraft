// CustomKeymap — port of novel's `extensions/custom-keymap.ts`.
//
// On Cmd/Ctrl+A: if the current selection does not yet span the entire
// current node, expand it to the node's boundaries first. Pressing
// Cmd/Ctrl+A *again* then falls through to the default behavior (select all).
// This matches the way Notion handles select-all and avoids accidentally
// nuking the whole document on the first keystroke.

import { Extension } from '@tiptap/core';

export const CustomKeymap = Extension.create({
  name: 'cv-custom-keymap',

  addKeyboardShortcuts() {
    return {
      'Mod-a': ({ editor }) => {
        const { tr } = editor.state;
        const startSelectionPos = tr.selection.from;
        const endSelectionPos   = tr.selection.to;
        const startNodePos = tr.selection.$from.start();
        const endNodePos   = tr.selection.$to.end();
        const selectionNotAtBoundaries =
          startSelectionPos > startNodePos || endSelectionPos < endNodePos;
        if (selectionNotAtBoundaries) {
          editor.commands.setTextSelection({ from: startNodePos, to: endNodePos });
          return true;
        }
        return false;
      },

      // Notion-like Enter: split the current block and start a fresh, plain
      // paragraph — no inherited fontSize/color/bold/italic/underline/highlight.
      //
      // We only override Enter inside paragraph/heading nodes. Inside lists,
      // task items, code blocks, blockquotes, etc., we return `false` so that
      // Tiptap's own handlers (listItem split, codeBlock newline, etc.) run
      // unchanged. Shift+Enter is intentionally NOT handled here — Tiptap's
      // hardBreak keymap takes it and keeps the inline marks, which is exactly
      // what we want for a soft line break.
      'Enter': ({ editor }) => {
        const { $from, empty } = editor.state.selection;
        const parentName = $from.parent.type.name;
        const RESET_NODES = new Set(['paragraph', 'heading']);
        if (!RESET_NODES.has(parentName)) {
          // Lists, code blocks, blockquotes, etc. — let default Enter run.
          return false;
        }
        // Empty heading: let the default heading-exit behavior run so that
        // pressing Enter at the end of an empty heading drops to a paragraph
        // via the standard rules instead of us doing a custom split.
        if (parentName === 'heading' && empty && $from.parent.content.size === 0) {
          return false;
        }
        return editor
          .chain()
          .splitBlock()
          .setNode('paragraph')
          .unsetAllMarks()
          .command(({ tr }) => {
            // Stored marks (the "next-character" marks like a pending bold
            // toggle or setFontSize) survive splitBlock — clear them so the
            // freshly inserted paragraph starts truly clean.
            tr.setStoredMarks([]);
            return true;
          })
          .run();
      },
    };
  },
});
