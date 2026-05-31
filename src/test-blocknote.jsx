// Isolation test for the Tiptap editor.
// Open with ?test=1 in the dev server URL.
import React from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';

export default function TiptapIsolationTest() {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: "여기에 '/' 또는 텍스트를 입력해보세요…" }),
    ],
    content: '<h2>Tiptap 격리 마운트 테스트</h2><p>이 화면이 보이면 ProseMirror가 이 환경에서 정상 동작합니다.</p>',
  });

  return (
    <div style={{ padding: 40, maxWidth: 800, margin: '40px auto', background: '#fff',
                  border: '1px solid #ddd', borderRadius: 12, minHeight: 320,
                  fontFamily: "'Source Sans 3','Pretendard',sans-serif" }}>
      <h1 style={{ fontSize: 18, marginTop: 0, color: '#555' }}>
        Tiptap 마운트 검증 (StarterKit only)
      </h1>
      <hr style={{ border: 0, borderTop: '1px solid #eee', margin: '12px 0 20px' }} />
      <div className="cv-tiptap-host">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
