import React, { useState, useEffect, useRef } from 'react';

// ImageInsertDialog — 3-tab modal: upload / URL / recent. Used for the
// project-detail cover image (NOT for the body — BlockNote handles body images).
export function ImageInsertDialog({ accent, recentImages, onCancel, onApply }) {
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

export function ImageLightbox({ src, onClose }) {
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

// Minimal EmojiPicker for the page-icon (used by ProjectDetail header).
const EMOJI_GROUPS = [
  { label: '인기',     items: ['💡','📌','✨','🚀','🔥','⭐','💎','🎯','✅','📝','📊','🏆','🎨','🛠','💼'] },
  { label: '스마일',   items: ['😀','😄','😎','🤔','😊','😅','🥳','😴','🤖','👀','💪','👏','🙌','✌️','🙏'] },
  { label: '오브젝트', items: ['📁','📂','📚','📖','📒','📅','📈','📉','💻','📱','⚙️','🔧','🔬','🧪','🧰'] },
  { label: '동물·자연',items: ['🐱','🐶','🦊','🐻','🦁','🐯','🐼','🦄','🐬','🦋','🌸','🌳','🌊','🌙','☀️'] },
  { label: '음식',     items: ['🍎','🍕','🍔','🍣','🍜','🍩','🍰','🥑','☕','🍵','🍷','🍻','🍦','🍓','🥗'] },
  { label: '활동',     items: ['🎮','🎬','🎤','🎧','🎸','📷','🎲','🏀','⚽','🚴','🏃','🧘','🎓','🎉','🎁'] },
];

export function EmojiPicker({ onPick, onClose }) {
  const [tab, setTab] = useState(0);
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
  return (
    <div ref={ref} className="cv-emoji-picker">
      <div className="cv-emoji-tabs">
        {EMOJI_GROUPS.map((g, i) => (
          <button key={g.label} className={`cv-emoji-tab ${tab === i ? 'active' : ''}`}
            onClick={() => setTab(i)}>{g.label}</button>
        ))}
      </div>
      <div className="cv-emoji-grid">
        {EMOJI_GROUPS[tab].items.map(em => (
          <button key={em} onClick={() => onPick(em)} className="cv-emoji-item">{em}</button>
        ))}
      </div>
    </div>
  );
}
