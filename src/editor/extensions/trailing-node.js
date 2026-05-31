// TrailingNode — ensures the document always ends with a clickable empty
// paragraph, so the user can click anywhere below the last block and start
// typing (the way Notion does).
//
// Tiptap doesn't ship this; we wire prosemirror-trailing-node (already in
// node_modules as a transitive dep) directly.

import { Extension } from '@tiptap/core';
import { trailingNode } from 'prosemirror-trailing-node';

export const TrailingNode = Extension.create({
  name: 'cv-trailing-node',

  addProseMirrorPlugins() {
    return [
      trailingNode({
        node: 'paragraph',
        notAfter: ['paragraph'],
      }),
    ];
  },
});
