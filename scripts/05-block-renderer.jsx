/* eslint-disable */
// ─────────────────────────────────────────────────────────
//  BlockRenderer — renders a single block by type.
//
//  • heading / text / quote / list / divider use RichEditableText
//    (or EditableText) so inline B/I/U/links survive blur.
//  • image blocks always have an aspect-ratio; an image dropped into
//    a sized card fills via object-fit:cover (the user's first ask).
//    A bottom drag handle lets the user re-shape the aspect freely
//    for single-image rows where there are no horizontal handles.
//
//  • RowResizeHandles (formerly ResizeHandles) — column-width handles
//    that only appear when the row has 2+ blocks (unchanged behavior).
// ─────────────────────────────────────────────────────────

function RowResizeHandles({ block, row, blockIdx, accent, onResize }) {
  const startDrag = (side) => (e) => {
    e.stopPropagation(); e.preventDefault();
    const cellEl = e.currentTarget.parentElement;
    if (!cellEl) return;
    const rowEl = cellEl.parentElement;
    if (!rowEl) return;
    const rowRect = rowEl.getBoundingClientRect();
    const colWidth = rowRect.width / 12;
    const startX = e.clientX;
    const startSpan = block.colSpan;
    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dCols = Math.round(dx / colWidth);
      onResize(side === 'right' ? startSpan + dCols : startSpan - dCols);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const isFirst = blockIdx === 0;
  const isLast  = blockIdx === row.blocks.length - 1;
  const handleStyle = (side) => ({
    position:'absolute', [side]: -6, top:'50%',
    transform:'translateY(-50%)',
    width: 10, height: 40,
    background: accent, borderRadius: 4,
    cursor: 'ew-resize',
    boxShadow:'0 2px 8px rgba(0,0,0,0.2)',
    zIndex: 5, opacity: 0.9,
  });

  return (
    <>
      {!isFirst && (
        <div onMouseDown={startDrag('left')} onClick={(e)=>e.stopPropagation()}
             style={handleStyle('left')} title={`너비 ${block.colSpan}/12`} />
      )}
      {!isLast && (
        <div onMouseDown={startDrag('right')} onClick={(e)=>e.stopPropagation()}
             style={handleStyle('right')} title={`너비 ${block.colSpan}/12`} />
      )}
    </>
  );
}

// Vertical drag handle to change image aspect freely (works for single-block rows too).
function ImageBottomResize({ figureRef, accent, onAspectChange }) {
  const onMouseDown = (e) => {
    e.stopPropagation(); e.preventDefault();
    const fig = figureRef.current;
    if (!fig) return;
    const rect = fig.getBoundingClientRect();
    const startW = rect.width;
    const startH = rect.height;
    const startY = e.clientY;
    const onMove = (ev) => {
      const dy = ev.clientY - startY;
      const newH = Math.max(60, startH + dy);
      // Persist as aspectRatio so it scales with column width changes
      onAspectChange(`${Math.round(startW * 100) / 100} / ${Math.round(newH * 100) / 100}`);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div className="cv-img-resize-bottom" onMouseDown={onMouseDown} title="드래그해서 높이 조절" />
  );
}

function BlockRenderer({
  block, idx, total, canEdit,
  accent, fg, muted, borderCol, surface,
  onChange, onRemove, onSelect, onSlashOpen, onSelectionChange,
  onOpenInsertDialog, onOpenLightbox, onAddRecentImage, onChangeAspect,
  isSelected, registerRef,
}) {
  const wrap = (children) => (
    <div ref={registerRef} style={{ width:'100%', position:'relative', overflow:'visible' }}>
      {children}
    </div>
  );

  if (block.type === 'heading') {
    return wrap(
      <h2 style={{ fontFamily:"'Playfair Display', Georgia, serif", fontSize:26, fontWeight:700,
                   color: fg, letterSpacing:'-0.01em', marginBottom:8 }}>
        {canEdit ? (
          <RichEditableText
            tag="span"
            html={block.text}
            onChange={(v) => onChange({ text: v })}
            multiline={false}
            onSlashOpen={null}
            onSelectionChange={onSelectionChange}
          />
        ) : (
          <span dangerouslySetInnerHTML={{ __html: block.text || '' }} />
        )}
      </h2>
    );
  }

  if (block.type === 'text') {
    return wrap(
      <div style={{ fontSize:15, color: fg, lineHeight:1.75, opacity:0.85 }}>
        {canEdit ? (
          <RichEditableText
            tag="div"
            html={block.text}
            onChange={(v) => onChange({ text: v })}
            onSlashOpen={onSlashOpen}
            onSelectionChange={onSelectionChange}
            placeholder="여기에 내용을 작성하세요. '/'를 눌러 블록을 추가하세요."
          />
        ) : (
          <div dangerouslySetInnerHTML={{ __html: block.text || '' }} />
        )}
      </div>
    );
  }

  if (block.type === 'divider') {
    return wrap(<div style={{ height:1, background: borderCol, margin:'4px 0' }}></div>);
  }

  if (block.type === 'quote') {
    return wrap(
      <blockquote style={{ borderLeft:`3px solid ${accent}`, paddingLeft:20, margin:0,
                            fontSize:17, fontStyle:'italic', color: fg, opacity:0.9,
                            lineHeight:1.6, fontFamily:"'Playfair Display', Georgia, serif" }}>
        {canEdit ? (
          <RichEditableText
            tag="div"
            html={block.text}
            onChange={(v) => onChange({ text: v })}
            onSlashOpen={onSlashOpen}
            onSelectionChange={onSelectionChange}
          />
        ) : (
          <div dangerouslySetInnerHTML={{ __html: block.text || '' }} />
        )}
      </blockquote>
    );
  }

  if (block.type === 'list') {
    const items = block.items || [];
    return wrap(
      <ul style={{ listStyle:'none', padding:0, margin:0, fontSize:15, color: fg, opacity:0.88, lineHeight:1.85 }}>
        {items.map((it, i) => (
          <li key={i} style={{ display:'flex', alignItems:'flex-start', gap:12, marginBottom:6 }}>
            <span style={{ color: accent, marginTop:2, flexShrink:0 }}>▸</span>
            <div style={{ flex:1 }}>
              {canEdit ? (
                <EditableText value={it} onChange={(v)=>onChange({ items: items.map((x,j)=>j===i?v:x) })} />
              ) : it}
            </div>
            {canEdit && items.length > 1 && (
              <button onClick={()=>onChange({ items: items.filter((_,j)=>j!==i) })}
                style={{ width:20, height:20, border:'none', background:'transparent',
                         color:'#c44', cursor:'pointer', fontSize:12, opacity:0.5 }}>×</button>
            )}
          </li>
        ))}
        {canEdit && (
          <li style={{ marginTop:8 }}>
            <button onClick={()=>onChange({ items: [...items, '새 항목'] })}
              style={{ padding:'4px 12px', background:'transparent', color: accent,
                       border:`1px dashed ${accent}55`, borderRadius:4,
                       fontSize:12, cursor:'pointer', fontFamily:'inherit' }}>+ 항목</button>
          </li>
        )}
      </ul>
    );
  }

  if (block.type === 'image') {
    return wrap(
      <ImageBlockBody
        block={block} canEdit={canEdit}
        accent={accent} muted={muted}
        onChange={onChange} onRemove={onRemove}
        onSelect={onSelect}
        onOpenInsertDialog={onOpenInsertDialog}
        onOpenLightbox={onOpenLightbox}
        onAddRecentImage={onAddRecentImage}
        onChangeAspect={onChangeAspect}
        isSelected={isSelected}
      />
    );
  }

  return null;
}

// Separated so its hooks aren't conditional on block.type — necessary so that
// changing a block's type (e.g. text → image via BlockMenu) creates a fresh
// component instance instead of violating the rules of hooks.
function ImageBlockBody({
  block, canEdit, accent, muted,
  onChange, onRemove, onSelect,
  onOpenInsertDialog, onOpenLightbox, onAddRecentImage, onChangeAspect,
  isSelected,
}) {
  const figureRef = useRef(null);
  const captionRef = useRef(null);
  const replaceInputRef = useRef(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [showCaption, setShowCaption] = useState(!!block.caption);

  useEffect(() => { if (block.caption) setShowCaption(true); }, [block.caption]);

  const handleReplace = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      // KEY FIX: keep the existing aspectRatio (or set default) so the new
      // image fills the card via object-fit:cover instead of using its natural ratio.
      onChange({ src: ev.target.result, original: ev.target.result, aspectRatio: block.aspectRatio || '16 / 9' });
      if (onAddRecentImage) onAddRecentImage(ev.target.result);
    };
    reader.readAsDataURL(file);
  };

  const downloadImage = () => {
    const a = document.createElement('a');
    a.href = block.src;
    a.download = (block.caption || 'image').replace(/[^\w가-힣\s.-]/g, '_') + '.png';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  };

  const openLightbox = () => onOpenLightbox && onOpenLightbox(block.src);

  const ar = block.aspectRatio || '16 / 9';
  const innerStyle = {
    width:'100%', position:'relative', borderRadius:8, overflow:'hidden',
    background: block.src ? 'transparent' : `${accent}08`,
    cursor: block.src ? (canEdit ? 'pointer' : 'zoom-in') : 'pointer',
    aspectRatio: ar,
  };

  return (
    <figure ref={figureRef}
      className={`cv-img-block ${isSelected ? 'selected' : ''}`}
      style={{ margin:0, width:'100%', display:'flex', flexDirection:'column', position:'relative' }}>
      <div onClick={(e) => {
             e.stopPropagation();
             if (!block.src) {
               if (canEdit && onOpenInsertDialog) onOpenInsertDialog();
               return;
             }
             if (!canEdit) { openLightbox(); return; }
             if (onSelect) onSelect();
           }}
           onDoubleClick={(e) => { if (canEdit && block.src) { e.stopPropagation(); openLightbox(); } }}
           style={innerStyle}>
        {block.src ? (
          <img src={block.src} alt={block.caption || ''}
               style={{ width:'100%', height:'100%', display:'block', objectFit:'cover' }}
               draggable={false} />
        ) : (
          <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column',
                        alignItems:'center', justifyContent:'center',
                        color: accent, fontSize:13, fontWeight:500,
                        border:`1.5px dashed ${accent}55`, borderRadius:8,
                        cursor: canEdit ? 'pointer' : 'default', gap:8 }}>
            {canEdit ? (
              <>
                <div style={{ fontSize:32, opacity:0.5 }}>🖼</div>
                <div>이미지를 추가하세요</div>
                <div style={{ fontSize:11, color: muted, fontWeight:400 }}>클릭 · 드래그 · Ctrl+V</div>
              </>
            ) : '이미지 없음'}
          </div>
        )}
      </div>

      {canEdit && block.src && (
        <ImageBottomResize
          figureRef={figureRef}
          accent={accent}
          onAspectChange={(v) => onChange({ aspectRatio: v })}
        />
      )}

      {canEdit && block.src && isSelected && (
        <FloatingImageToolbar
          anchorRef={figureRef}
          accent={accent}
          onCrop={() => setCropOpen(true)}
          onReplace={() => replaceInputRef.current && replaceInputRef.current.click()}
          onCaption={() => { setShowCaption(true); setTimeout(() => captionRef.current && captionRef.current.focus(), 50); }}
          onDownload={downloadImage}
          onDelete={onRemove}
          currentAspect={block.aspectRatio}
          onSetAspect={(v) => onChangeAspect && onChangeAspect(v || '16 / 9')}
        />
      )}

      {canEdit && (
        <input ref={replaceInputRef} type="file" accept="image/*"
          onChange={(e) => handleReplace(e.target.files && e.target.files[0])}
          style={{ display:'none' }} />
      )}

      {canEdit && cropOpen && block.src && (
        <ImageCropModal
          src={block.original || block.src}
          accent={accent}
          onCancel={() => setCropOpen(false)}
          onApply={(croppedDataUrl) => {
            onChange({ src: croppedDataUrl, original: block.original || block.src });
            setCropOpen(false);
          }} />
      )}

      {(showCaption || block.caption) && (
        <figcaption style={{ marginTop:6, fontSize:12, color: muted, textAlign:'center',
                              fontStyle:'italic', flexShrink:0 }}>
          {canEdit ? (
            <EditableText value={block.caption || ''}
              onChange={(v) => { onChange({ caption: v }); if (!v) setShowCaption(false); }}
              style={{ display:'inline-block', minWidth:60,
                       color: block.caption ? muted : `${muted}88` }} />
          ) : (block.caption || '')}
        </figcaption>
      )}
    </figure>
  );
}
