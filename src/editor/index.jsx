// NotionEditor — the public entry point for the project-detail body editor.
//
// Composition mirrors novel's `advanced-editor.tsx`:
//   - useEditor(buildExtensions(...))
//   - <EditorContent> for the document
//   - <BubbleToolbar editor={editor}> for the text-selection bubble menu
//   - Slash menu is wired into extensions.js (Tiptap Suggestion + tippy popup)
//   - Drag handle is wired into extensions.js (GlobalDragHandle)
//   - Image paste/drop handled via editorProps below

import React, { useEffect, useMemo, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import { buildExtensions } from './extensions.js';
import { BubbleToolbar } from './bubble-menu/BubbleToolbar.jsx';
import { BlockHandle } from './block-handle/BlockHandle.jsx';
import { ImageResizer } from './image-resizer/ImageResizer.jsx';
import { handleImageDrop, handleImagePaste } from './image-upload.js';
import { editorBoundary, findScrollAncestor } from './boundary.js';
import './styles.css';

const DEFAULT_DOC = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
};

export function NotionEditor({ initialContent, onChange, editable = true, placeholder }) {
  const hostRef = useRef(null);

  // Register the nearest scroll ancestor so slash-menu / bubble-menu popups
  // append themselves *inside* the modal instead of escaping to body.
  useEffect(() => {
    editorBoundary.current = findScrollAncestor(hostRef.current);
    return () => { editorBoundary.current = null; };
  }, []);

  // Build the extension array once per mount. `placeholder` is folded in so
  // changing it remounts the editor with the new prompt.
  const extensions = useMemo(() => buildExtensions({ placeholder }), [placeholder]);

  const initial = useMemo(() => normalizeInitialContent(initialContent), []);
  // We deliberately don't include `initialContent` in deps — Tiptap manages
  // its own state after first mount, and re-feeding it would reset the cursor.

  const onChangeRef = useRef(onChange);
  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

  const editor = useEditor({
    extensions,
    editable,
    content: initial,
    editorProps: {
      attributes: {
        class: 'cv-tt-prosemirror',
        spellCheck: 'false',
      },
      handlePaste: (view, event) => handleImagePaste(view, event),
      handleDrop:  (view, event, _slice, moved) => handleImageDrop(view, event, moved),
    },
    onUpdate({ editor }) {
      const fn = onChangeRef.current;
      if (fn) fn(editor.getJSON());
    },
  });

  // Keep `editable` in sync if the prop changes after mount.
  useEffect(() => {
    if (editor && editor.isEditable !== editable) editor.setEditable(editable);
  }, [editor, editable]);

  return (
    <div ref={hostRef} className="cv-tt-host">
      <EditorContent editor={editor} />
      <BubbleToolbar editor={editor} hostRef={hostRef} />
      <BlockHandle editor={editor} hostRef={hostRef} />
      <ImageResizer editor={editor} hostRef={hostRef} />
    </div>
  );
}

// Accept either a Tiptap JSON doc, a legacy BlockNote-shaped block array,
// or null/undefined. Returns a value safe to pass to useEditor({ content }).
function normalizeInitialContent(input) {
  if (!input) return DEFAULT_DOC;
  if (typeof input === 'object' && input.type === 'doc') return input;
  // Legacy BlockNote shape: array of {type, content, children}. Best-effort
  // flatten — paragraphs preserve text, everything else becomes a paragraph.
  if (Array.isArray(input)) {
    if (input.length === 0) return DEFAULT_DOC;
    const content = input
      .map((b) => migrateBlockNoteNode(b))
      .filter(Boolean);
    if (!content.length) return DEFAULT_DOC;
    return { type: 'doc', content };
  }
  return DEFAULT_DOC;
}

function migrateBlockNoteNode(b) {
  if (!b || typeof b !== 'object') return null;
  const text = Array.isArray(b.content)
    ? b.content.map((c) => (c && c.text) || '').join('')
    : '';
  if (b.type === 'heading') {
    const level = (b.props && b.props.level) || 1;
    return { type: 'heading', attrs: { level }, content: text ? [{ type: 'text', text }] : [] };
  }
  if (b.type === 'bulletListItem' || b.type === 'list') {
    return { type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: text ? [{ type: 'text', text }] : [] }] }] };
  }
  return { type: 'paragraph', content: text ? [{ type: 'text', text }] : [] };
}
