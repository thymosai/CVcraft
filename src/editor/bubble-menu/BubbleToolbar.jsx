// Text-selection bubble menu — modeled on novel's `generative-menu-switch.tsx`
// composition (NodeSelector + TextButtons + LinkSelector + ColorSelector),
// but inlined as a single component to keep the dependency surface small.

import React, { useEffect, useRef, useState } from 'react';
import { BubbleMenu } from '@tiptap/react';
import { editorBoundary, findScrollAncestor } from '../boundary.js';

const FORMATS = [
  { name: 'bold',      label: 'B',  style: { fontWeight: 800 },                          run: (e) => e.chain().focus().toggleBold().run(),      check: (e) => e.isActive('bold') },
  { name: 'italic',    label: 'I',  style: { fontStyle: 'italic' },                      run: (e) => e.chain().focus().toggleItalic().run(),    check: (e) => e.isActive('italic') },
  { name: 'underline', label: 'U',  style: { textDecoration: 'underline' },              run: (e) => e.chain().focus().toggleUnderline().run(), check: (e) => e.isActive('underline') },
  { name: 'strike',    label: 'S',  style: { textDecoration: 'line-through' },           run: (e) => e.chain().focus().toggleStrike().run(),    check: (e) => e.isActive('strike') },
  { name: 'code',      label: '</>',style: { fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }, run: (e) => e.chain().focus().toggleCode().run(), check: (e) => e.isActive('code') },
];

const ALIGNS = [
  { name: 'left',    label: '⇤', title: '왼쪽 정렬',  run: (e) => e.chain().focus().setTextAlign('left').run(),    check: (e) => e.isActive({ textAlign: 'left' }) || (!e.isActive({ textAlign: 'center' }) && !e.isActive({ textAlign: 'right' }) && !e.isActive({ textAlign: 'justify' })) },
  { name: 'center',  label: '↔', title: '가운데 정렬', run: (e) => e.chain().focus().setTextAlign('center').run(),  check: (e) => e.isActive({ textAlign: 'center' }) },
  { name: 'right',   label: '⇥', title: '오른쪽 정렬', run: (e) => e.chain().focus().setTextAlign('right').run(),   check: (e) => e.isActive({ textAlign: 'right' }) },
  { name: 'justify', label: '☰', title: '양쪽 정렬',  run: (e) => e.chain().focus().setTextAlign('justify').run(), check: (e) => e.isActive({ textAlign: 'justify' }) },
];

const NODES = [
  { name: '텍스트', run: (e) => e.chain().focus().clearNodes().run(),                      check: (e) => e.isActive('paragraph') && !e.isActive('bulletList') && !e.isActive('orderedList') },
  { name: '제목 1', run: (e) => e.chain().focus().clearNodes().toggleHeading({ level: 1 }).run(), check: (e) => e.isActive('heading', { level: 1 }) },
  { name: '제목 2', run: (e) => e.chain().focus().clearNodes().toggleHeading({ level: 2 }).run(), check: (e) => e.isActive('heading', { level: 2 }) },
  { name: '제목 3', run: (e) => e.chain().focus().clearNodes().toggleHeading({ level: 3 }).run(), check: (e) => e.isActive('heading', { level: 3 }) },
  { name: '글머리', run: (e) => e.chain().focus().clearNodes().toggleBulletList().run(),  check: (e) => e.isActive('bulletList') },
  { name: '번호',   run: (e) => e.chain().focus().clearNodes().toggleOrderedList().run(), check: (e) => e.isActive('orderedList') },
  { name: '할 일', run: (e) => e.chain().focus().clearNodes().toggleTaskList().run(),     check: (e) => e.isActive('taskList') },
  { name: '인용',   run: (e) => e.chain().focus().clearNodes().toggleBlockquote().run(),  check: (e) => e.isActive('blockquote') },
  { name: '코드',   run: (e) => e.chain().focus().clearNodes().toggleCodeBlock().run(),   check: (e) => e.isActive('codeBlock') },
];

const COLORS = [
  { name: '기본', text: 'inherit', bg: 'transparent' },
  { name: '빨강', text: '#E11D48', bg: '#FEE2E2' },
  { name: '주황', text: '#EA580C', bg: '#FFEDD5' },
  { name: '노랑', text: '#CA8A04', bg: '#FEF9C3' },
  { name: '초록', text: '#16A34A', bg: '#DCFCE7' },
  { name: '파랑', text: '#2563EB', bg: '#DBEAFE' },
  { name: '보라', text: '#7C3AED', bg: '#EDE9FE' },
  { name: '회색', text: '#6B7280', bg: '#F3F4F6' },
];

const SIZE_PRESETS = [12, 14, 15, 16, 18, 20, 24, 30, 36, 48];

