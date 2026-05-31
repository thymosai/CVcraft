// Slash command Tiptap extension — direct port of novel's
// `packages/headless/src/extensions/slash-command.tsx` skeleton.
//
// The extension installs a ProseMirror Suggestion plugin keyed on "/". The
// `render` and `items` functions are passed in from extensions.js so the
// popup UI and item list live next to each other in slash-command/.

import { Extension } from '@tiptap/core';
import Suggestion from '@tiptap/suggestion';

export const SlashCommand = Extension.create({
  name: 'slash-command',

  addOptions() {
    return {
      suggestion: {
        char: '/',
        startOfLine: false,
        allowSpaces: false,
        command: ({ editor, range, props }) => {
          // Each suggestion item provides a `command({editor, range})` fn.
          props.command({ editor, range });
        },
      },
    };
  },

  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        ...this.options.suggestion,
      }),
    ];
  },
});
