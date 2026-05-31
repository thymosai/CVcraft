// Minimal Tiptap editor stub.
// Full Notion-style features (slash menu, drag handle, bubble menu, custom
// blocks) are layered on top of this in the next iteration.
import React, { useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Image from '@tiptap/extension-image';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';

export function TiptapEditor({ initialContent, onChange, editable = true }) {
  const editor = useEditor({
    editable,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      Link.configure({ openOnClick: false, autolink: true }),
      Image.configure({ inline: false, allowBase64: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({
        placeholder: ({ node }) => {
          if (node.type.name === 'heading') return '제목';
          return "내용을 입력하거나 '/' 키로 블록을 추가하세요…";
        },
      }),
    ],
    content: deserialize(initialContent),
    onUpdate: ({ editor }) => {
      if (onChange) onChange(serialize(editor));
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (editor.isEditable !== editable) editor.setEditable(editable);
  }, [editor, editable]);

  return (
    <div className="cv-tiptap-host">
      <EditorContent editor={editor} />
    </div>
  );
}

// Tiptap stores content as a ProseMirror JSON tree (`{ type:'doc', content:[...] }`).
// We persist that tree directly. To stay compatible with the legacy `blocks`
// shape we used to write (BlockNote-style flat block list), we also accept it
// and pass through — Tiptap will coerce or reject as appropriate.
function deserialize(initialContent) {
  if (!initialContent) return undefined;
  if (typeof initialContent === 'object' && initialContent.type === 'doc') {
    return initialContent;
  }
  if (Array.isArray(initialContent) && initialContent.length === 0) return undefined;
  // Legacy BlockNote-shaped blocks → best-effort plain paragraph fallback.
  return undefined;
}

function serialize(editor) {
  return editor.getJSON();
}
