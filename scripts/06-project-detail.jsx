/* eslint-disable */
// ─────────────────────────────────────────────────────────
//  ProjectDetail — the big editing surface that opens when
//  a project card is clicked.
//
//  Layout: 12-column row grid (rows[].blocks[].colSpan summing to 12).
//  Editing UX (this is where the "Google Workspace–like" upgrades live):
//    • slash menu in text blocks ("/")
//    • inline format toolbar on text selection
//    • drag-handle context menu per block
//    • "+" insertion lines between rows
//    • undo/redo (Ctrl+Z / Ctrl+Shift+Z)
//    • keyboard shortcuts: Ctrl+D dup, Ctrl+Shift+↑↓ move, Backspace/Delete remove
// ─────────────────────────────────────────────────────────

const MAX_PER_ROW = 4;

function migrateLegacyBlocks(legacy) {
  return (legacy || []).map(b => ({
    id: 'r_' + (b.id || (Date.now() + Math.random().toString(36).slice(2, 6))),
    blocks: [{ ...b, colSpan: 12 }],
  }));
}

function rebalanceRow(row) {
  if (!row.blocks.length) return row;
  const total = row.blocks.reduce((s, b) => s + (b.colSpan || 0), 0);
  if (total === 12) return row;
  const diff = 12 - total;
  const lastIdx = row.blocks.length - 1;
  const blocks = row.blocks.map((b, j) =>
    j === lastIdx ? { ...b, colSpan: Math.max(1, (b.colSpan || 0) + diff) } : b);
  return { ...row, blocks };
}

function RowDropIndicator({ active, accent }) {
  return (
    <div style={{ height: active ? 6 : 0, margin: active ? '8px 0' : '0',
                  transition:'height 0.12s, margin 0.12s', position:'relative', pointerEvents:'none' }}>
      {active && <div style={{ height:3, background: accent, borderRadius:2, boxShadow:`0 0 0 4px ${accent}22` }} />}
    </div>
  );
}

