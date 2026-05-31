// Tiptap extension stack — modeled on steven-tey/novel's `extensions.ts`.
// All extensions used by the Notion-style editor live here so the editor
// component itself stays small.

import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import TextAlign from '@tiptap/extension-text-align';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import HorizontalRule from '@tiptap/extension-horizontal-rule';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import CharacterCount from '@tiptap/extension-character-count';
import { Markdown } from 'tiptap-markdown';
// NOTE: we used to wire `tiptap-extension-global-drag-handle` here, but its
// position-fixed handle didn't stay aligned with our modal scroll. We now
// drive a custom React BlockHandle from src/editor/block-handle/ (mounted
// by NotionEditor) which renders inside the editor host instead.

import { SlashCommand } from './slash-command/extension.js';
import { renderSlashMenu } from './slash-command/render.jsx';
import { suggestionItems } from './slash-command/items.jsx';
import { UploadImagesPlugin } from './image-upload.js';
import { Callout } from './extensions/callout.js';
import { Bookmark } from './extensions/bookmark.js';
import { CustomKeymap } from './extensions/custom-keymap.js';
import { TrailingNode } from './extensions/trailing-node.js';
import { FontSize } from './extensions/font-size.js';

// novel injects an upload-progress placeholder via a ProseMirror plugin on the
// image node, and also extends the node with width/height attributes so the
// ImageResizer can persist the user's preferred size. We mirror both here.
const ImageWithUploadPlaceholder = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width:  { default: null },
      height: { default: null },
    };
  },
  addProseMirrorPlugins() {
    return [UploadImagesPlugin({ imageClass: 'cv-tt-image-placeholder' })];
  },
  // Apply persisted width/height so resized images render correctly on
  // reload. (Mirrors novel's UpdatedImage attribute output.)
  renderHTML({ HTMLAttributes }) {
    const { width, height, ...rest } = HTMLAttributes;
    const style = [
      width  ? `width:${typeof width  === 'number' ? width  + 'px' : width}` : '',
      height ? `height:${typeof height === 'number' ? height + 'px' : height}` : '',
    ].filter(Boolean).join(';');
    return ['img', { ...rest, ...(style ? { style } : {}) }];
  },
}).configure({
  allowBase64: true,
  inline: false,
  HTMLAttributes: { class: 'cv-tt-image' },
});

export function buildExtensions({ placeholder } = {}) {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      // GlobalDragHandle (and our TrailingNode) ship their own positioning;
      // disable Tiptap's gapcursor to avoid double caret artifacts. We add
      // HorizontalRule below so the `---` markdown shortcut keeps working.
      horizontalRule: false,
      gapcursor: false,
      dropcursor: { color: '#CC5C36', width: 3 },
      // History stays on (Ctrl+Z / Ctrl+Shift+Z)
    }),
    HorizontalRule,

    Underline,
    Link.configure({
      openOnClick: false,
      autolink: true,
      linkOnPaste: true,
      HTMLAttributes: { rel: 'noopener noreferrer nofollow', target: '_blank' },
    }),

    ImageWithUploadPlaceholder,

    TaskList,
    TaskItem.configure({ nested: true }),

    Table.configure({ resizable: true, HTMLAttributes: { class: 'cv-tt-table' } }),
    TableRow,
    TableHeader,
    TableCell,

    Callout,
    Bookmark,
    CustomKeymap,
    TrailingNode,
    CharacterCount.configure(),

    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    FontSize,
    Color,
    Highlight.configure({ multicolor: true }),

    Placeholder.configure({
      placeholder: ({ node }) => {
        if (placeholder) return placeholder;
        if (node.type.name === 'heading') return '제목';
        return "내용을 입력하거나 '/' 키로 블록을 추가하세요…";
      },
      includeChildren: true,
    }),

    Markdown.configure({
      html: false,
      tightLists: true,
      bulletListMarker: '-',
      linkify: true,
      breaks: false,
      transformPastedText: true,
      transformCopiedText: false,
    }),

    SlashCommand.configure({
      suggestion: {
        items: ({ query }) => {
          const q = (query || '').toLowerCase();
          if (!q) return suggestionItems;
          return suggestionItems.filter((item) => {
            const hay = (item.title + ' ' + (item.searchTerms || []).join(' ')).toLowerCase();
            return hay.includes(q);
          });
        },
        render: renderSlashMenu,
      },
    }),
  ];
}
