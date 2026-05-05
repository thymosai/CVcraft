/* eslint-disable */
// ─────────────────────────────────────────────────────────
//  Image-related UI — kept intact from the original with
//  small tweaks for the new auto-fit behavior and the
//  vertical resize handle (handled in BlockRenderer).
//
//  • ImageInsertDialog  — Google-Sites-style 3-tab insert dialog
//  • ImageCropModal     — drag-to-crop overlay
//  • ImageLightbox      — fullscreen view
//  • FloatingImageToolbar — anchored to a selected image; aspect/crop/etc.
// ─────────────────────────────────────────────────────────

function ImageInsertDialog({ accent, recentImages, onCancel, onApply }) {
  const [tab, setTab] = useState('upload');
  const [url, setUrl] = useState('');
  const [urlError, setUrlError] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const handleFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => onApply(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleUrl = () => {
    const trimmed = url.trim();
    if (!trimmed) return;
    onApply(trimmed);
  };

  return (
    <div onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
         style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(4px)',
                  display:'flex', alignItems:'center', justifyContent:'center', zIndex:300, padding:24,
                  animation:'fadeIn 0.18s ease' }}>
      <div style={{ background:'#fff', borderRadius:12, width:'100%', maxWidth:480, maxHeight:'90vh',
                    overflow:'hidden', boxShadow:'0 24px 64px rgba(0,0,0,0.4)',
                    fontFamily:'Pretendard,sans-serif', display:'flex', flexDirection:'column' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between',
                      padding:'16px 20px', borderBottom:'1px solid #eee' }}>
          <div style={{ fontSize:15, fontWeight:700, color:'#1A1A2E' }}>이미지 삽입</div>
          <button onClick={onCancel}
                  style={{ width:28, height:28, border:'none', background:'transparent', cursor:'pointer',
                           fontSize:18, color:'#888', fontFamily:'inherit' }}>×</button>
        </div>
        <div style={{ display:'flex', borderBottom:'1px solid #eee' }}>
          {[{k:'upload', l:'업로드'}, {k:'url', l:'URL'}, {k:'recent', l:'최근'}].map(t => (
            <button key={t.k} onClick={() => setTab(t.k)}
              style={{ flex:1, padding:'12px 8px', border:'none', background:'transparent',
                       borderBottom: tab === t.k ? `2px solid ${accent}` : '2px solid transparent',
                       color: tab === t.k ? accent : '#666',
                       fontSize:13, fontWeight:600, cursor:'pointer', fontFamily:'inherit',
                       transition:'all 0.15s' }}>{t.l}</button>
          ))}
        </div>
        <div style={{ padding:20, minHeight:240, maxHeight:400, overflowY:'auto' }}>
          {tab === 'upload' && (
            <div onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                 onDragLeave={() => setDragOver(false)}
                 onDrop={(e) => { e.preventDefault(); setDragOver(false);
                                  handleFile(e.dataTransfer.files && e.dataTransfer.files[0]); }}
                 onClick={() => fileInputRef.current && fileInputRef.current.click()}
                 style={{ border:`2px dashed ${dragOver ? accent : '#ccc'}`, borderRadius:8,
                          padding:'48px 20px', textAlign:'center', cursor:'pointer',
                          background: dragOver ? `${accent}0E` : '#fafafa',
                          transition:'all 0.15s' }}>
              <div style={{ fontSize:36, marginBottom:10, opacity:0.5 }}>☁</div>
              <div style={{ fontSize:14, fontWeight:600, color:'#1A1A2E', marginBottom:4 }}>
                파일을 끌어다 놓거나 클릭
              </div>
              <div style={{ fontSize:12, color:'#888' }}>PNG, JPG, GIF, WebP 지원</div>
              <input ref={fileInputRef} type="file" accept="image/*"
                     onChange={(e) => handleFile(e.target.files && e.target.files[0])}
                     style={{ display:'none' }} />
            </div>
          )}
          {tab === 'url' && (
            <div>
              <input type="url" value={url}
                     onChange={(e) => { setUrl(e.target.value); setUrlError(false); }}
                     onKeyDown={(e) => { if (e.key === 'Enter') handleUrl(); }}
                     placeholder="https://example.com/image.jpg"
                     style={{ width:'100%', padding:'10px 12px', border:'1px solid #ddd',
                              borderRadius:6, fontSize:13, fontFamily:'inherit', outline:'none',
                              marginBottom:12, boxSizing:'border-box' }} />
              {url && (
                <div style={{ marginBottom:12, padding:10, background:'#fafafa', borderRadius:6,
                              textAlign:'center', minHeight:120, display:'flex',
                              alignItems:'center', justifyContent:'center' }}>
                  {!urlError ? (
                    <img src={url} onError={() => setUrlError(true)} onLoad={() => setUrlError(false)}
                         alt="" style={{ maxWidth:'100%', maxHeight:200, objectFit:'contain' }} />
                  ) : (
                    <div style={{ fontSize:12, color:'#c44' }}>이미지를 불러올 수 없습니다</div>
                  )}
                </div>
              )}
              <button onClick={handleUrl} disabled={!url.trim() || urlError}
                style={{ width:'100%', padding:'10px 16px',
                         background: (!url.trim() || urlError) ? '#ccc' : accent,
                         color:'#fff', border:'none', borderRadius:6,
                         fontSize:13, fontWeight:700,
                         cursor: (!url.trim() || urlError) ? 'not-allowed' : 'pointer',
                         fontFamily:'inherit' }}>이미지 삽입</button>
            </div>
          )}
          {tab === 'recent' && (
            <div>
              {(!recentImages || recentImages.length === 0) ? (
                <div style={{ textAlign:'center', padding:'60px 20px', color:'#888', fontSize:13 }}>
                  <div style={{ fontSize:36, marginBottom:10, opacity:0.3 }}>🖼</div>
                  최근 사용한 이미지가 없습니다
                </div>
              ) : (
                <div style={{ display:'grid', gridTemplateColumns:'repeat(3, 1fr)', gap:8 }}>
                  {recentImages.map((src, i) => (
                    <div key={i} onClick={() => onApply(src)}
                      style={{ aspectRatio:'1', borderRadius:6, overflow:'hidden',
                               cursor:'pointer', border:'2px solid transparent',
                               transition:'border-color 0.15s', background:'#fafafa' }}
                      onMouseEnter={(e) => e.currentTarget.style.borderColor = accent}
                      onMouseLeave={(e) => e.currentTarget.style.borderColor = 'transparent'}>
                      <img src={src} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ImageCropModal({ src, accent, onCancel, onApply }) {
  const imgRef = useRef(null);
  const containerRef = useRef(null);
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 });
  const [crop, setCrop] = useState(null);
  const [drag, setDrag] = useState(null);

  const onImgLoad = () => {
    const img = imgRef.current; if (!img) return;
    const w = img.clientWidth, h = img.clientHeight;
    setImgSize({ w, h });
    setCrop({ x: w * 0.1, y: h * 0.1, w: w * 0.8, h: h * 0.8 });
  };

  const ptFromEvent = (e) => {
    const rect = imgRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onMouseDown = (mode) => (e) => {
    e.preventDefault(); e.stopPropagation();
    const p = ptFromEvent(e);
    setDrag({ mode, startX: p.x, startY: p.y, startCrop: { ...crop } });
  };

  useEffect(() => {
    if (!drag) return;
    const onMove = (e) => {
      const p = ptFromEvent(e);
      const dx = p.x - drag.startX;
      const dy = p.y - drag.startY;
      const sc = drag.startCrop;
      let nc = { ...sc };
      const minSize = 20;
      if (drag.mode === 'move') {
        nc.x = Math.max(0, Math.min(imgSize.w - sc.w, sc.x + dx));
        nc.y = Math.max(0, Math.min(imgSize.h - sc.h, sc.y + dy));
      } else {
        const m = drag.mode;
        if (m.includes('l')) { const nx = Math.max(0, Math.min(sc.x + sc.w - minSize, sc.x + dx)); nc.w = sc.w + (sc.x - nx); nc.x = nx; }
        if (m.includes('r')) { nc.w = Math.max(minSize, Math.min(imgSize.w - sc.x, sc.w + dx)); }
        if (m.includes('t')) { const ny = Math.max(0, Math.min(sc.y + sc.h - minSize, sc.y + dy)); nc.h = sc.h + (sc.y - ny); nc.y = ny; }
        if (m.includes('b')) { nc.h = Math.max(minSize, Math.min(imgSize.h - sc.y, sc.h + dy)); }
      }
      setCrop(nc);
    };
    const onUp = () => setDrag(null);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }, [drag, imgSize]);

  const apply = () => {
    if (!crop || !imgRef.current) return;
    const img = imgRef.current;
    const sx = (crop.x / imgSize.w) * img.naturalWidth;
    const sy = (crop.y / imgSize.h) * img.naturalHeight;
    const sw = (crop.w / imgSize.w) * img.naturalWidth;
    const sh = (crop.h / imgSize.h) * img.naturalHeight;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(sw); canvas.height = Math.round(sh);
    const ctx = canvas.getContext('2d');
    const tmp = new Image();
    tmp.onload = () => {
      ctx.drawImage(tmp, sx, sy, sw, sh, 0, 0, sw, sh);
      onApply(canvas.toDataURL('image/png'));
    };
    tmp.src = src;
  };

  return (
    <div onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
         style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', backdropFilter:'blur(6px)',
                  display:'flex', alignItems:'center', justifyContent:'center', zIndex:200, padding:'24px' }}>
      <div style={{ background:'#fff', borderRadius:12, padding:'18px 18px 14px',
                    maxWidth:'92vw', maxHeight:'92vh', display:'flex', flexDirection:'column',
                    gap:14, boxShadow:'0 24px 64px rgba(0,0,0,0.4)', fontFamily:'Pretendard,sans-serif' }}>
        <div style={{ display:'flex', alignItems:'baseline', justifyContent:'space-between' }}>
          <div style={{ fontSize:14, fontWeight:700, color:'#1A1A2E' }}>사진 자르기</div>
          <div style={{ fontSize:11, color:'#888' }}>모서리·엣지를 드래그해 영역을 조절하고, 안쪽을 드래그해 이동하세요</div>
        </div>
        <div ref={containerRef}
             style={{ position:'relative', display:'inline-block', maxWidth:'100%', maxHeight:'70vh',
                      overflow:'hidden', background:'#222', borderRadius:6, alignSelf:'center' }}>
          <img ref={imgRef} src={src} onLoad={onImgLoad} draggable={false}
               style={{ display:'block', maxWidth:'80vw', maxHeight:'70vh', userSelect:'none', pointerEvents:'none' }} />
          {crop && imgSize.w > 0 && (
            <>
              <div style={{ position:'absolute', left:0, top:0, right:0, height:crop.y, background:'rgba(0,0,0,0.55)', pointerEvents:'none' }}></div>
              <div style={{ position:'absolute', left:0, top:crop.y + crop.h, right:0, bottom:0, background:'rgba(0,0,0,0.55)', pointerEvents:'none' }}></div>
              <div style={{ position:'absolute', left:0, top:crop.y, width:crop.x, height:crop.h, background:'rgba(0,0,0,0.55)', pointerEvents:'none' }}></div>
              <div style={{ position:'absolute', left:crop.x + crop.w, top:crop.y, right:0, height:crop.h, background:'rgba(0,0,0,0.55)', pointerEvents:'none' }}></div>
              <div onMouseDown={onMouseDown('move')}
                   style={{ position:'absolute', left:crop.x, top:crop.y, width:crop.w, height:crop.h,
                            border:`2px solid ${accent}`, boxShadow:`0 0 0 1px rgba(255,255,255,0.6) inset`, cursor:'move' }}>
                <div onMouseDown={onMouseDown('t')} style={{ position:'absolute', left:0, right:0, top:-4, height:8, cursor:'ns-resize' }}></div>
                <div onMouseDown={onMouseDown('b')} style={{ position:'absolute', left:0, right:0, bottom:-4, height:8, cursor:'ns-resize' }}></div>
                <div onMouseDown={onMouseDown('l')} style={{ position:'absolute', top:0, bottom:0, left:-4, width:8, cursor:'ew-resize' }}></div>
                <div onMouseDown={onMouseDown('r')} style={{ position:'absolute', top:0, bottom:0, right:-4, width:8, cursor:'ew-resize' }}></div>
                {[
                  ['tl','nwse-resize',{top:-6, left:-6}],
                  ['tr','nesw-resize',{top:-6, right:-6}],
                  ['bl','nesw-resize',{bottom:-6, left:-6}],
                  ['br','nwse-resize',{bottom:-6, right:-6}],
                ].map(([m, cur, pos]) => (
                  <div key={m} onMouseDown={onMouseDown(m)}
                       style={{ position:'absolute', width:12, height:12, background:'#fff',
                                border:`2px solid ${accent}`, borderRadius:2, cursor:cur, ...pos }}></div>
                ))}
              </div>
            </>
          )}
        </div>
        <div style={{ display:'flex', justifyContent:'flex-end', gap:8 }}>
          <button onClick={onCancel}
            style={{ padding:'8px 16px', background:'transparent', border:'1px solid rgba(0,0,0,0.15)',
                     color:'#1A1A2E', borderRadius:6, fontSize:12, fontWeight:600,
                     cursor:'pointer', fontFamily:'inherit' }}>취소</button>
          <button onClick={apply}
            style={{ padding:'8px 18px', background: accent, color:'#fff', border:'none',
                     borderRadius:6, fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>적용</button>
        </div>
      </div>
    </div>
  );
}

function ImageLightbox({ src, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
         style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.88)',
                  display:'flex', alignItems:'center', justifyContent:'center',
                  zIndex:250, animation:'fadeIn 0.2s ease', cursor:'zoom-out' }}>
      <button onClick={onClose}
        style={{ position:'absolute', top:20, right:20, width:40, height:40, border:'none',
                 background:'rgba(255,255,255,0.15)', color:'#fff', borderRadius:'50%',
                 cursor:'pointer', fontSize:18, display:'flex', alignItems:'center',
                 justifyContent:'center', fontFamily:'inherit' }}>×</button>
      <img src={src} alt=""
           style={{ maxWidth:'92vw', maxHeight:'92vh', objectFit:'contain',
                    boxShadow:'0 20px 80px rgba(0,0,0,0.6)', cursor:'default' }}
           onClick={(e) => e.stopPropagation()} />
    </div>
  );
}

// Anchored toolbar over a selected image. The aspect-ratio buttons and
// crop/replace/caption/download/delete actions all live here.
function FloatingImageToolbar({ anchorRef, accent, onCrop, onReplace, onCaption, onDownload, onDelete, currentAspect, onSetAspect }) {
  const [pos, setPos] = useState(null);
  useEffect(() => {
    const update = () => {
      if (!anchorRef.current) return;
      const rect = anchorRef.current.getBoundingClientRect();
      setPos({ top: rect.top - 44, left: rect.left + rect.width / 2 });
    };
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    let ro = null;
    if (anchorRef.current && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(update);
      ro.observe(anchorRef.current);
    }
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
      if (ro) ro.disconnect();
    };
  }, [anchorRef]);

  if (!pos) return null;

  const btn = (label, title, handler, danger) => (
    <button onClick={(e) => { e.stopPropagation(); handler && handler(); }}
            onMouseDown={(e) => e.stopPropagation()} title={title}
      style={{ width:32, height:32, border:'none', background:'transparent', cursor:'pointer',
               borderRadius:6, fontSize:13, color: danger ? '#c44' : '#1A1A2E',
               display:'flex', alignItems:'center', justifyContent:'center',
               fontFamily:'inherit', transition:'background 0.12s' }}
      onMouseEnter={(e) => e.currentTarget.style.background = danger ? '#fee' : `${accent}14`}
      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}>{label}</button>
  );

  return (
    <div onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}
      style={{ position:'fixed', top: pos.top, left: pos.left, transform:'translateX(-50%)',
               background:'#fff', borderRadius:8, padding:4,
               boxShadow:'0 4px 16px rgba(0,0,0,0.18)',
               display:'flex', alignItems:'center', gap:2, zIndex:150,
               fontFamily:'Pretendard,sans-serif' }}>
      {btn('✂', '자르기', onCrop)}
      {btn('↻', '교체', onReplace)}
      {btn('T', '캡션', onCaption)}
      {btn('⤓', '다운로드', onDownload)}
      {onSetAspect && (
        <>
          <div style={{ width:1, height:18, background:'#eee', margin:'0 2px' }}></div>
          {[
            { val: undefined, label: '자유' },
            { val: '1 / 1',   label: '1:1' },
            { val: '16 / 9',  label: '16:9' },
            { val: '4 / 3',   label: '4:3' },
          ].map(opt => {
            const active = (currentAspect || undefined) === opt.val;
            return (
              <button key={opt.label}
                onClick={(e) => { e.stopPropagation(); onSetAspect(opt.val); }}
                onMouseDown={(e) => e.stopPropagation()}
                title={`비율 ${opt.label}`}
                style={{ height:24, padding:'0 8px', border:'none',
                         background: active ? accent : 'transparent',
                         color: active ? '#fff' : '#1A1A2E', borderRadius:4,
                         fontSize:11, fontWeight:600, cursor:'pointer',
                         fontFamily:'inherit', transition:'background 0.12s' }}
                onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = `${accent}14`; }}
                onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = 'transparent'; }}>{opt.label}</button>
            );
          })}
        </>
      )}
      <div style={{ width:1, height:18, background:'#eee', margin:'0 2px' }}></div>
      {btn('🗑', '삭제', onDelete, true)}
    </div>
  );
}
