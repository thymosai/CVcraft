/* eslint-disable */
// ─────────────────────────────────────────────────────────
//  EditorPage — sidebar (design / contact / SEO tabs) + live
//  preview chrome that renders the chosen template.
// ─────────────────────────────────────────────────────────

function EditorPage({ template }) {
  const [tab, setTab] = useState('design');
  const [accentColor, setAccentColor] = useState(template.accent);
  const [previewMenuOpen, setPreviewMenuOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const previewMenuRef = useRef(null);

  useEffect(() => {
    if (!previewMenuOpen) return;
    const onDoc = (e) => {
      if (previewMenuRef.current && !previewMenuRef.current.contains(e.target)) setPreviewMenuOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [previewMenuOpen]);

  const [data, setData] = useState({ ...DEFAULT_EDITOR_DATA });
  const setField = (k, v) => setData(d => ({ ...d, [k]: v }));
  const modTemplate = { ...template, accent: accentColor };
  const COLORS = ['#E05C38','#A78BFA','#2563EB','#06B6D4','#059669','#F59E0B','#EC4899','#111110'];

  const openInNewTab = () => {
    setPreviewMenuOpen(false);
    try {
      const payload = encodeURIComponent(JSON.stringify({ data, accentColor, templateId: template.id }));
      const url = `${location.pathname}?preview=1#data=${payload}`;
      window.open(url, '_blank', 'noopener');
    } catch (err) {
      console.warn('Could not open preview', err);
    }
  };

  return (
    <div className="editor-page screen">
      <div className="editor-topbar">
        <div className="editor-topbar-left">
          <div className="editor-logo">CV<span>craft</span></div>
          <div className="editor-divider"></div>
          <div className="editor-site-name">minjun.cvcraft.io</div>
        </div>
        <div className="editor-topbar-right">
          <div ref={previewMenuRef} style={{ position:'relative' }}>
            <button onClick={()=>setPreviewMenuOpen(o=>!o)}
              style={{ background:'rgba(255,255,255,0.08)', border:'1px solid rgba(255,255,255,0.12)',
                       color:'rgba(255,255,255,0.7)', padding:'7px 12px 7px 14px', borderRadius:99,
                       cursor:'pointer', fontSize:12, fontFamily:'Pretendard,sans-serif', fontWeight:600,
                       whiteSpace:'nowrap', display:'inline-flex', alignItems:'center', gap:6 }}>
              미리보기
              <span style={{ fontSize:9, opacity:0.7,
                             transform: previewMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                             transition:'transform 0.15s' }}>▼</span>
            </button>
            {previewMenuOpen && (
              <div style={{ position:'absolute', top:'calc(100% + 6px)', right:0, minWidth:240,
                            background:'#fff', borderRadius:10,
                            boxShadow:'0 10px 32px rgba(0,0,0,0.18), 0 0 0 1px rgba(0,0,0,0.06)',
                            overflow:'hidden', zIndex:100, fontFamily:'Pretendard,sans-serif' }}>
                <button onClick={()=>{ setFullscreen(f=>!f); setPreviewMenuOpen(false); }}
                  style={{ width:'100%', display:'flex', alignItems:'flex-start', gap:10,
                           padding:'12px 14px', background:'transparent', border:'none',
                           cursor:'pointer', textAlign:'left', fontFamily:'inherit',
                           borderBottom:'1px solid rgba(0,0,0,0.06)' }}
                  onMouseEnter={(e)=>e.currentTarget.style.background='rgba(0,0,0,0.04)'}
                  onMouseLeave={(e)=>e.currentTarget.style.background='transparent'}>
                  <div style={{ fontSize:15, marginTop:1 }}>{fullscreen ? '🗗' : '⛶'}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:13, fontWeight:600, color:'#1A1A2E', marginBottom:2 }}>
                      {fullscreen ? '편집 모드로 돌아가기' : '풀사이즈로 보기'}
                    </div>
                    <div style={{ fontSize:11, color:'#666', lineHeight:1.5 }}>
                      {fullscreen ? '사이드바와 편집 도구를 다시 표시합니다' : '사이드바를 숨기고 미리보기를 화면 가득 채웁니다'}
                    </div>
                  </div>
                </button>
                <button onClick={openInNewTab}
                  style={{ width:'100%', display:'flex', alignItems:'flex-start', gap:10,
                           padding:'12px 14px', background:'transparent', border:'none',
                           cursor:'pointer', textAlign:'left', fontFamily:'inherit' }}
                  onMouseEnter={(e)=>e.currentTarget.style.background='rgba(0,0,0,0.04)'}
                  onMouseLeave={(e)=>e.currentTarget.style.background='transparent'}>
                  <div style={{ fontSize:15, marginTop:1 }}>↗</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:13, fontWeight:600, color:'#1A1A2E', marginBottom:2 }}>새 탭에서 열기</div>
                    <div style={{ fontSize:11, color:'#666', lineHeight:1.5 }}>실제 사이트처럼 새 창에서 미리보기를 봅니다</div>
                  </div>
                </button>
              </div>
            )}
          </div>
          <button className="btn-publish" style={{ fontSize:12, padding:'7px 16px', whiteSpace:'nowrap' }}>개설하기 →</button>
        </div>
      </div>

      <div className="editor-body">
        {!fullscreen && (
        <div className="editor-sidebar">
          <div className="editor-sidebar-tabs">
            {[['design','디자인'], ['contact','연락처'], ['seo','SEO']].map(([k,l])=>(
              <div key={k} className={`editor-tab ${tab===k?'active':''}`} onClick={()=>setTab(k)}>{l}</div>
            ))}
          </div>
          <div className="editor-sidebar-content">

            {tab === 'design' && (
              <>
                <div style={{ background:'var(--accent-light)', border:'1px solid rgba(224,92,56,0.2)',
                              borderRadius:'var(--radius-sm)', padding:'12px 14px', marginBottom:20 }}>
                  <div style={{ fontSize:12, fontWeight:700, color:'var(--accent)', marginBottom:4 }}>✏️ 인라인 편집 활성화됨</div>
                  <div style={{ fontSize:12, color:'var(--muted)', lineHeight:1.65 }}>
                    오른쪽 미리보기에서 텍스트를 직접 클릭해 수정하세요. 프로젝트 카드를 클릭하면
                    Google Docs급 편집기가 열립니다 — 슬래시 메뉴(/), 인라인 서식, Ctrl+Z 모두 지원.
                  </div>
                </div>
                <div className="editor-section">
                  <div className="editor-section-title">테마 컬러</div>
                  <div className="color-swatches">
                    {COLORS.map(c=>(
                      <div key={c} className={`color-swatch ${accentColor===c?'active':''}`}
                           style={{ background:c }} onClick={()=>setAccentColor(c)} title={c} />
                    ))}
                  </div>
                </div>
                <div className="editor-section">
                  <div className="editor-section-title">템플릿 스타일</div>
                  <div className="editor-field">
                    <select style={{ width:'100%', padding:'9px 12px', border:'1.5px solid var(--border)',
                                     borderRadius:'var(--radius-sm)', fontFamily:'Pretendard,sans-serif',
                                     fontSize:13, background:'var(--bg)', color:'var(--text)', outline:'none' }}>
                      <option>Minimal Pro</option>
                      <option>Dark Studio</option>
                      <option>Editorial</option>
                    </select>
                  </div>
                </div>
                <div className="editor-section">
                  <div className="editor-section-title">서체</div>
                  <div className="editor-field">
                    <select style={{ width:'100%', padding:'9px 12px', border:'1.5px solid var(--border)',
                                     borderRadius:'var(--radius-sm)', fontFamily:'Pretendard,sans-serif',
                                     fontSize:13, background:'var(--bg)', color:'var(--text)', outline:'none' }}>
                      <option>Pretendard (기본)</option>
                      <option>Noto Sans KR</option>
                      <option>IBM Plex Sans KR</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            {tab === 'contact' && (
              <>
                <div className="editor-section">
                  <div className="editor-section-title">소셜 / 연락처 링크</div>
                  <div style={{ fontSize:11, color:'var(--muted)', marginBottom:14, lineHeight:1.5 }}>
                    추가한 링크는 사이트 Contact 섹션에 아이콘으로 표시됩니다. 아이콘 클릭 시 해당 URL로 이동합니다.
                  </div>
                  {(data.socials || []).map((s, i) => {
                    const TYPE_OPTS = [
                      ['email','✉ 이메일'],['github','⌥ GitHub'],['linkedin','in LinkedIn'],
                      ['youtube','▶ YouTube'],['twitter','✕ Twitter / X'],['instagram','◉ Instagram'],
                      ['website','◈ 개인 웹사이트'],['scholar','GS Google Scholar']
                    ];
                    const updSocial = (k, v) => {
                      const next = [...(data.socials||[])];
                      next[i] = { ...next[i], [k]: v };
                      setField('socials', next);
                    };
                    return (
                      <div key={i} style={{ background:'var(--bg)', border:'1px solid var(--border)',
                                            borderRadius:'var(--radius-sm)', padding:10, marginBottom:8, position:'relative' }}>
                        <div style={{ display:'flex', gap:6, marginBottom:6 }}>
                          <select value={s.type} onChange={e=>updSocial('type', e.target.value)}
                            style={{ flex:1, padding:'6px 8px', border:'1px solid var(--border)',
                                     borderRadius:6, fontFamily:'Pretendard,sans-serif', fontSize:12,
                                     background:'#fff', outline:'none' }}>
                            {TYPE_OPTS.map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                          </select>
                          <button onClick={()=>setField('socials', data.socials.filter((_,idx)=>idx!==i))}
                            style={{ width:28, height:28, border:'1px solid var(--border)',
                                     borderRadius:6, background:'#fff', cursor:'pointer',
                                     color:'#999', fontSize:14 }}>×</button>
                        </div>
                        <input value={s.value || ''} onChange={e=>updSocial('value', e.target.value)}
                          placeholder={s.type==='email'?'name@domain.com':'https://...'}
                          style={{ width:'100%', padding:'7px 10px', border:'1px solid var(--border)',
                                   borderRadius:6, fontFamily:'Pretendard,sans-serif', fontSize:12,
                                   background:'#fff', outline:'none' }} />
                      </div>
                    );
                  })}
                  <button onClick={()=>setField('socials', [...(data.socials||[]), { type:'website', value:'' }])}
                    style={{ width:'100%', padding:'9px', background:'transparent',
                             border:'1.5px dashed var(--border)', borderRadius:'var(--radius-sm)',
                             fontSize:12, fontWeight:600, cursor:'pointer', color:'var(--muted)',
                             fontFamily:'Pretendard,sans-serif', marginTop:4 }}>+ 링크 추가</button>
                </div>
              </>
            )}

            {tab === 'seo' && (
              <>
                <div className="editor-section">
                  <div className="editor-section-title">검색 최적화</div>
                  <div style={{ background:'var(--accent-light)', border:'1px solid rgba(224,92,56,0.2)',
                                borderRadius:'var(--radius-sm)', padding:'12px 14px', marginBottom:16 }}>
                    <div style={{ fontSize:12, fontWeight:600, color:'var(--accent)', marginBottom:4 }}>✦ AI 자동 최적화 완료</div>
                    <div style={{ fontSize:12, color:'var(--muted)', lineHeight:1.6 }}>SEO 제목과 설명이 이력서를 기반으로 자동 생성되었습니다.</div>
                  </div>
                  <div className="editor-field">
                    <label>페이지 제목</label>
                    <input defaultValue={`${data.name} | ${data.role} 포트폴리오`} />
                  </div>
                  <div className="editor-field">
                    <label>메타 설명</label>
                    <textarea rows={3} defaultValue={`5년차 ${data.role} ${data.name}의 포트폴리오. React, TypeScript 전문.`} />
                  </div>
                  <div className="editor-field">
                    <label>OG 이미지 URL</label>
                    <input placeholder="https://..." />
                  </div>
                </div>
              </>
            )}

          </div>
        </div>
        )}

        <div className="editor-preview">
          <div className="editor-preview-inner" style={fullscreen ? { maxWidth: 1600 } : undefined}>
            <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:16 }}>
              <div style={{ flex:1, height:1, background:'rgba(0,0,0,0.1)' }}></div>
              <span style={{ fontSize:12, color:'rgba(0,0,0,0.4)', fontWeight:600 }}>
                ✏️ 텍스트를 클릭하여 직접 수정 · 프로젝트 카드를 클릭하면 상세 편집기가 열립니다
              </span>
              <div style={{ flex:1, height:1, background:'rgba(0,0,0,0.1)' }}></div>
            </div>
            <div className="preview-chrome">
              <div className="preview-chrome-bar">
                <div className="preview-chrome-dot" style={{ background:'#FF5F57' }}></div>
                <div className="preview-chrome-dot" style={{ background:'#FFBD2E' }}></div>
                <div className="preview-chrome-dot" style={{ background:'#28CA41' }}></div>
                <div className="preview-chrome-url">minjun.cvcraft.io</div>
              </div>
              <SitePreview data={data} template={modTemplate} editable onUpdate={setField} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
