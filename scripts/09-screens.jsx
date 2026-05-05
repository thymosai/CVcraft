/* eslint-disable */
// ─────────────────────────────────────────────────────────
//  Screens that come before the editor:
//    LandingPage → TemplatePage → UploadPage → AnalysisPage
//  Plus the TemplateModal (per-card preview).
// ─────────────────────────────────────────────────────────

function LandingPage({ onStart }) {
  return (
    <div className="screen">
      <nav>
        <div className="nav-logo">CV<span>craft</span></div>
        <div className="nav-links">
          <button className="btn-ghost">기능</button>
          <button className="btn-ghost">요금제</button>
          <button className="btn-ghost">사례</button>
          <button className="btn-primary" style={{ padding:'9px 20px', fontSize:'13px' }} onClick={onStart}>시작하기 →</button>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-bg"></div>
        <div className="hero-badge">✦ AI 기반 포트폴리오 생성</div>
        <h1 className="hero-title">
          이력서 하나로<br/>
          <em>나만의 웹사이트</em>를<br/>
          5분 만에
        </h1>
        <p className="hero-sub">CV를 업로드하면 AI가 자동으로 분석해 세련된 포트폴리오 웹사이트를 생성합니다. 코딩 지식 불필요.</p>
        <div className="hero-cta">
          <button className="btn-primary" style={{ fontSize:'16px', padding:'16px 36px' }} onClick={onStart}>
            무료로 시작하기 →
          </button>
          <button className="btn-secondary">데모 보기</button>
        </div>
        <div className="hero-demo">
          <div className="demo-chrome">
            <div className="demo-dot" style={{ background:'#FF5F57' }}></div>
            <div className="demo-dot" style={{ background:'#FFBD2E' }}></div>
            <div className="demo-dot" style={{ background:'#28CA41' }}></div>
            <div style={{ flex:1, textAlign:'center', fontSize:13, color:'rgba(255,255,255,0.35)' }}>yourname.cvcraft.io</div>
          </div>
          <div className="demo-inner">
            <div style={{ textAlign:'center', color:'rgba(255,255,255,0.25)', fontSize:15 }}>
              <div style={{ fontSize:48, marginBottom:16, opacity:0.4 }}>◈</div>
              포트폴리오 웹사이트 미리보기
            </div>
          </div>
        </div>
      </section>

      <section className="features" style={{ paddingTop: 0 }}>
        <div className="section-label">왜 CVcraft인가</div>
        <div className="section-title">코딩 없이, 디자인 없이.<br/>AI가 다 합니다.</div>
        <div className="features-grid">
          {[
            { icon:'🤖', title:'AI 자동 분석', desc:'PDF, DOCX, HWP 형식을 지원하며 AI가 경력, 기술, 프로젝트를 자동으로 추출합니다.' },
            { icon:'🎨', title:'12가지 전문 템플릿', desc:'개발자, 디자이너, 마케터 등 직군별 최적화된 템플릿을 제공합니다.' },
            { icon:'⚡', title:'5분 만에 완성', desc:'업로드부터 웹사이트 개설까지 평균 5분. 지금 당장 링크를 공유하세요.' },
            { icon:'✏️', title:'쉬운 편집', desc:'생성 후에도 텍스트, 색상, 레이아웃을 클릭 한 번으로 수정할 수 있습니다.' },
            { icon:'🌐', title:'나만의 도메인', desc:'yourname.cvcraft.io 무료 제공, 커스텀 도메인 연결도 지원합니다.' },
            { icon:'📊', title:'방문자 분석', desc:'누가 내 포트폴리오를 봤는지, 어떤 섹션을 오래 봤는지 확인하세요.' },
          ].map((f,i)=>(
            <div key={i} className="feature-card">
              <div className="feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="how">
        <div className="how-inner">
          <div className="section-label">사용 방법</div>
          <div className="section-title" style={{ marginBottom:48 }}>4단계로 끝납니다</div>
          <div className="steps">
            {[
              { n:'01', title:'템플릿 선택', desc:'원하는 스타일의 포트폴리오 템플릿을 고르세요' },
              { n:'02', title:'CV 업로드', desc:'PDF나 Word 형식의 이력서를 첨부하세요' },
              { n:'03', title:'AI 분석', desc:'AI가 자동으로 내용을 추출하고 구성합니다' },
              { n:'04', title:'공유', desc:'완성된 링크를 채용 담당자에게 바로 전달하세요' },
            ].map((s,i)=>(
              <div key={i} className="step">
                <div className="step-num">{s.n}</div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
                {i < 3 && <div className="step-line"></div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="cta-box">
          <h2>지금 바로 나만의<br/>포트폴리오를 만드세요</h2>
          <p>이미 2,400명 이상의 개발자, 디자이너, 기획자들이 CVcraft로 취업에 성공했습니다.</p>
          <button className="btn-primary" style={{ fontSize:'16px', padding:'16px 36px' }} onClick={onStart}>
            무료로 시작하기 →
          </button>
        </div>
      </section>

      <footer>
        <div className="nav-logo">CV<span>craft</span></div>
        <p>© 2026 CVcraft. All rights reserved.</p>
      </footer>
    </div>
  );
}

function TemplateModal({ template, onClose, onSelect }) {
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);
  return (
    <div className="modal-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-topbar">
          <div className="modal-topbar-left">
            <div className="modal-dots">
              <div className="modal-dot" style={{ background:'#FF5F57' }}></div>
              <div className="modal-dot" style={{ background:'#FFBD2E' }}></div>
              <div className="modal-dot" style={{ background:'#28CA41' }}></div>
            </div>
            <div className="modal-url">yourname.cvcraft.io</div>
          </div>
          <div className="modal-actions">
            <button onClick={onClose} style={{ background:'rgba(255,255,255,0.08)', border:'none',
                color:'rgba(255,255,255,0.6)', width:28, height:28, borderRadius:'50%',
                cursor:'pointer', fontSize:16, display:'flex', alignItems:'center', justifyContent:'center' }}>✕</button>
          </div>
        </div>
        <div className="modal-preview" style={{ height: 480 }}>
          <SitePreview data={{}} template={template} />
        </div>
        <div className="modal-footer">
          <div>
            <div className="modal-template-name"><strong style={{ color:'rgba(255,255,255,0.9)' }}>{template.name}</strong></div>
            <div style={{ fontSize:12, color:'rgba(255,255,255,0.35)', marginTop:2 }}>{template.desc}</div>
          </div>
          <div style={{ display:'flex', gap:10 }}>
            <button onClick={onClose} style={{ background:'rgba(255,255,255,0.08)', border:'1px solid rgba(255,255,255,0.12)', color:'rgba(255,255,255,0.7)', padding:'9px 20px', borderRadius:99, cursor:'pointer', fontSize:13, fontFamily:'Pretendard,sans-serif', fontWeight:600 }}>닫기</button>
            <button onClick={onSelect} style={{ background: template.accent, border:'none', color:'#fff', padding:'9px 20px', borderRadius:99, cursor:'pointer', fontSize:13, fontFamily:'Pretendard,sans-serif', fontWeight:700 }}>이 템플릿으로 시작하기 →</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function TemplatePage({ onBack, onSelect }) {
  const [preview, setPreview] = useState(null);
  const [filter, setFilter] = useState('전체');
  const filters = ['전체', '미니멀', '다크', '창의적', '전문적'];
  return (
    <div className="screen">
      <nav>
        <div className="nav-logo">CV<span>craft</span></div>
        <div className="nav-links">
          <button className="btn-ghost" onClick={onBack}>← 홈으로</button>
        </div>
      </nav>
      <div className="template-page">
        <div className="template-header">
          <h1>템플릿을 선택하세요</h1>
          <p>마음에 드는 템플릿을 클릭하면 미리보기를 확인할 수 있습니다</p>
        </div>
        <div className="template-filters">
          {filters.map(f=>(
            <button key={f} className={`filter-btn ${filter===f?'active':''}`} onClick={()=>setFilter(f)}>{f}</button>
          ))}
        </div>
        <div className="template-grid">
          {TEMPLATES.map(t=>(
            <div key={t.id} className="template-card" onClick={()=>setPreview(t)}>
              <div className="template-thumb">
                <TemplateThumbnail t={t} />
                <div className="template-overlay">
                  <div style={{ color:'#fff', fontSize:14, fontWeight:600,
                                background:'rgba(255,255,255,0.15)', padding:'8px 20px',
                                borderRadius:99, backdropFilter:'blur(4px)' }}>미리보기</div>
                </div>
              </div>
              <div className="template-card-info">
                <h3>{t.name}</h3>
                <p>{t.desc}</p>
                <span className="tag" style={{ background:t.tagBg, color:t.tagColor }}>{t.tag}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      {preview && (
        <TemplateModal template={preview}
          onClose={()=>setPreview(null)}
          onSelect={()=>{ onSelect(preview); setPreview(null); }} />
      )}
    </div>
  );
}

function UploadPage({ template, onBack, onContinue }) {
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const handleFile = (f) => {
    if (f) setFile({ name: f.name, size: (f.size / 1024).toFixed(0) + ' KB' });
  };
  return (
    <div className="screen upload-page">
      <nav>
        <div className="nav-logo">CV<span>craft</span></div>
        <div className="nav-links">
          <button className="btn-ghost" onClick={onBack}>← 템플릿 선택</button>
        </div>
      </nav>
      <div className="upload-card">
        <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:6 }}>
          <div style={{ width:10, height:10, borderRadius:'50%', background:'#E4E3DF' }}></div>
          <div style={{ width:10, height:10, borderRadius:'50%', background: template.accent }}></div>
          <div style={{ width:10, height:10, borderRadius:'50%', background:'#E4E3DF' }}></div>
          <span style={{ fontSize:12, color:'var(--muted)', marginLeft:4 }}>2 / 3 단계</span>
        </div>
        <h1 style={{ marginTop:20 }}>이력서를 첨부해 주세요</h1>
        <p style={{ marginTop:6 }}>AI가 이력서를 읽고 포트폴리오를 자동으로 구성합니다</p>

        <div style={{ marginTop:28 }}>
          <div className="selected-template">
            <div className="selected-template-dot" style={{ background: template.bg.startsWith('linear') ? template.accent : template.bg, border: '1px solid rgba(0,0,0,0.08)' }}></div>
            <div>
              <p>선택된 템플릿</p>
              <strong>{template.name}</strong>
            </div>
          </div>
        </div>

        <div className={`upload-zone ${dragging ? 'dragging' : ''}`}
          onDragOver={e=>{e.preventDefault();setDragging(true);}}
          onDragLeave={()=>setDragging(false)}
          onDrop={e=>{e.preventDefault();setDragging(false);handleFile(e.dataTransfer.files[0]);}}>
          <input type="file" accept=".pdf,.doc,.docx,.hwp" onChange={e=>handleFile(e.target.files[0])} />
          <div className="upload-icon">📄</div>
          <h3>파일을 여기에 드래그하거나<br/>클릭하여 업로드</h3>
          <p>또는 클릭하여 파일 선택</p>
          <div className="upload-types">
            {['PDF', 'DOCX', 'HWP', 'TXT'].map(t=><span key={t} className="upload-type-badge">{t}</span>)}
          </div>
        </div>

        {file && (
          <div className="uploaded-file fade-in">
            <div className="file-icon">📎</div>
            <div className="file-info">
              <div className="file-name">{file.name}</div>
              <div className="file-size">{file.size}</div>
            </div>
            <div style={{ color:'#28CA41', fontSize:20 }}>✓</div>
          </div>
        )}

        {!file && (
          <div style={{ marginTop:16, display:'flex', alignItems:'center', gap:8 }}>
            <div style={{ flex:1, height:1, background:'var(--border)' }}></div>
            <span style={{ fontSize:12, color:'var(--muted)' }}>또는</span>
            <div style={{ flex:1, height:1, background:'var(--border)' }}></div>
          </div>
        )}
        {!file && (
          <button style={{ width:'100%', marginTop:12, padding:'12px',
                background:'var(--bg)', border:'1.5px solid var(--border)',
                borderRadius:'var(--radius-sm)', fontSize:14, fontWeight:600, cursor:'pointer',
                fontFamily:'Pretendard,sans-serif', color:'var(--text)', transition:'border-color 0.2s' }}
            onMouseEnter={e=>e.currentTarget.style.borderColor='var(--text)'}
            onMouseLeave={e=>e.currentTarget.style.borderColor='var(--border)'}
            onClick={()=>setFile({ name:'sample_resume.pdf', size:'142 KB' })}>
            샘플 이력서로 체험하기
          </button>
        )}

        <div className="upload-footer">
          <button className="btn-ghost" onClick={onBack}>← 이전</button>
          <button className="btn-primary"
            style={{ opacity: file ? 1 : 0.4, pointerEvents: file ? 'auto' : 'none' }}
            onClick={onContinue}>
            AI 분석 시작하기 →
          </button>
        </div>
      </div>
    </div>
  );
}

function AnalysisPage({ onDone }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timers = ANALYSIS_STEPS.map((_, i) =>
      setTimeout(() => setStep(i + 1), (i + 1) * 900));
    const done = setTimeout(onDone, ANALYSIS_STEPS.length * 900 + 600);
    return () => { timers.forEach(clearTimeout); clearTimeout(done); };
  }, []);
  return (
    <div className="analysis-page screen">
      <div className="analysis-inner">
        <div className="analysis-orb">
          <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center',
                        justifyContent:'center', fontSize:36 }}>✦</div>
        </div>
        <h1>AI가 분석 중입니다</h1>
        <p>이력서를 읽고 최적의 포트폴리오를 구성하고 있어요.<br/>잠시만 기다려 주세요.</p>
        <div className="analysis-steps">
          {ANALYSIS_STEPS.map((s, i) => (
            <div key={i} className="analysis-step">
              <div className={`step-indicator ${step > i ? 'done' : step === i ? 'active' : ''}`}>
                {step > i ? '✓' : step === i ? '···' : ''}
              </div>
              <div className={`step-label ${step > i ? 'done' : step === i ? 'active' : ''}`}>{s}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