export function BubbleToolbar({ editor, hostRef }) {
  const [nodeOpen, setNodeOpen]   = useState(false);
  const [linkOpen, setLinkOpen]   = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  const [sizeOpen, setSizeOpen]   = useState(false);
  const [linkValue, setLinkValue] = useState('');
  const [sizeInput, setSizeInput] = useState('');
  const [boundary, setBoundary]   = useState(null);
  const linkInputRef = useRef(null);
  const sizeInputRef = useRef(null);

  // Resolve the boundary lazily — when the BubbleToolbar mounts the host
  // ref is already attached, so this picks up the correct scroll ancestor
  // (project-detail overlay) on the first effect, then re-keys the
  // <BubbleMenu> so tippy recreates with the right `appendTo` + bounds.
  useEffect(() => {
    if (hostRef && hostRef.current) {
      const found = findScrollAncestor(hostRef.current);
      setBoundary(found);
      // Also keep the slash-menu's shared singleton in sync.
      editorBoundary.current = found;
    }
  }, [hostRef]);

  const currentFontSize = editor && editor.getAttributes('textStyle').fontSize;

  useEffect(() => {
    if (linkOpen) {
      const currentHref = editor && editor.getAttributes('link').href;
      setLinkValue(currentHref || '');
      setTimeout(() => linkInputRef.current && linkInputRef.current.focus(), 30);
    }
  }, [linkOpen, editor]);

  useEffect(() => {
    if (sizeOpen) {
      setSizeInput(currentFontSize || '');
      setTimeout(() => sizeInputRef.current && sizeInputRef.current.focus(), 30);
    }
  }, [sizeOpen, currentFontSize]);

  if (!editor) return null;
  // Wait until the host has a known scroll ancestor — otherwise the tippy
  // popup created on first render anchors to document.body, and a later
  // boundary change would force a destructive remount.
  if (!boundary) return null;

  const closePanels = () => {
    setNodeOpen(false); setLinkOpen(false); setColorOpen(false); setSizeOpen(false);
  };

  const applyFontSize = (raw) => {
    const v = String(raw == null ? '' : raw).trim();
    if (!v) { editor.chain().focus().unsetFontSize().run(); }
    else    { editor.chain().focus().setFontSize(v).run(); }
    setSizeOpen(false);
  };

  const currentNode = NODES.find((n) => n.check(editor)) || NODES[0];

  const applyLink = () => {
    const v = linkValue.trim();
    if (!v) { editor.chain().focus().unsetLink().run(); }
    else    { editor.chain().focus().setLink({ href: normalizeUrl(v) }).run(); }
    setLinkOpen(false);
  };

  return (
    <BubbleMenu
      editor={editor}
      tippyOptions={{
        duration: 120, placement: 'top', offset: [0, 8],
        onHidden: closePanels,
        appendTo: () => boundary,
        maxWidth: 'none',
        popperOptions: {
          modifiers: [
            { name: 'flip',            options: { fallbackPlacements: ['bottom'], boundary } },
            { name: 'preventOverflow', options: { boundary, padding: 12, altAxis: true } },
          ],
        },
      }}
      shouldShow={({ editor, from, to }) => {
        if (from === to) return false;
        if (editor.isActive('image')) return false;
        // Hide while slash menu is open
        if (document.querySelector('.tippy-box[data-theme~="cv-slash"]')) return false;
        return true;
      }}
    >
      <div className="cv-tt-bubble">
        {/* Node-type selector */}
        <button type="button" className="cv-tt-bubble-pill"
          onMouseDown={(e) => { e.preventDefault(); setNodeOpen((o) => !o); setLinkOpen(false); setColorOpen(false); setSizeOpen(false); }}>
          {currentNode.name}
          <span className="cv-tt-bubble-caret">▾</span>
        </button>
        {nodeOpen && (
          <div className="cv-tt-bubble-panel">
            {NODES.map((n) => (
              <button key={n.name} type="button"
                className={`cv-tt-bubble-panel-item ${n.check(editor) ? 'is-active' : ''}`}
                onMouseDown={(e) => { e.preventDefault(); n.run(editor); setNodeOpen(false); }}>
                {n.name}
              </button>
            ))}
          </div>
        )}

        <div className="cv-tt-bubble-divider" />

        {/* Font-size selector */}
        <button type="button" className="cv-tt-bubble-pill cv-tt-bubble-size-trigger"
          title="글자 크기"
          onMouseDown={(e) => { e.preventDefault(); setSizeOpen((o) => !o); setNodeOpen(false); setLinkOpen(false); setColorOpen(false); }}>
          <span style={{ fontSize: 11, color: '#A89B91', marginRight: 4 }}>크기</span>
          <span>{currentFontSize || '—'}</span>
          <span className="cv-tt-bubble-caret">▾</span>
        </button>
        {sizeOpen && (
          <div className="cv-tt-bubble-panel cv-tt-bubble-size-panel">
            <div className="cv-tt-bubble-size-input-row">
              <input
                ref={sizeInputRef}
                type="number"
                min={6}
                max={200}
                className="cv-tt-bubble-size-input"
                placeholder="px"
                value={sizeInput}
                onChange={(e) => setSizeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { e.preventDefault(); applyFontSize(sizeInput); }
                  if (e.key === 'Escape') setSizeOpen(false);
                }}
              />
              <button type="button" className="cv-tt-bubble-size-apply"
                onMouseDown={(e) => { e.preventDefault(); applyFontSize(sizeInput); }}>적용</button>
              <button type="button" className="cv-tt-bubble-size-reset"
                title="기본으로"
                onMouseDown={(e) => { e.preventDefault(); applyFontSize(''); }}>↺</button>
            </div>
            <div className="cv-tt-bubble-size-presets">
              {SIZE_PRESETS.map((s) => (
                <button key={s} type="button"
                  className={`cv-tt-bubble-size-preset ${String(s) === String(currentFontSize) ? 'is-active' : ''}`}
                  onMouseDown={(e) => { e.preventDefault(); applyFontSize(s); }}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="cv-tt-bubble-divider" />

        {/* Inline format buttons */}
        {FORMATS.map((f) => (
          <button key={f.name} type="button" title={f.name}
            className={`cv-tt-bubble-btn ${f.check(editor) ? 'is-active' : ''}`}
            style={f.style}
            onMouseDown={(e) => { e.preventDefault(); f.run(editor); }}>
            {f.label}
          </button>
        ))}

        <div className="cv-tt-bubble-divider" />

        {/* Alignment */}
        {ALIGNS.map((a) => (
          <button key={a.name} type="button" title={a.title}
            className={`cv-tt-bubble-btn ${a.check(editor) ? 'is-active' : ''}`}
            onMouseDown={(e) => { e.preventDefault(); a.run(editor); }}>
            {a.label}
          </button>
        ))}

        <div className="cv-tt-bubble-divider" />

        {/* Link */}
        <button type="button" title="링크"
          className={`cv-tt-bubble-btn ${editor.isActive('link') ? 'is-active' : ''}`}
          onMouseDown={(e) => { e.preventDefault(); setLinkOpen((o) => !o); setNodeOpen(false); setColorOpen(false); }}>
          🔗
        </button>
        {linkOpen && (
          <div className="cv-tt-bubble-panel">
            <input
              ref={linkInputRef}
              className="cv-tt-bubble-link-input"
              placeholder="https://..."
              value={linkValue}
              onChange={(e) => setLinkValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyLink(); } if (e.key === 'Escape') setLinkOpen(false); }}
            />
            <div style={{ display: 'flex', gap: 6, padding: '6px 8px' }}>
              <button type="button" className="cv-tt-bubble-btn" onMouseDown={(e) => { e.preventDefault(); applyLink(); }}>적용</button>
              {editor.isActive('link') && (
                <button type="button" className="cv-tt-bubble-btn"
                  onMouseDown={(e) => { e.preventDefault(); editor.chain().focus().unsetLink().run(); setLinkOpen(false); }}>
                  제거
                </button>
              )}
            </div>
          </div>
        )}

        {/* Color */}
        <button type="button" title="색상"
          className={`cv-tt-bubble-btn`}
          onMouseDown={(e) => { e.preventDefault(); setColorOpen((o) => !o); setNodeOpen(false); setLinkOpen(false); }}>
          <span style={{ borderBottom: '3px solid #CC5C36', paddingBottom: 1 }}>A</span>
        </button>
        {colorOpen && (
          <div className="cv-tt-bubble-panel" style={{ minWidth: 220 }}>
            <div className="cv-tt-bubble-panel-section">글자 색</div>
            <div className="cv-tt-bubble-panel-row">
              {COLORS.map((c) => (
                <button key={'t-' + c.name} type="button" title={c.name}
                  className="cv-tt-bubble-swatch"
                  style={{ color: c.text }}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    if (c.text === 'inherit') editor.chain().focus().unsetColor().run();
                    else editor.chain().focus().setColor(c.text).run();
                  }}>
                  A
                </button>
              ))}
            </div>
            <div className="cv-tt-bubble-panel-section">배경 색</div>
            <div className="cv-tt-bubble-panel-row">
              {COLORS.map((c) => (
                <button key={'b-' + c.name} type="button" title={c.name}
                  className="cv-tt-bubble-swatch"
                  style={{ background: c.bg }}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    if (c.bg === 'transparent') editor.chain().focus().unsetHighlight().run();
                    else editor.chain().focus().setHighlight({ color: c.bg }).run();
                  }}>
                  A
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </BubbleMenu>
  );
}

function normalizeUrl(s) {
  const v = s.trim();
  if (!v) return v;
  if (/^https?:\/\//i.test(v)) return v;
  if (/^(mailto:|tel:|\/|#)/i.test(v)) return v;
  if (/\S+@\S+\.\S+/.test(v)) return 'mailto:' + v;
  return 'https://' + v;
}
