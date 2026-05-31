// BlockHandle — Notion-style hover gutter on the left of every block.
// Two buttons:
//   • +  → insert an empty paragraph below the hovered block and focus it
//   • ⋮⋮ → grab handle (HTML5 drag) to reorder blocks
//          left-click (no drag) opens a small dropdown menu with quick
//          actions: delete, duplicate, convert-to-text.
//
// We position the gutter inside the editor host (not document.body) so it
// stays inside the project-detail modal even while the modal scrolls.
//
// Pattern: listen for `mousemove` on the ProseMirror DOM, resolve the
// block at the cursor via `view.posAtCoords`, then absolute-position the
// React buttons next to its bounding rect.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { NodeSelection } from '@tiptap/pm/state';

const HANDLE_OFFSET_X = 38; // gutter width on the left (must match CSS padding-left of .cv-tt-host)
// Long enough that mouse travel from the text area across the gutter is
// always covered. The gutter itself cancels the timer on enter, so a longer
// delay is safe (it just means a tiny lag before hide when actually exiting).
const HIDE_DELAY_MS = 400;

export function BlockHandle({ editor, hostRef }) {
  const [pos, setPos] = useState(null);   // { top, blockPos, blockNode }
  const [menuOpen, setMenuOpen] = useState(false);
  const hideTimerRef = useRef(null);
  const draggingRef = useRef(false);
  const menuRef = useRef(null);
  const gutterRef = useRef(null);

  const clearHide = () => {
    if (hideTimerRef.current) { clearTimeout(hideTimerRef.current); hideTimerRef.current = null; }
  };
  const scheduleHide = () => {
    clearHide();
    // While the menu is open we hold the gutter in place so the user can
    // actually click an item without the whole thing vanishing.
    hideTimerRef.current = setTimeout(() => {
      if (!draggingRef.current && !menuOpen) setPos(null);
    }, HIDE_DELAY_MS);
  };

  const updateFromEvent = useCallback((e) => {
    if (!editor || editor.isDestroyed || !hostRef.current) return;
    // Don't re-resolve while the menu is open — we want the gutter pinned
    // to the block the menu was opened against.
    if (menuOpen) return;
    const view = editor.view;
    const coords = { left: e.clientX, top: e.clientY };

    // Resolve the block under the mouse. If the probe lands outside the
    // editable area (e.g. we're hovering over the gutter or a margin), we
    // simply leave the current pos alone — host-level mouseleave is the
    // only thing that schedules a hide.
    let resolved = view.posAtCoords(coords);
    if (!resolved) {
      const hostRect = hostRef.current.getBoundingClientRect();
      resolved = view.posAtCoords({ left: hostRect.left + HANDLE_OFFSET_X + 24, top: e.clientY });
    }
    if (!resolved) return;

    const $resolved = view.state.doc.resolve(resolved.pos);
    if ($resolved.depth < 1) return;
    const blockPos = $resolved.before(1);
    const blockNode = view.state.doc.nodeAt(blockPos);
    if (!blockNode) return;

    const dom = view.nodeDOM(blockPos);
    if (!dom || !(dom instanceof HTMLElement)) return;
    const rect = dom.getBoundingClientRect();
    const hostRect = hostRef.current.getBoundingClientRect();

    clearHide();
    setPos({
      top: rect.top - hostRect.top + Math.max(0, (rect.height - 24) / 2 - 2),
      blockPos,
      blockNode,
    });
  }, [editor, hostRef, menuOpen]);

  useEffect(() => {
    if (!editor || !hostRef.current) return;

    const host = hostRef.current;
    const dom  = editor.view.dom;
    const onMove      = (e) => updateFromEvent(e);
    // Attach the hide trigger to the *host* (which contains both the
    // ProseMirror and the gutter) so moving the cursor across the gutter
    // does NOT count as leaving — it only fires when the mouse exits the
    // editor altogether. Previously we listened on the ProseMirror DOM and
    // races between mouseleave / mouseenter occasionally left the timer
    // armed even after entering the gutter.
    const onHostLeave = () => scheduleHide();

    dom.addEventListener('mousemove', onMove);
    host.addEventListener('mouseleave', onHostLeave);
    return () => {
      dom.removeEventListener('mousemove', onMove);
      host.removeEventListener('mouseleave', onHostLeave);
      clearHide();
    };
  }, [editor, hostRef, updateFromEvent]);

  // Also hide when the editor itself is destroyed / mode changes
  useEffect(() => () => clearHide(), []);

  // Close the popover on any mousedown outside it.
  useEffect(() => {
    if (!menuOpen) return;
    const onDocMouseDown = (e) => {
      if (menuRef.current && menuRef.current.contains(e.target)) return;
      // Allow clicks on the grip itself to act as a toggle (handled in onClick).
      if (gutterRef.current && gutterRef.current.contains(e.target)) return;
      setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocMouseDown);
    return () => document.removeEventListener('mousedown', onDocMouseDown);
  }, [menuOpen]);

  if (!editor || !pos) return null;

  const insertBelow = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const node = pos.blockNode;
    if (!node) return;
    const insertAt = pos.blockPos + node.nodeSize;
    editor
      .chain()
      .focus()
      .insertContentAt(insertAt, { type: 'paragraph' })
      .setTextSelection(insertAt + 1)
      .run();
  };

  const onHandleDragStart = (e) => {
    if (!editor) return;
    draggingRef.current = true;
    // A drag supersedes any pending click → close the menu so it doesn't
    // float over the drop target.
    setMenuOpen(false);
    // Select the node so ProseMirror knows what's being dragged
    editor.commands.setNodeSelection(pos.blockPos);
    // Required for Firefox drop targets
    try { e.dataTransfer.setData('text/plain', ''); } catch {}
    e.dataTransfer.effectAllowed = 'move';
    // Use the editor DOM as the drag image to match novel UX
    const node = editor.view.nodeDOM(pos.blockPos);
    if (node && node instanceof HTMLElement && e.dataTransfer.setDragImage) {
      e.dataTransfer.setDragImage(node, 12, 12);
    }
  };

  const onHandleDragEnd = () => {
    draggingRef.current = false;
  };

  const onGripClick = (e) => {
    // Click on the handle (not drag): open the quick-action menu, and
    // also park the selection on the block so the bubble menu / keyboard
    // shortcuts see it.
    e.preventDefault();
    e.stopPropagation();
    if (!editor) return;
    editor.commands.setNodeSelection(pos.blockPos);
    setMenuOpen((v) => !v);
  };

  // ── Menu actions ───────────────────────────────────────────────────
  const closeMenu = () => setMenuOpen(false);

  const handleDelete = (e) => {
    e.preventDefault();
    e.stopPropagation();
    editor.chain().focus().setNodeSelection(pos.blockPos).deleteSelection().run();
    closeMenu();
    // The block we were anchored to is gone — drop the gutter so it
    // doesn't briefly render against stale coords.
    setPos(null);
  };

  const handleDuplicate = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const node = pos.blockNode;
    if (!node) return;
    const insertAt = pos.blockPos + node.nodeSize;
    editor.chain().focus().insertContentAt(insertAt, node.toJSON()).run();
    closeMenu();
  };

  const handleConvertToText = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const node = pos.blockNode;
    if (!node) return;
    // Range covers the block's content (exclusive of its open/close tokens).
    const from = pos.blockPos + 1;
    const to = pos.blockPos + node.nodeSize - 1;
    editor
      .chain()
      .focus()
      .setTextSelection({ from, to })
      .setNode('paragraph')
      .run();
    closeMenu();
  };

  const isParagraph = pos.blockNode?.type?.name === 'paragraph';

  return (
    <div
      ref={gutterRef}
      className="cv-tt-block-gutter"
      style={{ top: pos.top }}
      // Cancel the auto-hide timer the moment the cursor enters the gutter,
      // so the user can actually reach the buttons. Re-arm only when the
      // mouse leaves the gutter entirely.
      onMouseEnter={clearHide}
      onMouseLeave={scheduleHide}
    >
      <button
        type="button"
        className="cv-tt-block-btn cv-tt-block-add"
        title="아래에 새 줄 추가"
        onMouseDown={(e) => e.preventDefault()}
        onClick={insertBelow}
      >
        +
      </button>
      <button
        type="button"
        className="cv-tt-block-btn cv-tt-block-grip"
        title="드래그하여 이동 · 클릭하여 메뉴 열기"
        draggable
        onDragStart={onHandleDragStart}
        onDragEnd={onHandleDragEnd}
        onClick={onGripClick}
      >
        <span className="cv-tt-block-grip-dots" />
      </button>

      {menuOpen && (
        <div
          ref={menuRef}
          className="cv-tt-block-menu"
          role="menu"
          // Stop the editor from stealing focus when the user mouses-down
          // on the menu surface itself (between items).
          onMouseDown={(e) => e.preventDefault()}
        >
          <button
            type="button"
            role="menuitem"
            className="cv-tt-block-menu-item cv-tt-block-menu-item-danger"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleDelete}
          >
            <span className="cv-tt-block-menu-icon" aria-hidden="true">×</span>
            <span className="cv-tt-block-menu-label">삭제</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className="cv-tt-block-menu-item"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleDuplicate}
          >
            <span className="cv-tt-block-menu-icon" aria-hidden="true">⎘</span>
            <span className="cv-tt-block-menu-label">복제</span>
          </button>
          {!isParagraph && (
            <button
              type="button"
              role="menuitem"
              className="cv-tt-block-menu-item"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleConvertToText}
            >
              <span className="cv-tt-block-menu-icon" aria-hidden="true">T</span>
              <span className="cv-tt-block-menu-label">텍스트로 변환</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
