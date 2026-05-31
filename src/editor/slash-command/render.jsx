// Slash-menu popup rendering — modeled on novel's `renderItems()` factory.
// Uses Tiptap's ReactRenderer + tippy.js to position the menu under the
// caret, and forwards keyboard navigation back to the React component.

import React, { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, forwardRef } from 'react';
import { ReactRenderer } from '@tiptap/react';
import tippy from 'tippy.js';
import { editorBoundary } from '../boundary.js';

const SlashMenuList = forwardRef(({ items, command }, ref) => {
  const [selected, setSelected] = useState(0);
  const listRef = useRef(null);

  // Reset selection whenever the filtered item set changes
  useEffect(() => { setSelected(0); }, [items]);

  // Keep the highlighted row scrolled into view
  useLayoutEffect(() => {
    const el = listRef.current && listRef.current.children[selected];
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  const selectItem = (idx) => {
    const item = items[idx];
    if (item) command(item);
  };

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }) => {
      if (event.key === 'ArrowUp') {
        setSelected((s) => (s + items.length - 1) % Math.max(items.length, 1));
        return true;
      }
      if (event.key === 'ArrowDown') {
        setSelected((s) => (s + 1) % Math.max(items.length, 1));
        return true;
      }
      if (event.key === 'Enter') {
        selectItem(selected);
        return true;
      }
      return false;
    },
  }));

  return (
    <div className="cv-slash-popup" role="listbox">
      <div className="cv-slash-popup-header">기본 블록</div>
      {items.length === 0 ? (
        <div className="cv-slash-popup-empty">검색 결과가 없습니다</div>
      ) : (
        <div ref={listRef} className="cv-slash-popup-list">
          {items.map((item, idx) => (
            <button
              key={item.title}
              type="button"
              role="option"
              aria-selected={idx === selected}
              className={`cv-slash-popup-item ${idx === selected ? 'is-active' : ''}`}
              onMouseEnter={() => setSelected(idx)}
              onMouseDown={(e) => { e.preventDefault(); selectItem(idx); }}
            >
              <span className="cv-slash-popup-icon">{item.icon}</span>
              <span className="cv-slash-popup-text">
                <span className="cv-slash-popup-title">{item.title}</span>
                <span className="cv-slash-popup-desc">{item.description}</span>
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="cv-slash-popup-footer">
        <span>↑↓ 이동</span>
        <span>↵ 선택</span>
        <span>esc 닫기</span>
      </div>
    </div>
  );
});

export function renderSlashMenu() {
  let component = null;
  let popup = null;

  return {
    onStart: (props) => {
      // Don't open inside a code block — novel does the same check.
      const $from = props.editor.state.selection.$from;
      const parent = $from.node($from.depth);
      if (parent.type.name === 'codeBlock') return false;

      component = new ReactRenderer(SlashMenuList, { props, editor: props.editor });

      popup = tippy('body', {
        getReferenceClientRect: props.clientRect,
        appendTo: () => editorBoundary.current || document.body,
        content: component.element,
        showOnCreate: true,
        interactive: true,
        trigger: 'manual',
        placement: 'bottom-start',
        theme: 'cv-slash',
        arrow: false,
        offset: [0, 6],
        maxWidth: 'none',
        popperOptions: {
          modifiers: [
            { name: 'flip', options: { fallbackPlacements: ['top-start'] } },
            { name: 'preventOverflow', options: { boundary: editorBoundary.current || 'clippingParents', padding: 8 } },
          ],
        },
      });
    },

    onUpdate(props) {
      component && component.updateProps(props);
      if (props.clientRect && popup && popup[0]) {
        popup[0].setProps({ getReferenceClientRect: props.clientRect });
      }
    },

    onKeyDown(props) {
      if (props.event.key === 'Escape') {
        popup && popup[0] && popup[0].hide();
        return true;
      }
      return component && component.ref && component.ref.onKeyDown(props);
    },

    onExit() {
      popup && popup[0] && popup[0].destroy();
      component && component.destroy();
      popup = null;
      component = null;
    },
  };
}
