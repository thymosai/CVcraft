/* eslint-disable */
// ─────────────────────────────────────────────────────────
//  Editing UI overlays (positioned outside the doc flow)
//
//  • SlashMenu       — popup for inserting blocks ("/" trigger)
//  • FormatToolbar   — selection-anchored bold/italic/underline/link bar
//  • BlockMenu       — drag-handle context menu (duplicate, delete, type, etc.)
//  • InsertLine      — hover line between rows with a "+" button
// ─────────────────────────────────────────────────────────

// ─── Slash menu ──────────────────────────────────────────
//  Opens at a screen position, focuses a hidden search input
//  (so keystrokes flow there instead of the contenteditable),
//  fires onSelect(type) on Enter.
function SlashMenu({ anchor, onSelect, onClose }) {
  const [search, setSearch] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return BLOCK_LIBRARY;
    return BLOCK_LIBRARY.filter(b =>
      b.label.toLowerCase().includes(q) ||
      b.type.toLowerCase().includes(q) ||
      (b.shortcut && b.shortcut.toLowerCase() === q[0])
    );
  }, [search]);

  useEffect(() => { setActiveIdx(0); }, [search]);

  // Autofocus input so subsequent keystrokes go to the menu, not the contenteditable
  useEffect(() => {
    const t = setTimeout(() => inputRef.current && inputRef.current.focus(), 0);
    return () => clearTimeout(t);
  }, []);

  // Close on outside click
  useEffect(() => {
    const onClick = (e) => {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(e.target)) onClose();
    };
    setTimeout(() => document.addEventListener('mousedown', onClick), 0);
    return () => document.removeEventListener('mousedown', onClick);
  }, [onClose]);

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx(i => (i + 1) % Math.max(filtered.length, 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx(i => (i - 1 + filtered.length) % Math.max(filtered.length, 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const b = filtered[activeIdx];
      if (b) onSelect(b.type);
    } else if (e.key === 'Backspace' && search === '') {
      e.preventDefault();
      onClose();
    }
  };

  // Clamp menu within viewport
  const top  = Math.min(anchor.top + 4, window.innerHeight - 320);
  const left = Math.min(anchor.left, window.innerWidth - 300);

  return (
    <div ref={wrapRef} className="cv-slash-menu" style={{ top, left }}>
      <input
        ref={inputRef}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="블록 검색…"
        style={{
          width: 'calc(100% - 12px)', margin: '4px 6px 6px',
          padding: '6px 8px', border: '1px solid #eee', borderRadius: 5,
          fontFamily: 'inherit', fontSize: 12, outline: 'none', boxSizing: 'border-box',
        }}
      />
      <div className="cv-slash-search">
        {search ? `결과 ${filtered.length}개` : '↑↓ 이동 · Enter 선택 · Esc 취소'}
      </div>
      {filtered.length === 0 && <div className="cv-slash-empty">결과가 없습니다</div>}
      {filtered.map((b, i) => (
        <div
          key={b.type}
          className={`cv-slash-item ${i === activeIdx ? 'active' : ''}`}
          onMouseEnter={() => setActiveIdx(i)}
          onMouseDown={(e) => { e.preventDefault(); onSelect(b.type); }}
        >
          <div className="cv-slash-icon">{b.icon}</div>
          <div className="cv-slash-text">
            <div className="cv-slash-label">{b.label}</div>
            <div className="cv-slash-desc">{b.desc}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Format toolbar (B / I / U / strike / link) ──────────
//  `selection` — { top, left, bottom } from RichEditableText
//  `onCommand(cmd, value?)` — execute formatting command
function FormatToolbar({ selection, onCommand, accent }) {
  const ref = useRef(null);
  const [linkMode, setLinkMode] = useState(false);
  const [linkVal, setLinkVal] = useState('');
  // Snapshot the selection range so we can restore it after typing in the link input
  const savedRangeRef = useRef(null);

  // Stash the live range while the toolbar is up
  useEffect(() => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  }, [selection]);

  if (!selection) return null;

  const restoreSelection = () => {
    const r = savedRangeRef.current;
    if (!r) return;
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
  };

  const cmd = (name, value) => () => {
    restoreSelection();
    onCommand(name, value);
  };

  const applyLink = () => {
    restoreSelection();
    let url = linkVal.trim();
    if (!url) { setLinkMode(false); setLinkVal(''); return; }
    if (!/^[a-z]+:\/\//i.test(url) && !url.startsWith('mailto:') && !url.startsWith('#')) {
      url = 'https://' + url;
    }
    onCommand('createLink', url);
    setLinkMode(false);
    setLinkVal('');
  };

  // Position centered above selection, clamped within viewport
  const top  = Math.max(8, selection.top - 44);
  const left = Math.min(Math.max(120, selection.left), window.innerWidth - 120);

  return (
    <div
      ref={ref}
      className="cv-fmt-toolbar"
      style={{ top, left, transform: 'translateX(-50%)' }}
      onMouseDown={(e) => e.preventDefault() /* keep selection on input */}
    >
      {!linkMode ? (
        <>
          <button className="cv-fmt-btn" title="굵게 (Ctrl+B)" onClick={cmd('bold')}>
            <b>B</b>
          </button>
          <button className="cv-fmt-btn" title="기울임 (Ctrl+I)" onClick={cmd('italic')}>
            <i>I</i>
          </button>
          <button className="cv-fmt-btn" title="밑줄 (Ctrl+U)" onClick={cmd('underline')}>
            <u>U</u>
          </button>
          <button className="cv-fmt-btn" title="취소선" onClick={cmd('strikeThrough')}>
            <s>S</s>
          </button>
          <div className="cv-fmt-divider"></div>
          <button className="cv-fmt-btn" title="링크 추가" onClick={() => setLinkMode(true)}>
            🔗
          </button>
          <button className="cv-fmt-btn" title="서식 제거" onClick={cmd('removeFormat')}>
            ⌫
          </button>
        </>
      ) : (
        <>
          <input
            autoFocus
            className="cv-fmt-link-input"
            placeholder="https://example.com"
            value={linkVal}
            onChange={(e) => setLinkVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); applyLink(); }
              if (e.key === 'Escape') { setLinkMode(false); setLinkVal(''); }
            }}
          />
          <button className="cv-fmt-btn" title="적용" onClick={applyLink}>↵</button>
          <button className="cv-fmt-btn" title="취소" onClick={() => { setLinkMode(false); setLinkVal(''); }}>×</button>
        </>
      )}
    </div>
  );
}

// ─── Block context menu (drag handle on the left) ───────
function BlockMenu({ anchor, items, onClose }) {
  const ref = useRef();
  useEffect(() => {
    const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    setTimeout(() => document.addEventListener('mousedown', onClick), 0);
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const top  = Math.min(anchor.top, window.innerHeight - 280);
  const left = Math.min(anchor.left, window.innerWidth - 200);

  return (
    <div ref={ref} className="cv-block-menu" style={{ top, left }}>
      {items.map((it, i) => {
        if (it.divider) return <div key={i} className="cv-block-menu-divider" />;
        return (
          <div
            key={i}
            className={`cv-block-menu-item ${it.danger ? 'danger' : ''}`}
            onClick={() => { it.onClick(); onClose(); }}
          >
            <span className="cv-block-menu-icon">{it.icon}</span>
            <span>{it.label}</span>
            {it.shortcut && <span className="cv-block-menu-shortcut">{it.shortcut}</span>}
          </div>
        );
      })}
    </div>
  );
}

// ─── Insertion line between rows ────────────────────────
//  Renders as a thin row that grows + button on hover.
//  When clicked, opens the block library at that row gap.
function InsertLine({ active, onPick }) {
  return (
    <div className={`cv-insert-line ${active ? 'active' : ''}`} onClick={(e) => {
      e.stopPropagation();
      onPick(e.currentTarget.getBoundingClientRect());
    }}>
      <button className="cv-insert-btn" title="블록 추가" onClick={(e) => {
        e.stopPropagation();
        onPick(e.currentTarget.getBoundingClientRect());
      }}>+</button>
    </div>
  );
}

// ─── Block-library popover (used by InsertLine click) ────
function BlockLibraryPopover({ anchor, onSelect, onClose }) {
  return <SlashMenu anchor={anchor} onSelect={onSelect} onClose={onClose} />;
}