function ProjectDetail({ project, onClose, onUpdate, editable, accent, fg, muted, bg, surface, borderCol }) {
  if (!project) return null;
  const isSample = project.__sample;
  const canEdit = editable && !isSample;
  const overlayRef = useRef(null);
  const containerRef = useRef(null);
  const rowRefs = useRef({});

  // ── History (undo/redo) — keyed by project identity ──
  const projKey = project && (project.__sectionId + ':' + project.__idx);
  const initialRows = Array.isArray(project.rows)
    ? project.rows
    : migrateLegacyBlocks(project.blocks);
  const history = useHistory(initialRows);
  // Reset history when switching projects
  useEffect(() => { history.reset(initialRows); }, [projKey]);
  const rows = history.state || initialRows;

  // Push and persist
  const setRows = useCallback((next, opts = {}) => {
    history.push(next, opts);
    if (canEdit) onUpdate(project.__sectionId, project.__idx, { rows: next });
  }, [history, canEdit, onUpdate, project]);

  // One-shot legacy migration when first opened in editable mode
  useEffect(() => {
    if (!canEdit) return;
    if (Array.isArray(project.rows)) return;
    if (!Array.isArray(project.blocks) || project.blocks.length === 0) return;
    const migrated = migrateLegacyBlocks(project.blocks);
    onUpdate(project.__sectionId, project.__idx, { rows: migrated });
  }, [projKey, canEdit]);

  // ── Local UI state ────────────────────────────────────
  const [selectedCell, setSelectedCell] = useState(null);
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const [recentImages, setRecentImages] = useState([]);
  const [insertDialog, setInsertDialog] = useState(null); // image-insert dialog at {rowIdx, blockIdx}
  const [insertLineMenu, setInsertLineMenu] = useState(null); // {rowIdx, anchor:{top,left}}
  const [slashMenu, setSlashMenu] = useState(null);    // {rowIdx, blockIdx, anchor:{top,left}}
  const [fmtSelection, setFmtSelection] = useState(null); // {top,left,bottom}
  const [blockMenuAt, setBlockMenuAt] = useState(null);  // {rowIdx, blockIdx, anchor:{top,left}}
  const [isPageDragOver, setIsPageDragOver] = useState(false);
  const dragCounterRef = useRef(0);
  const [dropTarget, setDropTarget] = useState(null);

  const pushRecentImage = (src) => {
    if (!src) return;
    setRecentImages(prev => [src, ...prev.filter(s => s !== src)].slice(0, 12));
  };

  // ── Block helpers ────────────────────────────────────
  const makeBlock = useCallback((type) => makeDefaultBlock(type, newId), []);

  const updBlock = useCallback((ri, bi, patch, opts) => {
    const next = rows.map((r, x) =>
      x !== ri ? r : { ...r, blocks: r.blocks.map((b, y) => y === bi ? { ...b, ...patch } : b) });
    setRows(next, opts);
  }, [rows, setRows]);

  const removeBlock = useCallback((ri, bi) => {
    const next = rows
      .map((r, x) => x !== ri ? r : { ...r, blocks: r.blocks.filter((_, y) => y !== bi) })
      .filter(r => r.blocks.length > 0)
      .map(rebalanceRow);
    setRows(next);
  }, [rows, setRows]);

  const duplicateBlock = useCallback((ri, bi) => {
    const src = rows[ri].blocks[bi];
    const copy = { ...src, id: newId('b') };
    // Place as a new full-width row right below
    const next = [...rows];
    next.splice(ri + 1, 0, { id: newId('r'), blocks: [{ ...copy, colSpan: 12 }] });
    setRows(next);
    setSelectedCell({ rowIdx: ri + 1, blockIdx: 0 });
  }, [rows, setRows]);

  const moveRowUp = useCallback((ri) => {
    if (ri <= 0) return;
    const next = [...rows];
    [next[ri - 1], next[ri]] = [next[ri], next[ri - 1]];
    setRows(next);
    setSelectedCell({ rowIdx: ri - 1, blockIdx: 0 });
  }, [rows, setRows]);

  const moveRowDown = useCallback((ri) => {
    if (ri >= rows.length - 1) return;
    const next = [...rows];
    [next[ri], next[ri + 1]] = [next[ri + 1], next[ri]];
    setRows(next);
    setSelectedCell({ rowIdx: ri + 1, blockIdx: 0 });
  }, [rows, setRows]);

  const changeBlockType = useCallback((ri, bi, type) => {
    const old = rows[ri].blocks[bi];
    const replacement = { ...makeBlock(type), id: old.id, colSpan: old.colSpan };
    // Carry over text where possible
    if ((type === 'heading' || type === 'text' || type === 'quote') && old.text) {
      replacement.text = old.text;
    }
    if (type === 'list' && old.text) replacement.items = [old.text];
    const next = rows.map((r, x) =>
      x !== ri ? r : { ...r, blocks: r.blocks.map((b, y) => y === bi ? replacement : b) });
    setRows(next);
  }, [rows, setRows, makeBlock]);

  const addBlockAsRow = useCallback((type, atRowIdx) => {
    if (atRowIdx == null) atRowIdx = rows.length;
    const block = makeBlock(type);
    const newRow = { id: newId('r'), blocks: [block] };
    const next = [...rows];
    next.splice(atRowIdx, 0, newRow);
    setRows(next);
    return { rowIdx: atRowIdx, blockIdx: 0 };
  }, [rows, setRows, makeBlock]);

  const addBlockToRow = useCallback((type, ri, bi) => {
    if (ri < 0 || ri >= rows.length) return null;
    const row = rows[ri];
    if (row.blocks.length >= MAX_PER_ROW) return addBlockAsRow(type, ri + 1);
    const blocks = [...row.blocks];
    const largestIdx = blocks.reduce((m, b, j) => b.colSpan > blocks[m].colSpan ? j : m, 0);
    const taken = Math.max(1, Math.floor(blocks[largestIdx].colSpan / 2));
    if (blocks[largestIdx].colSpan - taken < 1) return addBlockAsRow(type, ri + 1);
    blocks[largestIdx] = { ...blocks[largestIdx], colSpan: blocks[largestIdx].colSpan - taken };
    const insertAt = Math.max(0, Math.min(bi, blocks.length));
    blocks.splice(insertAt, 0, { ...makeBlock(type), colSpan: taken });
    const next = rows.map((r, x) => x === ri ? { ...r, blocks } : r);
    setRows(next);
    return { rowIdx: ri, blockIdx: insertAt };
  }, [rows, setRows, makeBlock, addBlockAsRow]);

  const moveBlock = useCallback((fromRi, fromBi, target) => {
    if (fromRi < 0 || fromRi >= rows.length) return;
    const fromRow = rows[fromRi];
    if (!fromRow || fromBi < 0 || fromBi >= fromRow.blocks.length) return;
    const moved = fromRow.blocks[fromBi];
    let next = rows.map(r => ({ ...r, blocks: [...r.blocks] }));

    next[fromRi].blocks.splice(fromBi, 1);
    let sourceEmptied = false;
    if (next[fromRi].blocks.length === 0) {
      next.splice(fromRi, 1); sourceEmptied = true;
    } else next[fromRi] = rebalanceRow(next[fromRi]);

    let targetRi = target.rowIdx;
    if (sourceEmptied && fromRi < targetRi) targetRi -= 1;

    if (target.kind === 'row-gap') {
      next.splice(targetRi, 0, { id: newId('r'), blocks: [{ ...moved, colSpan: 12 }] });
      setRows(next); return;
    }
    const row = next[targetRi];
    if (!row || row.blocks.length >= MAX_PER_ROW) {
      next.splice((row ? targetRi + 1 : next.length), 0, { id: newId('r'), blocks: [{ ...moved, colSpan: 12 }] });
      setRows(next); return;
    }
    const blocks = [...row.blocks];
    const largestIdx = blocks.reduce((m, b, j) => b.colSpan > blocks[m].colSpan ? j : m, 0);
    const taken = Math.max(1, Math.floor(blocks[largestIdx].colSpan / 2));
    if (blocks[largestIdx].colSpan - taken < 1) {
      next.splice(targetRi + 1, 0, { id: newId('r'), blocks: [{ ...moved, colSpan: 12 }] });
    } else {
      blocks[largestIdx] = { ...blocks[largestIdx], colSpan: blocks[largestIdx].colSpan - taken };
      const insertAt = Math.max(0, Math.min(target.blockIdx, blocks.length));
      blocks.splice(insertAt, 0, { ...moved, colSpan: taken });
      next[targetRi] = { ...row, blocks };
    }
    setRows(next);
  }, [rows, setRows]);

  const resizeBlock = useCallback((ri, bi, newSpan) => {
    const row = rows[ri];
    if (!row || row.blocks.length === 1) return;
    newSpan = Math.max(1, Math.min(11, newSpan));
    const cur = row.blocks[bi].colSpan;
    const delta = newSpan - cur;
    if (delta === 0) return;
    const sibIdx = bi < row.blocks.length - 1 ? bi + 1 : bi - 1;
    const sibSpan = row.blocks[sibIdx].colSpan;
    const newSibSpan = sibSpan - delta;
    if (newSibSpan < 1) return;
    const next = rows.map((r, x) => {
      if (x !== ri) return r;
      return { ...r, blocks: r.blocks.map((b, y) => {
        if (y === bi) return { ...b, colSpan: newSpan };
        if (y === sibIdx) return { ...b, colSpan: newSibSpan };
        return b;
      }) };
    });
    setRows(next, { coalesceKey: `resize:${ri}:${bi}` });
  }, [rows, setRows]);

  // Clear selection on stale indexes
  const rowsKey = rows.map(r => r.blocks.length).join('|');
  useEffect(() => {
    if (!selectedCell) return;
    const { rowIdx, blockIdx } = selectedCell;
    if (rowIdx < 0 || rowIdx >= rows.length) { setSelectedCell(null); return; }
    if (blockIdx < 0 || blockIdx >= rows[rowIdx].blocks.length) setSelectedCell(null);
  }, [rowsKey, selectedCell]);

  // ── Keyboard shortcuts ───────────────────────────────
  useEffect(() => {
    if (!canEdit) return;
    const onKey = (e) => {
      const ae = document.activeElement;
      const inEditable = ae && (ae.isContentEditable || ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA');
      const ctrl = e.ctrlKey || e.metaKey;

      // Undo/Redo
      if (ctrl && (e.key === 'z' || e.key === 'Z')) {
        if (e.shiftKey) {
          const next = history.redo();
          if (next != null) { e.preventDefault(); onUpdate(project.__sectionId, project.__idx, { rows: next }); }
        } else {
          const next = history.undo();
          if (next != null) { e.preventDefault(); onUpdate(project.__sectionId, project.__idx, { rows: next }); }
        }
        return;
      }
      if (ctrl && (e.key === 'y' || e.key === 'Y')) {
        const next = history.redo();
        if (next != null) { e.preventDefault(); onUpdate(project.__sectionId, project.__idx, { rows: next }); }
        return;
      }

      // Selection-required shortcuts
      if (!selectedCell) {
        if (e.key === 'Escape') setSlashMenu(null);
        return;
      }
      const { rowIdx, blockIdx } = selectedCell;

      if (e.key === 'Escape') {
        setSelectedCell(null);
        setSlashMenu(null);
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && !inEditable) {
        e.preventDefault();
        removeBlock(rowIdx, blockIdx);
        setSelectedCell(null);
        return;
      }
      if (ctrl && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        duplicateBlock(rowIdx, blockIdx);
        return;
      }
      if (ctrl && e.shiftKey && e.key === 'ArrowUp') {
        e.preventDefault();
        moveRowUp(rowIdx);
        return;
      }
      if (ctrl && e.shiftKey && e.key === 'ArrowDown') {
        e.preventDefault();
        moveRowDown(rowIdx);
        return;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canEdit, selectedCell, rows, history, removeBlock, duplicateBlock, moveRowUp, moveRowDown, onUpdate, project]);

  // ── Page-level paste — clipboard image becomes a new row ─
  useEffect(() => {
    if (!canEdit) return;
    const onPaste = (e) => {
      const ae = document.activeElement;
      if (ae && (ae.isContentEditable || ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) return;
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (it.kind === 'file' && it.type.indexOf('image') === 0) {
          const file = it.getAsFile();
          if (!file) continue;
          e.preventDefault();
          const reader = new FileReader();
          reader.onload = (ev) => {
            const src = ev.target.result;
            const block = { ...makeBlock('image'), colSpan: 12, src, original: src, aspectRatio: '16 / 9' };
            const next = [...rows, { id: newId('r'), blocks: [block] }];
            setRows(next);
            pushRecentImage(src);
            setSelectedCell({ rowIdx: next.length - 1, blockIdx: 0 });
          };
          reader.readAsDataURL(file);
          return;
        }
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [canEdit, rows, setRows, makeBlock]);

  // ── Drop target computation ─────────────────────────
  const computeDropTarget = (clientX, clientY) => {
    if (!rows.length) return { kind: 'row-gap', rowIdx: 0 };
    let inRow = -1;
    for (let i = 0; i < rows.length; i++) {
      const el = rowRefs.current[i]; if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (clientY >= rect.top && clientY <= rect.bottom) { inRow = i; break; }
    }
    if (inRow >= 0) {
      const rowEl = rowRefs.current[inRow];
      const blocks = rows[inRow].blocks;
      if (blocks.length >= MAX_PER_ROW) {
        const rect = rowEl.getBoundingClientRect();
        const mid = rect.top + rect.height / 2;
        return { kind: 'row-gap', rowIdx: clientY < mid ? inRow : inRow + 1 };
      }
      let target = blocks.length;
      const cellEls = Array.from(rowEl.querySelectorAll('[data-cell="1"]'));
      for (let j = 0; j < cellEls.length; j++) {
        const cr = cellEls[j].getBoundingClientRect();
        const mid = cr.left + cr.width / 2;
        if (clientX < mid) { target = j; break; }
      }
      return { kind: 'cell-gap', rowIdx: inRow, blockIdx: target };
    }
    let target = rows.length;
    for (let i = 0; i < rows.length; i++) {
      const el = rowRefs.current[i]; if (!el) continue;
      const rect = el.getBoundingClientRect();
      const mid = rect.top + rect.height / 2;
      if (clientY < mid) { target = i; break; }
    }
    return { kind: 'row-gap', rowIdx: target };
  };

  const onContainerDragOver = (e) => {
    if (!canEdit) return;
    e.preventDefault();
    const types = e.dataTransfer.types;
    const isTool = types && (types.includes('application/x-tool') || types.includes('text/plain'));
    const isCell = types && types.includes('application/x-block-cell');
    const isFile = types && types.includes('Files');
    e.dataTransfer.dropEffect = isCell ? 'move' : ((isTool || isFile) ? 'copy' : 'none');
    setDropTarget(computeDropTarget(e.clientX, e.clientY));
  };
  const onContainerDrop = (e) => {
    if (!canEdit) return;
    e.preventDefault();
    setIsPageDragOver(false);
    dragCounterRef.current = 0;
    const target = dropTarget || computeDropTarget(e.clientX, e.clientY);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const imgFiles = Array.from(files).filter(f => f.type && f.type.indexOf('image') === 0);
      if (imgFiles.length > 0) {
        let pending = imgFiles.length;
        const results = new Array(imgFiles.length);
        imgFiles.forEach((file, i) => {
          const reader = new FileReader();
          reader.onload = (ev) => {
            results[i] = ev.target.result;
            pending--;
            if (pending === 0) {
              const newRows = results.map(src => ({
                id: newId('r'),
                blocks: [{ ...makeBlock('image'), colSpan: 12, src, original: src, aspectRatio: '16 / 9' }]
              }));
              const insertAt = target.kind === 'row-gap' ? target.rowIdx : target.rowIdx + 1;
              const next = [...rows];
              next.splice(insertAt, 0, ...newRows);
              setRows(next);
              results.forEach(pushRecentImage);
              setSelectedCell({ rowIdx: insertAt, blockIdx: 0 });
            }
          };
          reader.readAsDataURL(file);
        });
        setDropTarget(null);
        return;
      }
    }

    let tool = e.dataTransfer.getData('application/x-tool');
    if (!tool) {
      const fallback = e.dataTransfer.getData('text/plain');
      if (fallback && BLOCK_LIBRARY.some(b => b.type === fallback)) tool = fallback;
    }
    const cellStr = e.dataTransfer.getData('application/x-block-cell');

    if (tool) {
      let inserted;
      if (target.kind === 'row-gap') inserted = addBlockAsRow(tool, target.rowIdx);
      else inserted = addBlockToRow(tool, target.rowIdx, target.blockIdx);
      if (inserted && tool === 'image') {
        setSelectedCell(inserted);
        setInsertDialog(inserted);
      }
    } else if (cellStr) {
      try {
        const parsed = JSON.parse(cellStr);
        if (typeof parsed.rowIdx === 'number' && typeof parsed.blockIdx === 'number') {
          moveBlock(parsed.rowIdx, parsed.blockIdx, target);
        }
      } catch (err) {}
    }
    setDropTarget(null);
  };

  const onPageDragEnter = (e) => {
    if (!canEdit) return;
    const types = e.dataTransfer && e.dataTransfer.types;
    if (!types || !types.includes('Files')) return;
    dragCounterRef.current++;
    setIsPageDragOver(true);
  };
  const onPageDragLeave = (e) => {
    if (!canEdit) return;
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) setIsPageDragOver(false);
  };

  // Tags handlers
  const tags = project.tags || [];
  const upd = (patch) => { if (!canEdit) return; onUpdate(project.__sectionId, project.__idx, patch); };
  const updTag    = (i, val) => upd({ tags: tags.map((t, x) => x === i ? val : t) });
  const removeTag = (i) => upd({ tags: tags.filter((_, x) => x !== i) });
  const addTag    = () => upd({ tags: [...tags, '새 태그'] });

  // Scroll detail to top when project switches
  useEffect(() => {
    if (overlayRef.current) {
      overlayRef.current.scrollTop = 0;
      let node = overlayRef.current.parentElement;
      while (node && node !== document.body) {
        if (node.classList && node.classList.contains('editor-preview')) { node.scrollTop = 0; break; }
        node = node.parentElement;
      }
    }
  }, [projKey]);

  const E = ({ value, onChange, ...rest }) => (
    canEdit
      ? <EditableText value={value} onChange={onChange} {...rest} />
      : <span>{value}</span>
  );

  // ── Slash menu helpers ─────────────────────────────────
  const openSlashMenu = (rowIdx, blockIdx, anchor) => {
    setSlashMenu({ rowIdx, blockIdx, anchor });
  };
  const handleSlashSelect = (type) => {
    if (!slashMenu) return;
    const { rowIdx, blockIdx } = slashMenu;
    const cur = rows[rowIdx] && rows[rowIdx].blocks[blockIdx];
    setSlashMenu(null);
    if (!cur) return;
    // If current block is empty text — replace it. Otherwise insert below.
    const isEmptyText = cur.type === 'text' && (!cur.text || /^\s*$/.test(stripHtml(cur.text)));
    if (isEmptyText) {
      changeBlockType(rowIdx, blockIdx, type);
      setSelectedCell({ rowIdx, blockIdx });
    } else {
      const inserted = addBlockAsRow(type, rowIdx + 1);
      if (inserted) setSelectedCell(inserted);
      if (type === 'image' && inserted) setInsertDialog(inserted);
    }
  };

  // Format toolbar
  const onFormatCommand = (cmd, value) => {
    document.execCommand(cmd, false, value);
    // contentEditable's input event will persist
  };

  // Block menu (right-click or drag-handle click)
  const openBlockMenu = (ri, bi, anchor) => {
    setBlockMenuAt({ rowIdx: ri, blockIdx: bi, anchor });
  };

  const blockMenuItems = (() => {
    if (!blockMenuAt) return [];
    const { rowIdx, blockIdx } = blockMenuAt;
    const cur = rows[rowIdx] && rows[rowIdx].blocks[blockIdx];
    if (!cur) return [];
    const items = [
      { icon: '⧉', label: '복제',     shortcut: 'Ctrl+D',       onClick: () => duplicateBlock(rowIdx, blockIdx) },
      { icon: '↑', label: '위로',     shortcut: 'Ctrl+Shift+↑', onClick: () => moveRowUp(rowIdx) },
      { icon: '↓', label: '아래로',   shortcut: 'Ctrl+Shift+↓', onClick: () => moveRowDown(rowIdx) },
      { divider: true },
    ];
    BLOCK_LIBRARY.filter(b => b.type !== cur.type).forEach(b => {
      items.push({ icon: b.icon, label: `${b.label}로 변경`, onClick: () => changeBlockType(rowIdx, blockIdx, b.type) });
    });
    items.push({ divider: true });
    items.push({ icon: '🗑', label: '삭제', shortcut: 'Del', danger: true, onClick: () => { removeBlock(rowIdx, blockIdx); setSelectedCell(null); } });
    return items;
  })();

  return (
    <div ref={overlayRef}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
        else if (selectedCell) setSelectedCell(null);
      }}
      onDragEnter={onPageDragEnter}
      onDragLeave={onPageDragLeave}
      style={{ position:'absolute', inset:0, background:'rgba(20,18,15,0.55)',
               backdropFilter:'blur(4px)', display:'flex', alignItems:'flex-start',
               justifyContent:'center', padding:'24px 16px 64px', overflowY:'auto', zIndex:100 }}>
      <div style={{ width:'100%', maxWidth: canEdit ? 1080 : 880, display:'flex', gap:18, alignItems:'flex-start' }}>

        {canEdit && (
          <div style={{ width:200, flexShrink:0, background: surface, borderRadius:12,
                        padding:'18px 14px', boxShadow:'0 12px 36px rgba(0,0,0,0.18)',
                        position:'sticky', top:0 }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:12 }}>
              <div style={{ fontSize:10, fontWeight:600, letterSpacing:'0.16em',
                            textTransform:'uppercase', color: muted, paddingLeft:6 }}>도구</div>
              <div style={{ display:'flex', gap:4 }}>
                <button title="실행 취소 (Ctrl+Z)" disabled={!history.canUndo}
                  onClick={() => {
                    const next = history.undo();
                    if (next != null) onUpdate(project.__sectionId, project.__idx, { rows: next });
                  }}
                  style={{ width:24, height:24, border:'none', background:'transparent',
                           cursor: history.canUndo ? 'pointer' : 'not-allowed',
                           color: history.canUndo ? fg : muted, opacity: history.canUndo ? 1 : 0.4,
                           fontSize:13, borderRadius:4, fontFamily:'inherit' }}>↶</button>
                <button title="다시 실행 (Ctrl+Shift+Z)" disabled={!history.canRedo}
                  onClick={() => {
                    const next = history.redo();
                    if (next != null) onUpdate(project.__sectionId, project.__idx, { rows: next });
                  }}
                  style={{ width:24, height:24, border:'none', background:'transparent',
                           cursor: history.canRedo ? 'pointer' : 'not-allowed',
                           color: history.canRedo ? fg : muted, opacity: history.canRedo ? 1 : 0.4,
                           fontSize:13, borderRadius:4, fontFamily:'inherit' }}>↷</button>
              </div>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
              {BLOCK_LIBRARY.map(tool => (
                <div key={tool.type} draggable
                  onDragStart={(e)=>{
                    e.dataTransfer.setData('application/x-tool', tool.type);
                    e.dataTransfer.setData('text/plain', tool.type);
                    e.dataTransfer.effectAllowed = 'copyMove';
                  }}
                  onClick={()=>{
                    const inserted = addBlockAsRow(tool.type);
                    if (tool.type === 'image' && inserted) {
                      setSelectedCell(inserted);
                      setInsertDialog(inserted);
                    }
                  }}
                  style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 12px',
                           background:'transparent', border:'1px solid transparent', borderRadius:8,
                           cursor:'grab', textAlign:'left', fontFamily:'inherit',
                           transition:'background 0.15s, border-color 0.15s', userSelect:'none' }}
                  onMouseEnter={(e)=>{ e.currentTarget.style.background = `${accent}0E`; e.currentTarget.style.borderColor = `${accent}33`; }}
                  onMouseLeave={(e)=>{ e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; }}>
                  <div style={{ width:30, height:30, display:'flex', alignItems:'center',
                                justifyContent:'center', background:`${accent}15`,
                                color: accent, borderRadius:6, fontSize:14, fontWeight:600, flexShrink:0 }}>{tool.icon}</div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:13, fontWeight:600, color: fg, marginBottom:1 }}>{tool.label}</div>
                    <div style={{ fontSize:11, color: muted }}>{tool.desc}</div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ marginTop:14, padding:'10px 12px', background:`${accent}08`,
                          borderRadius:8, fontSize:11, color: muted, lineHeight:1.5 }}>
              💡 텍스트 블록에서 <strong style={{ color: accent }}>/</strong>를 누르면 빠른 삽입.
              텍스트를 드래그해 선택하면 위에 서식 툴바가 나타납니다.
            </div>
          </div>
        )}

        {/* Content card */}
        <div style={{ flex:1, background: bg, borderRadius:14,
                      boxShadow:'0 20px 60px rgba(0,0,0,0.25)', position:'relative',
                      fontFamily:"'Source Sans 3','Pretendard',sans-serif", overflow:'hidden' }}>
          <button onClick={onClose}
            style={{ position:'absolute', top:18, right:18, width:34, height:34, border:'none',
                     background:`${accent}14`, color: accent, borderRadius:'50%',
                     cursor:'pointer', fontSize:18, fontWeight:500, zIndex:2 }}>×</button>

          {/* Header */}
          <div style={{ padding:'40px 56px 36px' }}>
            <div style={{ fontSize:13, color: muted, marginBottom:32, display:'flex', alignItems:'center', gap:10 }}>
              <span onClick={onClose} style={{ cursor:'pointer', transition:'color 0.15s' }}
                onMouseEnter={(e)=>e.currentTarget.style.color = fg}
                onMouseLeave={(e)=>e.currentTarget.style.color = muted}>Home</span>
              <span style={{ opacity:0.4, fontSize:11 }}>›</span>
              <span style={{ color: fg, opacity:0.85 }}>{project.title}</span>
            </div>

            <div style={{ display:'flex', flexWrap:'wrap', gap:8, marginBottom:24, alignItems:'center' }}>
              {tags.map((tag, ti) => (
                <span key={ti} style={{ display:'inline-flex', alignItems:'center', gap:4,
                          padding:'6px 16px', background:`${accent}1A`, color: accent,
                          borderRadius:99, fontSize:13, fontWeight:500, letterSpacing:'-0.005em', position:'relative' }}>
                  <E value={tag} onChange={(v)=>updTag(ti, v)} />
                  {canEdit && (
                    <button onClick={()=>removeTag(ti)}
                      style={{ marginLeft:2, width:16, height:16, border:'none', background:'transparent',
                               color: accent, cursor:'pointer', fontSize:14, padding:0, opacity:0.6 }}>×</button>
                  )}
                </span>
              ))}
              {canEdit && (
                <button onClick={addTag}
                  style={{ padding:'5px 14px', background:'transparent', color: accent,
                           border:`1.5px dashed ${accent}55`, borderRadius:99,
                           fontSize:12, fontWeight:500, cursor:'pointer', fontFamily:'inherit' }}>+ 태그</button>
              )}
            </div>

            <h1 style={{ fontFamily:"'Playfair Display', Georgia, serif", fontSize:44, fontWeight:700,
                          color: fg, lineHeight:1.1, letterSpacing:'-0.015em', marginBottom:20 }}>
              <E value={project.title} onChange={(v)=>upd({ title: v })} />
            </h1>

            <div style={{ display:'flex', alignItems:'center', gap:28, fontSize:14, color: muted, flexWrap:'wrap' }}>
              <div style={{ display:'inline-flex', alignItems:'center', gap:8 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
                <E value={project.period || '기간'} onChange={(v)=>upd({ period: v })} />
              </div>
              <div style={{ display:'inline-flex', alignItems:'center', gap:8 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
                <E value={project.role || '역할'} onChange={(v)=>upd({ role: v })} />
              </div>
            </div>
          </div>

          <div style={{ height:1, background: borderCol, margin:'0 56px' }}></div>

          <div ref={containerRef}
            style={{ padding:'36px 56px 48px', position:'relative' }}
            onDragOver={onContainerDragOver}
            onDrop={onContainerDrop}
            onDragLeave={(e)=>{ if (e.currentTarget.contains(e.relatedTarget)) return; setDropTarget(null); }}>
            <div style={{ fontSize:15, color: fg, lineHeight:1.75, opacity:0.85, marginBottom: rows.length ? 28 : 0 }}>
              {canEdit
                ? <EditableText block multiline value={project.desc} onChange={(v)=>upd({ desc: v })} style={{ display:'block' }} />
                : project.desc}
            </div>

            {canEdit && rows.length > 0 && (
              <InsertLine
                active={insertLineMenu && insertLineMenu.rowIdx === 0}
                onPick={(rect) => setInsertLineMenu({ rowIdx: 0, anchor: { top: rect.bottom, left: rect.left + 24 } })}
              />
            )}
            {canEdit && <RowDropIndicator active={!!(dropTarget && dropTarget.kind==='row-gap' && dropTarget.rowIdx===0)} accent={accent} />}

            {rows.map((row, ri) => (
              <React.Fragment key={row.id}>
                <div ref={(el)=>{ rowRefs.current[ri] = el; }}
                     className="cv-grid-row"
                     style={{ display:'grid', gridTemplateColumns:'repeat(12, minmax(0, 1fr))',
                              gap:16, alignItems:'start', marginBottom: 24 }}>
                  {row.blocks.map((block, bi) => {
                    const selected = canEdit && selectedCell && selectedCell.rowIdx===ri && selectedCell.blockIdx===bi;
                    const isCellDrop = canEdit && dropTarget && dropTarget.kind==='cell-gap' && dropTarget.rowIdx===ri && dropTarget.blockIdx===bi;
                    return (
                      <React.Fragment key={block.id || bi}>
                        {isCellDrop && (
                          <div style={{ gridColumn:'span 1', minWidth:3, background: accent,
                                        borderRadius:2, alignSelf:'stretch',
                                        boxShadow:`0 0 0 4px ${accent}22` }}></div>
                        )}
                        <div data-cell="1" draggable={canEdit}
                          onDragStart={canEdit ? (e)=>{
                            e.dataTransfer.setData('application/x-block-cell', JSON.stringify({ rowIdx: ri, blockIdx: bi }));
                            e.dataTransfer.effectAllowed = 'move';
                          } : undefined}
                          onContextMenu={canEdit ? (e) => {
                            e.preventDefault();
                            setSelectedCell({ rowIdx: ri, blockIdx: bi });
                            openBlockMenu(ri, bi, { top: e.clientY, left: e.clientX });
                          } : undefined}
                          style={{ gridColumn: `span ${block.colSpan}`, position:'relative',
                                   borderRadius: 8,
                                   outline: selected ? `2px solid ${accent}` : 'none',
                                   outlineOffset: 2, transition:'outline-color 0.12s',
                                   minWidth: 0, cursor: canEdit ? 'grab' : 'default' }}>
                          {/* Drag handle (Notion-style ⋮⋮) — visible on hover/select */}
                          {canEdit && (
                            <button
                              className={`cv-block-handle ${selected ? 'show' : ''}`}
                              style={selected ? { display:'flex' } : undefined}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedCell({ rowIdx: ri, blockIdx: bi });
                                const rect = e.currentTarget.getBoundingClientRect();
                                openBlockMenu(ri, bi, { top: rect.bottom + 4, left: rect.left });
                              }}
                              onMouseEnter={(e) => { e.currentTarget.style.display = 'flex'; }}
                              title="블록 메뉴">⋮⋮</button>
                          )}
                          <BlockRenderer
                            block={block} idx={bi} total={row.blocks.length}
                            canEdit={canEdit}
                            accent={accent} fg={fg} muted={muted} borderCol={borderCol} surface={surface}
                            onChange={(patch)=>{
                              // Coalesce text edits into single history step
                              const isTextEdit = patch && (patch.text !== undefined);
                              updBlock(ri, bi, patch, isTextEdit ? { coalesceKey: `text:${ri}:${bi}` } : undefined);
                            }}
                            onRemove={()=>removeBlock(ri, bi)}
                            registerRef={()=>{}}
                            isSelected={!!selected}
                            onSelect={()=>setSelectedCell({ rowIdx: ri, blockIdx: bi })}
                            onSlashOpen={(anchor)=>{ setSelectedCell({ rowIdx: ri, blockIdx: bi }); openSlashMenu(ri, bi, anchor); }}
                            onSelectionChange={(rect) => setFmtSelection(rect)}
                            onOpenInsertDialog={()=>{ setSelectedCell({ rowIdx: ri, blockIdx: bi }); setInsertDialog({ rowIdx: ri, blockIdx: bi }); }}
                            onOpenLightbox={(src)=>setLightboxSrc(src)}
                            onAddRecentImage={pushRecentImage}
                            onChangeAspect={(ar)=>updBlock(ri, bi, { aspectRatio: ar })}
                          />
                          {selected && row.blocks.length > 1 && (
                            <RowResizeHandles
                              block={block} row={row} blockIdx={bi}
                              accent={accent}
                              onResize={(newSpan)=>resizeBlock(ri, bi, newSpan)} />
                          )}
                        </div>
                      </React.Fragment>
                    );
                  })}
                  {canEdit && dropTarget && dropTarget.kind==='cell-gap' && dropTarget.rowIdx===ri && dropTarget.blockIdx===row.blocks.length && (
                    <div style={{ gridColumn:'span 1', minWidth:3, background: accent, borderRadius:2,
                                  alignSelf:'stretch', boxShadow:`0 0 0 4px ${accent}22` }}></div>
                  )}
                </div>
                {canEdit && (
                  <InsertLine
                    active={insertLineMenu && insertLineMenu.rowIdx === ri + 1}
                    onPick={(rect) => setInsertLineMenu({ rowIdx: ri + 1, anchor: { top: rect.bottom, left: rect.left + 24 } })}
                  />
                )}
                {canEdit && <RowDropIndicator active={!!(dropTarget && dropTarget.kind==='row-gap' && dropTarget.rowIdx===ri+1)} accent={accent} />}
              </React.Fragment>
            ))}

            {canEdit && rows.length === 0 && (
              <div onDragOver={(e)=>{ e.preventDefault(); setDropTarget({ kind:'row-gap', rowIdx: 0 }); }}
                style={{ marginTop:24, padding:'40px 24px',
                         background: dropTarget ? `${accent}1A` : `${accent}06`,
                         border:`1.5px dashed ${dropTarget ? accent : accent + '44'}`,
                         borderRadius:10, textAlign:'center', color: muted, fontSize:13,
                         transition:'all 0.15s' }}>
                ← 왼쪽 도구를 클릭하거나 이곳으로 <strong style={{ color: accent }}>드래그</strong>해서 블록을 추가하세요
              </div>
            )}

            {project.link && (
              <a href={project.link} target="_blank" rel="noreferrer"
                style={{ display:'inline-flex', alignItems:'center', gap:8, marginTop:32,
                         padding:'10px 20px', background: accent, color:'#fff',
                         borderRadius:6, fontSize:13, fontWeight:600, textDecoration:'none' }}>프로젝트 보기 →</a>
            )}
          </div>
        </div>
      </div>

      {/* Page-level drag overlay */}
      {canEdit && isPageDragOver && (
        <div aria-hidden="true"
          style={{ position:'fixed', inset:0, background:'rgba(224,92,56,0.08)',
                   border:`3px dashed ${accent}`, pointerEvents:'none', zIndex:120,
                   display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ background:'#fff', padding:'18px 28px', borderRadius:12,
                        boxShadow:'0 12px 40px rgba(0,0,0,0.2)', display:'flex',
                        alignItems:'center', gap:12, fontFamily:'Pretendard,sans-serif' }}>
            <div style={{ fontSize:28 }}>📥</div>
            <div>
              <div style={{ fontSize:14, fontWeight:700, color:'#1A1A2E' }}>이곳에 드롭하여 이미지 추가</div>
              <div style={{ fontSize:11, color:'#888', marginTop:2 }}>여러 파일을 한 번에 놓을 수도 있습니다</div>
            </div>
          </div>
        </div>
      )}

      {canEdit && insertDialog && (
        <ImageInsertDialog accent={accent} recentImages={recentImages}
          onCancel={() => setInsertDialog(null)}
          onApply={(src) => {
            updBlock(insertDialog.rowIdx, insertDialog.blockIdx, {
              src, original: src,
              aspectRatio: (rows[insertDialog.rowIdx].blocks[insertDialog.blockIdx].aspectRatio) || '16 / 9'
            });
            pushRecentImage(src);
            setInsertDialog(null);
          }} />
      )}

      {/* Slash menu */}
      {canEdit && slashMenu && (
        <SlashMenu anchor={slashMenu.anchor}
          onSelect={handleSlashSelect}
          onClose={() => setSlashMenu(null)} />
      )}

      {/* Format toolbar */}
      {canEdit && fmtSelection && (
        <FormatToolbar selection={fmtSelection} accent={accent} onCommand={onFormatCommand} />
      )}

      {/* Block context menu */}
      {canEdit && blockMenuAt && (
        <BlockMenu anchor={blockMenuAt.anchor}
          items={blockMenuItems}
          onClose={() => setBlockMenuAt(null)} />
      )}

      {/* Insert-line popover */}
      {canEdit && insertLineMenu && (
        <BlockLibraryPopover anchor={insertLineMenu.anchor}
          onSelect={(type) => {
            const inserted = addBlockAsRow(type, insertLineMenu.rowIdx);
            setInsertLineMenu(null);
            if (inserted) setSelectedCell(inserted);
            if (type === 'image' && inserted) setInsertDialog(inserted);
          }}
          onClose={() => setInsertLineMenu(null)} />
      )}

      {lightboxSrc && (
        <ImageLightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
      )}
    </div>
  );
}

// ─── Tiny helper ────────────────────────────────────────
function stripHtml(s) {
  if (!s) return '';
  const tmp = document.createElement('div');
  tmp.innerHTML = s;
  return tmp.textContent || '';
}
