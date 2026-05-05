/* eslint-disable */
// ─────────────────────────────────────────────────────────
//  Top-level router. Also handles ?preview=1 — a standalone
//  read-only render of the user's site (useful for the
//  "새 탭에서 열기" button in the editor).
// ─────────────────────────────────────────────────────────

function PreviewMode({ payload }) {
  const data = payload && payload.data ? payload.data : DEFAULT_EDITOR_DATA;
  const accent = (payload && payload.accentColor) || (TEMPLATES[0] && TEMPLATES[0].accent);
  const template = TEMPLATES.find(t => t.id === (payload && payload.templateId)) || TEMPLATES[0];
  return (
    <div style={{ minHeight:'100vh', background:'#F7F6F3' }}>
      <SitePreview data={data} template={{ ...template, accent }} editable={false} />
    </div>
  );
}

function App() {
  // Preview-tab branch
  const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
  if (params && params.get('preview') === '1') {
    let payload = null;
    try {
      const m = (location.hash || '').match(/data=([^&]+)/);
      if (m) payload = JSON.parse(decodeURIComponent(m[1]));
    } catch (e) {}
    return <PreviewMode payload={payload} />;
  }

  const [screen, setScreen] = useState('landing');
  const [selectedTemplate, setSelectedTemplate] = useState(TEMPLATES[0]);
  const [key, setKey] = useState(0);
  const go = (s) => { setKey(k => k + 1); setScreen(s); };

  return (
    <div style={{ height:'100%' }} key={key}>
      {screen === 'landing'   && <LandingPage  onStart={()=>go('templates')} />}
      {screen === 'templates' && <TemplatePage onBack={()=>go('landing')} onSelect={t=>{ setSelectedTemplate(t); go('upload'); }} />}
      {screen === 'upload'    && <UploadPage   template={selectedTemplate} onBack={()=>go('templates')} onContinue={()=>go('analysis')} />}
      {screen === 'analysis'  && <AnalysisPage onDone={()=>go('editor')} />}
      {screen === 'editor'    && <EditorPage   template={selectedTemplate} />}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
