// Slash menu items — modeled on novel's `slash-command.tsx`. Each item:
//   { title, description, searchTerms[], iconText, command({editor, range}) }
//
// We use text/SVG icons instead of lucide-react to avoid pulling in another
// dependency. Each command starts with `.deleteRange(range)` to consume the
// typed "/foo" before applying the transformation.

import React from 'react';

const Icon = ({ children }) => (
  <span style={{
    width: 30, height: 30, display: 'inline-flex', alignItems: 'center',
    justifyContent: 'center', background: '#FAF7F1', border: '1px solid #E5DFD3',
    borderRadius: 6, fontSize: 14, fontWeight: 600, color: '#2C2521',
    fontFamily: "'Playfair Display', Georgia, serif",
  }}>{children}</span>
);

export const suggestionItems = [
  {
    title: '텍스트',
    description: '일반 텍스트 단락',
    searchTerms: ['paragraph', 'text', '본문', 'p'],
    icon: <Icon>T</Icon>,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleNode('paragraph', 'paragraph').run();
    },
  },
  {
    title: '제목 1',
    description: '큰 섹션 제목',
    searchTerms: ['h1', 'heading', 'title', '큰제목'],
    icon: <Icon>H₁</Icon>,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setNode('heading', { level: 1 }).run();
    },
  },
  {
    title: '제목 2',
    description: '중간 섹션 제목',
    searchTerms: ['h2', 'heading', 'subtitle', '중간제목'],
    icon: <Icon>H₂</Icon>,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setNode('heading', { level: 2 }).run();
    },
  },
  {
    title: '제목 3',
    description: '작은 섹션 제목',
    searchTerms: ['h3', 'heading', '작은제목'],
    icon: <Icon>H₃</Icon>,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setNode('heading', { level: 3 }).run();
    },
  },
  {
    title: '할 일 목록',
    description: '체크박스가 있는 할 일 목록',
    searchTerms: ['todo', 'task', 'check', 'checkbox', '할일', '체크'],
    icon: <Icon>☐</Icon>,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleTaskList().run();
    },
  },
  {
    title: '글머리 기호 목록',
    description: '간단한 글머리 기호 목록',
    searchTerms: ['bullet', 'list', 'ul', '불릿'],
    icon: <Icon>•</Icon>,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBulletList().run();
    },
  },
  {
    title: '번호 목록',
    description: '순서가 있는 목록',
    searchTerms: ['ordered', 'numbered', 'ol', '번호'],
    icon: <Icon>1.</Icon>,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleOrderedList().run();
    },
  },
  {
    title: '인용',
    description: '인용문 블록',
    searchTerms: ['blockquote', 'quote', '인용'],
    icon: <Icon>❝</Icon>,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range)
        .toggleNode('paragraph', 'paragraph').toggleBlockquote().run();
    },
  },
  {
    title: '코드 블록',
    description: '코드 스니펫',
    searchTerms: ['code', 'codeblock', '코드'],
    icon: <Icon>{'</>'}</Icon>,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleCodeBlock().run();
    },
  },
  {
    title: '콜아웃',
    description: '강조용 박스 (이모지 + 배경)',
    searchTerms: ['callout', 'info', 'note', '강조', '안내', '메모'],
    icon: <Icon>💡</Icon>,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range)
        .insertContent({
          type: 'callout',
          attrs: { emoji: '💡', tone: 'info' },
          content: [{ type: 'paragraph' }],
        }).run();
    },
  },
  {
    title: '표',
    description: '3×3 표 삽입',
    searchTerms: ['table', 'grid', '표', '테이블'],
    icon: <Icon>⊞</Icon>,
    command: ({ editor, range }) => {
      // Tables are block nodes. `insertTable` uses `replaceSelectionWith`,
      // which would leave the host paragraph behind (now empty after
      // deleteRange consumed the typed "/표"). To get the table on the same
      // row the user typed `/` on we drop that empty paragraph first.
      //
      // Two correctness points the previous implementation missed:
      //   1. Read `tr.selection` (the live post-deleteRange cursor), NOT
      //      `state.selection` — the latter is the chainable-state snapshot
      //      and reading it before touching `state.tr` returns the cursor
      //      from BEFORE deleteRange, so the "is empty paragraph?" check
      //      would always be false in the common case.
      //   2. If the host paragraph is the only top-level block, removing it
      //      would violate the doc's `block+` schema — ProseMirror's Fitter
      //      then bails out of the planned delete, leaving the transaction
      //      in an inconsistent shape that can swallow the subsequent
      //      `insertTable`. Skip the paragraph deletion in that case and let
      //      `insertTable` replace/split it itself.
      editor.chain().focus()
        .deleteRange(range)
        .command(({ tr }) => {
          const $from = tr.selection.$from;
          const isEmptyParagraph =
            $from.parent.type.name === 'paragraph' && $from.parent.content.size === 0;
          if (isEmptyParagraph && $from.depth === 1 && tr.doc.childCount > 1) {
            tr.delete($from.before($from.depth), $from.after($from.depth));
          }
          return true;
        })
        .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
        .run();
    },
  },
  {
    title: '구분선',
    description: '시각적 구분선',
    searchTerms: ['divider', 'hr', 'rule', '구분'],
    icon: <Icon>—</Icon>,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setHorizontalRule().run();
    },
  },
  {
    title: '이미지',
    description: '파일 업로드 또는 URL',
    searchTerms: ['image', 'photo', 'picture', '이미지', '사진'],
    icon: <Icon>🖼</Icon>,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).run();
      // Open a hidden file input — same trick as novel's slash-command.tsx
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          editor.chain().focus().setImage({ src: ev.target.result }).run();
        };
        reader.readAsDataURL(file);
      };
      input.click();
    },
  },
  {
    title: '북마크',
    description: 'URL 미리보기 카드 (PDF / 웹사이트)',
    searchTerms: ['bookmark', 'embed', 'link', 'pdf', 'preview', '북마크', '링크', '임베드', '미리보기'],
    icon: <Icon>🔗</Icon>,
    command: ({ editor, range }) => {
      const url = window.prompt('URL을 입력하세요 (PDF 파일 또는 웹사이트)');
      if (!url || !url.trim()) {
        editor.chain().focus().deleteRange(range).run();
        return;
      }
      editor.chain().focus().deleteRange(range).setBookmark(url.trim()).run();
    },
  },
];
