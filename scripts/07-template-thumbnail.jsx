/* eslint-disable */
// ─────────────────────────────────────────────────────────
//  TemplateThumbnail — visual preview shown on the template
//  selection grid. Special-cased for the "yslee" academic
//  layout (two-column hero with profile card).
// ─────────────────────────────────────────────────────────

function TemplateThumbnail({ t }) {
  if (t.special === 'yslee') {
    return (
      <div style={{ background:'#F8F5EE', height:'100%', padding:'16px',
                    fontFamily:'Source Sans 3, Pretendard, sans-serif',
                    position:'relative', overflow:'hidden' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:18 }}>
          <div style={{ fontFamily:'Playfair Display, serif', fontSize:11, fontWeight:600, color:'#1F2533' }}>YS Lee</div>
          <div style={{ display:'flex', gap:6 }}>
            {[20,22,24,18].map((w,i)=>
              <div key={i} style={{ width:w, height:4, borderRadius:2, background:'rgba(31,37,51,0.4)' }}></div>)}
          </div>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'1.5fr 1fr', gap:10 }}>
          <div>
            <div style={{ width:90, height:5, background:'#CC5C36', borderRadius:2, marginBottom:8, opacity:0.9 }}></div>
            <div style={{ fontFamily:'Playfair Display, serif', fontSize:18, fontWeight:700,
                          color:'#1F2533', lineHeight:1, marginBottom:8 }}>Yoon-su Lee</div>
            <div style={{ width:'85%', height:3, background:'rgba(31,37,51,0.25)', borderRadius:2, marginBottom:3 }}></div>
            <div style={{ width:'70%', height:3, background:'rgba(31,37,51,0.25)', borderRadius:2, marginBottom:8 }}></div>
            <div style={{ display:'flex', gap:4 }}>
              <div style={{ background:'#1F2533', borderRadius:3, padding:'3px 6px', width:24, height:10 }}></div>
              <div style={{ background:'transparent', border:'1px solid #1F2533', borderRadius:3, padding:'3px 6px', width:30, height:10 }}></div>
              <div style={{ background:'#CC5C36', borderRadius:3, padding:'3px 6px', width:18, height:10 }}></div>
            </div>
          </div>
          <div style={{ background:'#FFFEFB', border:'1px solid rgba(31,37,51,0.12)', borderRadius:6, padding:8,
                        display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
            <div style={{ width:24, height:24, borderRadius:'50%',
                          background:'linear-gradient(135deg, #CC5C36, #8a3f25)',
                          border:'2px solid rgba(204,92,54,0.2)' }}></div>
            <div style={{ width:'70%', height:3, background:'#CC5C36', borderRadius:1 }}></div>
            <div style={{ width:'90%', height:3, background:'rgba(31,37,51,0.5)', borderRadius:1 }}></div>
            <div style={{ width:'70%', height:3, background:'#CC5C36', borderRadius:1, marginTop:2 }}></div>
            <div style={{ width:'85%', height:3, background:'rgba(31,37,51,0.5)', borderRadius:1 }}></div>
          </div>
        </div>
      </div>
    );
  }
  const isDark = (t.bg || '').startsWith('#0') || (t.bg || '').startsWith('linear');
  return (
    <div style={{ background: t.bg, height:'100%', padding:'16px',
                  fontFamily:'Pretendard, sans-serif', position:'relative', overflow:'hidden' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'20px' }}>
        <div style={{ width:60, height:8, borderRadius:4, background: isDark ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)' }}></div>
        <div style={{ display:'flex', gap:8 }}>
          {[1,2,3].map(i=><div key={i} style={{ width:28, height:5, borderRadius:3, background: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.2)' }}></div>)}
        </div>
      </div>
      <div style={{ marginBottom:16 }}>
        <div style={{ width:80, height:6, borderRadius:3, background:t.accent, marginBottom:10, opacity:0.9 }}></div>
        <div style={{ width:'70%', height:10, borderRadius:4, background: isDark ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.75)', marginBottom:6 }}></div>
        <div style={{ width:'55%', height:10, borderRadius:4, background: isDark ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.75)', marginBottom:14 }}></div>
        <div style={{ width:'80%', height:4, borderRadius:2, background: isDark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.18)', marginBottom:4 }}></div>
        <div style={{ width:'65%', height:4, borderRadius:2, background: isDark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.18)', marginBottom:16 }}></div>
        <div style={{ display:'inline-block', background:t.accent, borderRadius:99, padding:'6px 16px' }}>
          <div style={{ width:40, height:5, borderRadius:2, background:'rgba(255,255,255,0.9)' }}></div>
        </div>
      </div>
      <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
        {[40,55,36,48].map((w,i)=>(
          <div key={i} style={{ background: t.accent + '22', border:`1px solid ${t.accent}44`, borderRadius:99, padding:'3px 8px' }}>
            <div style={{ width:w, height:4, borderRadius:2, background:t.accent, opacity:0.8 }}></div>
          </div>
        ))}
      </div>
    </div>
  );
}
