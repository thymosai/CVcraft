import React, { useState } from 'react';
import { EditableText, hexToHsl } from './primitives.jsx';
import { TEMPLATES } from './config.js';
import { ProjectDetail } from './project-detail.jsx';

// ─────────────────────────────────────────────────────────
//  Site templates rendered inside the editor preview.
//  • YSLeePreview — academic two-column layout. Hosts the
//    project-detail overlay (clicking a project card opens it).
//  • SitePreview — generic fallback used by the modal preview
//    in the template-selection screen.
// ─────────────────────────────────────────────────────────

export function YSLeePreview({ data, editable, onUpdate, accentColor }) {
  const [activeProject, setActiveProject] = useState(null);
  const upd = (k) => (v) => onUpdate && onUpdate(k, v);
  const updExp = (i, k) => (v) => {
    if (!onUpdate) return;
    const exps = [...data.experiences];
    exps[i] = { ...exps[i], [k]: v };
    onUpdate('experiences', exps);
  };
  const E = ({ value, onChange, ...p }) => editable
    ? <EditableText value={value} onChange={onChange} {...p} />
    : <span {...p}>{value}</span>;

  const accent = accentColor || '#CC5C36';
  const { h } = hexToHsl(accent);
  const bg        = `hsl(${h}, 32%, 95%)`;
  const surface   = `hsl(${h}, 35%, 98%)`;
  const fg        = `hsl(${h}, 25%, 16%)`;
  const muted     = `hsl(${h}, 15%, 38%)`;
  const borderCol = `hsl(${h}, 20%, 88%)`;
  const skillBg   = `hsl(${h}, 30%, 90%)`;

  return (
    <div className={`preview-content${editable ? ' edit-mode' : ''}`}
         style={{ background: bg, color: fg,
                  fontFamily:"'Source Sans 3', 'Pretendard', system-ui, sans-serif",
                  position:'relative' }}>
      {editable && <div className="edit-hint">✏️ 클릭하여 직접 수정</div>}

      {/* Nav */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between',
                    padding:'18px 32px', borderBottom:`1px solid ${borderCol}` }}>
        <div style={{ fontFamily:"'Playfair Display', Georgia, serif", fontSize:18,
                      fontWeight:600, letterSpacing:'-0.01em', color: fg }}>
          <E value={data.siteName || 'YS Lee'} onChange={upd('siteName')} />
        </div>
        <div style={{ display:'flex', gap:18, fontSize:13, color: muted, alignItems:'center', flexWrap:'wrap' }}>
          {(() => {
            const navItems = data.navItems || [
              { id:'about', label:'About' },
              { id:'research', label:'Research' },
              { id:'projects', label:'Projects' },
              { id:'activities', label:'Activities' },
              { id:'contact', label:'Contact' },
            ];
            const updNav = (next) => onUpdate('navItems', next);
            return (
              <>
                {navItems.map((item, i) => (
                  <div key={item.id} className="nav-item-wrap" draggable={editable}
                    onDragStart={editable ? (e)=>{ e.dataTransfer.setData('text/plain', String(i)); e.dataTransfer.effectAllowed='move'; e.currentTarget.style.opacity='0.4'; } : undefined}
                    onDragEnd={editable ? (e)=>{ e.currentTarget.style.opacity='1'; } : undefined}
                    onDragOver={editable ? (e)=>{ e.preventDefault(); e.dataTransfer.dropEffect='move'; e.currentTarget.style.background = `${accent}14`; } : undefined}
                    onDragLeave={editable ? (e)=>{ e.currentTarget.style.background='transparent'; } : undefined}
                    onDrop={editable ? (e)=>{
                      e.preventDefault();
                      e.currentTarget.style.background='transparent';
                      const from = parseInt(e.dataTransfer.getData('text/plain'), 10);
                      if (isNaN(from) || from === i) return;
                      const n = [...navItems];
                      const [moved] = n.splice(from, 1);
                      n.splice(i, 0, moved);
                      updNav(n);
                    } : undefined}
                    style={{ position:'relative', display:'inline-flex', alignItems:'center',
                             padding:'2px 4px', borderRadius:4,
                             cursor: editable ? 'grab' : 'default', transition:'background 0.15s' }}>
                    {editable ? (
                      <span style={{ color: muted, cursor:'pointer', userSelect:'none' }}
                        onClick={(e)=>{
                          const root = e.currentTarget.closest('.preview-content');
                          const target = root && root.querySelector(`#${item.id}`);
                          let scroller = root && root.parentElement;
                          while (scroller && scroller !== document.body) {
                            const oy = getComputedStyle(scroller).overflowY;
                            if ((oy === 'auto' || oy === 'scroll') && scroller.scrollHeight > scroller.clientHeight) break;
                            scroller = scroller.parentElement;
                          }
                          if (target && scroller && scroller !== document.body) {
                            const y = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
                            scroller.scrollTo({ top: y - 16, behavior: 'smooth' });
                          } else if (target) {
                            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }
                        }}>{item.label}</span>
                    ) : (
                      <a href={`#${item.id}`} style={{ color: muted, textDecoration:'none', cursor:'pointer' }}>{item.label}</a>
                    )}
                    {editable && (
                      <button onClick={()=>updNav(navItems.filter((_,x)=>x!==i))} title="삭제"
                        style={{ marginLeft:4, width:16, height:16, borderRadius:'50%', border:'none',
                                 background:'transparent', color: muted, cursor:'pointer',
                                 fontSize:14, lineHeight:1, padding:0, opacity:0.5 }}
                        onMouseEnter={e=>{ e.currentTarget.style.opacity=1; e.currentTarget.style.color=accent; }}
                        onMouseLeave={e=>{ e.currentTarget.style.opacity=0.5; e.currentTarget.style.color=muted; }}>×</button>
                    )}
                  </div>
                ))}
                {editable && (() => {
                  const PRESETS = [
                    { id:'about',       label:'About' },
                    { id:'research',    label:'Research' },
                    { id:'projects',    label:'Projects' },
                    { id:'activities',  label:'Activities' },
                    { id:'experience',  label:'Experience' },
                    { id:'education',   label:'Education' },
                    { id:'publications',label:'Publications' },
                    { id:'awards',      label:'Awards' },
                    { id:'skills',      label:'Skills' },
                    { id:'blog',        label:'Blog' },
                    { id:'gallery',     label:'Gallery' },
                    { id:'contact',     label:'Contact' },
                  ];
                  const taken = new Set(navItems.map(n=>n.id));
                  const available = PRESETS.filter(p=>!taken.has(p.id));
                  return (
                    <div style={{ position:'relative', display:'inline-block' }}>
                      <button onClick={(e)=>{
                          const dd = e.currentTarget.nextSibling;
                          if (dd) dd.style.display = dd.style.display === 'block' ? 'none' : 'block';
                        }}
                        style={{ background:'transparent', border:`1px dashed ${accent}66`,
                                 color: accent, fontSize:11, fontWeight:500, borderRadius:99,
                                 padding:'3px 10px', cursor:'pointer' }}>+ 추가</button>
                      <div style={{ display:'none', position:'absolute', top:'100%', right:0,
                                    marginTop:6, background: surface, border:`1px solid ${borderCol}`,
                                    borderRadius:8, boxShadow:'0 6px 24px rgba(0,0,0,0.08)',
                                    minWidth:160, padding:6, zIndex:50 }}
                        onMouseLeave={(e)=>{ e.currentTarget.style.display='none'; }}>
                        {available.length === 0 && (
                          <div style={{ padding:'8px 10px', fontSize:12, color: muted }}>모든 메뉴가 추가됨</div>
                        )}
                        {available.map(p => (
                          <div key={p.id}
                            onClick={(e)=>{
                              updNav([...navItems, p]);
                              e.currentTarget.parentNode.style.display='none';
                            }}
                            style={{ padding:'7px 10px', fontSize:13, color: fg, cursor:'pointer', borderRadius:5 }}
                            onMouseEnter={e=>{ e.currentTarget.style.background = `${accent}14`; e.currentTarget.style.color = accent; }}
                            onMouseLeave={e=>{ e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = fg; }}>{p.label}</div>
                        ))}
                        <div style={{ borderTop:`1px solid ${borderCol}`, marginTop:4, paddingTop:4 }}>
                          <div onClick={(e)=>{
                              const label = prompt('직접 입력할 메뉴 이름');
                              if (!label || !label.trim()) return;
                              const id = label.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || `nav-${Date.now()}`;
                              updNav([...navItems, { id, label: label.trim() }]);
                              const dd = e.currentTarget.parentNode.parentNode;
                              if (dd) dd.style.display = 'none';
                            }}
                            style={{ padding:'7px 10px', fontSize:12, color: muted, cursor:'pointer', borderRadius:5, fontStyle:'italic' }}
                            onMouseEnter={e=>{ e.currentTarget.style.background = `${accent}14`; e.currentTarget.style.color = accent; }}
                            onMouseLeave={e=>{ e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = muted; }}>+ 직접 입력…</div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </>
            );
          })()}
        </div>
      </div>

      {/* Hero */}
      <div style={{ padding:'56px 36px 48px', display:'grid', gridTemplateColumns:'3fr 2fr', gap:36, alignItems:'center' }}>
        <div>
          <div style={{ fontSize:11, fontWeight:500, letterSpacing:'0.22em',
                        textTransform:'uppercase', color: accent, marginBottom:18 }}>
            <E value={data.tagline || 'Autonomous Systems · UAV Software · Robotics'} onChange={upd('tagline')} />
          </div>
          <h1 style={{ fontFamily:"'Playfair Display', Georgia, serif", fontSize:52,
                       fontWeight:700, color: fg, lineHeight:1.05, marginBottom:18, letterSpacing:'-0.01em' }}>
            <E value={data.name} onChange={upd('name')} />
          </h1>
          <p style={{ fontSize:15, color: muted, lineHeight:1.6, marginBottom:10 }}>
            <E value={data.role} onChange={upd('role')} />
          </p>
          <p style={{ fontSize:13, color: muted, lineHeight:1.7, marginBottom:24 }}>
            {editable ? <EditableText block multiline value={data.bio} onChange={upd('bio')} style={{ display:'block' }} /> : data.bio}
          </p>
          <div style={{ display:'flex', gap:8 }}>
            <div style={{ padding:'9px 18px', background: fg, color:'#fff', fontSize:12, fontWeight:500, borderRadius:5 }}>About Me</div>
            <div style={{ padding:'9px 18px', background: accent, color:'#fff', fontSize:12, fontWeight:500, borderRadius:5,
                          display:'flex', gap:6, alignItems:'center' }}>
              <span style={{ fontSize:11 }}>📄</span> CV
            </div>
          </div>
        </div>

        {/* Profile card */}
        <div style={{ background: surface, border:`1px solid ${borderCol}`, borderRadius:12,
                      padding:24, boxShadow:'0 1px 2px rgba(0,0,0,0.04)' }}>
          <div onClick={editable ? () => {
              const input = document.createElement('input');
              input.type = 'file'; input.accept = 'image/*';
              input.onchange = (e) => {
                const f = e.target.files[0];
                if (f) {
                  const reader = new FileReader();
                  reader.onload = (ev) => onUpdate && onUpdate('avatar', ev.target.result);
                  reader.readAsDataURL(f);
                }
              };
              input.click();
            } : undefined}
            style={{ width:88, height:88, margin:'0 auto 22px', borderRadius:'50%',
                     background: data.avatar ? `url(${data.avatar}) center/cover` : 'linear-gradient(135deg, #E0917A, #CC5C36)',
                     border:`2px solid ${accent}33`, display:'flex', alignItems:'center',
                     justifyContent:'center', color:'#fff',
                     fontFamily:"'Playfair Display', serif", fontSize:32, fontWeight:600,
                     cursor: editable ? 'pointer' : 'default', position:'relative', overflow:'hidden' }}
            title={editable ? '클릭하여 사진 업로드' : ''}>
            {!data.avatar && (data.name || 'YL').slice(0,1)}
            {editable && (
              <div style={{ position:'absolute', inset:0, background:'rgba(0,0,0,0.45)',
                            display:'flex', alignItems:'center', justifyContent:'center',
                            fontSize:11, fontWeight:600, opacity:0, transition:'opacity 0.2s' }}
                onMouseEnter={e=>e.currentTarget.style.opacity=1}
                onMouseLeave={e=>e.currentTarget.style.opacity=0}>📷 업로드</div>
            )}
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:18, textAlign:'center' }}>
            <div>
              <div style={{ fontSize:9, fontWeight:500, letterSpacing:'0.2em', textTransform:'uppercase', color: accent, marginBottom:4 }}>Current</div>
              <div style={{ fontSize:13, fontWeight:600, color: fg }}>
                <E value={data.currentCompany || 'SEESAW D&U Inc.'} onChange={upd('currentCompany')} />
              </div>
            </div>
            <div>
              <div style={{ fontSize:9, fontWeight:500, letterSpacing:'0.2em', textTransform:'uppercase', color: accent, marginBottom:4 }}>Education</div>
              <div style={{ fontSize:13, fontWeight:600, color: fg }}>
                <E value={data.education || '경운대학교, 2025'} onChange={upd('education')} />
              </div>
            </div>
            <div>
              <div style={{ fontSize:9, fontWeight:500, letterSpacing:'0.2em', textTransform:'uppercase', color: accent, marginBottom:4 }}>Focus</div>
              <div style={{ fontSize:13, fontWeight:600, color: fg, lineHeight:1.4 }}>
                <E value={data.focus || '자율비행, 비전, 경로계획'} onChange={upd('focus')} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sections */}
      <div style={{ display:'flex', flexDirection:'column' }}>
      {(() => {
        const navItemsList = data.navItems || [
          { id:'about', label:'About' },
          { id:'research', label:'Research' },
          { id:'projects', label:'Projects' },
          { id:'activities', label:'Activities' },
          { id:'contact', label:'Contact' },
        ];
        const navOrder = navItemsList.reduce((acc, item, i) => { acc[item.id] = i + 1; return acc; }, {});
        const orderOf = (id) => navOrder[id] != null ? navOrder[id] : 999;
        const isVisible = (id) => navOrder[id] != null;
        return (
        <>
        {/* About */}
        {isVisible('about') && (
          <div key="about" id="about" style={{ order: orderOf('about'), padding:'48px 36px', borderTop:`1px solid ${borderCol}` }}>
            <h2 style={{ fontFamily:"'Playfair Display', Georgia, serif", fontSize:30, fontWeight:700, color: fg, marginBottom:14 }}>About Me</h2>
            <div style={{ width:60, height:2, background: accent, marginBottom:24 }}></div>
            <div style={{ display:'grid', gridTemplateColumns:'3fr 2fr', gap:48 }}>
              <div>
                <h3 style={{ fontFamily:"'Playfair Display', serif", fontSize:17, fontWeight:600, color: fg, marginBottom:24 }}>Experience Timeline</h3>
                <div style={{ position:'relative', paddingLeft:0 }}>
                  <div style={{ position:'absolute', left:18, top:0, bottom:0, width:1, background:borderCol }}></div>
                  {data.experiences.map((e,i)=>{
                    const ICONS = ['◆','💼','🎓','🔬','🏢','💡','⚙️','🚀','📚','🎯','✏️','🛠️'];
                    const icon = e.icon || '◆';
                    return (
                      <div key={i} style={{ display:'flex', gap:14, marginBottom:22, position:'relative' }}>
                        <div style={{ position:'relative' }}>
                          <div onClick={editable ? ()=>{
                              const picker = document.getElementById(`icon-picker-${i}`);
                              if (picker) picker.style.display = picker.style.display === 'flex' ? 'none' : 'flex';
                            } : undefined}
                            style={{ flexShrink:0, width:36, height:36, borderRadius:'50%',
                                     background: surface, border:`2px solid ${accent}55`,
                                     display:'flex', alignItems:'center', justifyContent:'center',
                                     color: accent, fontSize:14, position:'relative', zIndex:1,
                                     cursor: editable ? 'pointer' : 'default' }}
                            title={editable ? '클릭하여 아이콘 변경' : ''}>{icon}</div>
                          {editable && (
                            <div id={`icon-picker-${i}`}
                              style={{ display:'none', position:'absolute', top:42, left:0,
                                       background:'#fff', border:`1px solid ${borderCol}`, borderRadius:8,
                                       padding:8, boxShadow:'0 8px 24px rgba(0,0,0,0.12)',
                                       zIndex:20, gap:4, flexWrap:'wrap', width:160 }}>
                              {ICONS.map(ic => (
                                <div key={ic}
                                  onClick={()=>{ updExp(i,'icon')(ic); document.getElementById(`icon-picker-${i}`).style.display='none'; }}
                                  style={{ width:30, height:30, display:'flex', alignItems:'center', justifyContent:'center',
                                           cursor:'pointer', borderRadius:6, fontSize:14,
                                           background: ic === icon ? accent + '22' : 'transparent' }}
                                  onMouseEnter={ev=>ev.currentTarget.style.background = ic === icon ? accent + '22' : '#f0eadb'}
                                  onMouseLeave={ev=>ev.currentTarget.style.background = ic === icon ? accent + '22' : 'transparent'}>
                                  {ic}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <div style={{ paddingTop:2, minWidth:0, flex:1, position:'relative' }}>
                          {editable && <button className="exp-del-btn" onClick={()=>onUpdate('experiences', data.experiences.filter((_,idx)=>idx!==i))}>×</button>}
                          <div style={{ fontSize:10, fontWeight:500, color: accent, letterSpacing:'0.1em', textTransform:'uppercase', marginBottom:4 }}>
                            <E value={e.period} onChange={updExp(i,'period')} />
                          </div>
                          <div style={{ fontFamily:"'Playfair Display', serif", fontSize:14, fontWeight:600, color: fg, marginBottom:3 }}>
                            <E value={e.company} onChange={updExp(i,'company')} />
                          </div>
                          <div style={{ fontSize:13, color: muted, lineHeight:1.55 }}>
                            <E value={e.role} onChange={updExp(i,'role')} />{e.desc ? ' — ' : ''}
                            {editable ? <EditableText value={e.desc || ''} onChange={updExp(i,'desc')} multiline /> : e.desc}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {editable && (
                    <button className="exp-add-btn" style={{ color: accent, borderColor: accent + '66', marginLeft:50, width:'calc(100% - 50px)' }}
                      onClick={()=>onUpdate('experiences', [...data.experiences, { company:'회사명', role:'직책', period:'2024 - Present', desc:'담당 업무.' }])}>+ 경력 추가</button>
                  )}
                </div>
              </div>
              <div>
                <h3 style={{ fontFamily:"'Playfair Display', serif", fontSize:17, fontWeight:600, color: fg, marginBottom:20 }}>Tech Stack</h3>
                <div style={{ display:'flex', flexWrap:'wrap', gap:6, marginBottom:36 }}>
                  {data.skills.map(s=>(
                    <div key={s} className="skill-chip-wrap">
                      <div style={{ padding:'5px 11px', background:skillBg, color: fg, fontSize:11, fontWeight:500, borderRadius:4, border:`1px solid ${borderCol}` }}>{s}</div>
                      {editable && <div className="skill-del" onClick={()=>onUpdate('skills', data.skills.filter(x=>x!==s))}>×</div>}
                    </div>
                  ))}
                  {editable && (
                    <button className="add-skill-btn" style={{ color: accent, borderColor: accent + '66' }}
                      onClick={()=>{ const s = prompt('추가할 기술'); if (s && s.trim()) onUpdate('skills', [...data.skills, s.trim()]); }}>+ 추가</button>
                  )}
                </div>
                <h3 style={{ fontFamily:"'Playfair Display', serif", fontSize:17, fontWeight:600, color: fg, marginBottom:14 }}>Core Values</h3>
                <p style={{ fontSize:13, color: muted, lineHeight:1.7 }}>
                  {editable
                    ? <EditableText block multiline value={data.coreValues || '혁신적인 엔지니어링과 지속적인 학습을 통해 자율 시스템을 발전시키는 데 열정을 가진 엔지니어입니다.'} onChange={upd('coreValues')} style={{ display:'block' }} />
                    : (data.coreValues || '혁신적인 엔지니어링과 지속적인 학습을 통해 자율 시스템을 발전시키는 데 열정을 가진 엔지니어입니다.')}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Dynamic sections */}
        {(data.navItems || [
          { id:'about', label:'About' },
          { id:'research', label:'Research' },
          { id:'projects', label:'Projects' },
          { id:'activities', label:'Activities' },
          { id:'contact', label:'Contact' },
        ]).filter(item => !['about','contact'].includes(item.id)).map((item, idx) => {
          const sectionData = (data.sections && data.sections[item.id]) || {};
          const items = sectionData.items || [];
          const sectionOrder = orderOf(item.id);
          const SECTION_DEFAULTS = {
            research: { sub:'학술 연구 및 논문', placeholderTitle:'논문 / 연구 제목', placeholderDesc:'요약 또는 저널 정보',
              samples: [
                { period:'2024', title:'Vision-based UAV Localization in GPS-denied Environments', desc:'IROS 2024에 게재된 논문으로, 시각 정보만으로 GPS 차폐 환경에서 무인기의 정밀 위치 추정을 수행하는 기법을 제안하였습니다.', link:'' },
                { period:'2023', title:'Real-time Path Planning for Multi-rotor Systems', desc:'동적 환경에서 실시간 경로 계획 알고리즘 연구. ICRA 2023에서 발표.', link:'' },
              ] },
            projects: { sub:'주요 프로젝트', placeholderTitle:'프로젝트 이름', placeholderDesc:'프로젝트에 대한 간단한 설명',
              samples: [
                { period:'2024.01 - 2024.06', title:'Autonomous Drone Swarm Control', desc:'다중 드론 협업 제어 시스템 개발. ROS2 기반으로 5대의 드론이 동시에 임무를 수행하도록 설계했습니다.', link:'https://github.com/yslee/drone-swarm', role:'Project Lead', tags:['ROS2','Python','C++','OpenCV','PX4'] },
                { period:'2023.09 - 2023.12', title:'SLAM-based Indoor Navigation', desc:'실내 환경에서 LiDAR + IMU 융합을 통한 실시간 SLAM 시스템 구현.', link:'', role:'Research Engineer', tags:['SLAM','LiDAR','Python','PyTorch'] },
              ] },
            activities: { sub:'대외 활동 및 수상', placeholderTitle:'활동 / 수상 명', placeholderDesc:'활동 내용 또는 수상 이유',
              samples: [
                { period:'2024', title:'KAIST 자율주행 챌린지 1위', desc:'전국 단위 자율주행 경진대회에서 팀 리더로 참여하여 우승.', link:'' },
                { period:'2023', title:'IEEE Student Branch Vice President', desc:'학교 IEEE 학생회 부회장으로 학술 세미나 및 워크숍 기획.', link:'' },
              ] },
            publications: { sub:'출판 및 게재 자료', placeholderTitle:'논문 제목', placeholderDesc:'저자 및 저널',
              samples: [
                { period:'2024', title:'Deep Learning for Aerial Robotics: A Survey', desc:'Y. Lee, et al. IEEE Robotics and Automation Magazine, Vol 31.', link:'' },
                { period:'2023', title:'Robust Visual-Inertial Odometry for UAVs', desc:'Y. Lee, J. Kim. IROS 2023, pp. 1234–1240.', link:'' },
              ] },
            awards: { sub:'수상 내역', placeholderTitle:'수상명', placeholderDesc:'수상 내용',
              samples: [
                { period:'2024', title:'Best Paper Award', desc:'Korea Robotics Society Annual Conference 우수 논문상 수상.', link:'' },
                { period:'2023', title:'대통령 과학장학금', desc:'학업 우수성과 연구 성과를 인정받아 대통령 과학장학생으로 선발.', link:'' },
              ] },
            experience: { sub:'경력 및 인턴십', placeholderTitle:'직책 / 회사', placeholderDesc:'담당 업무 설명',
              samples: [
                { period:'2024 - 현재', title:'Software Engineer · 네이버랩스', desc:'자율주행 로봇 SW 개발팀에서 인지 모듈 설계 및 최적화 담당.', link:'' },
                { period:'2023', title:'Research Intern · KAIST URL', desc:'무인기 SLAM 알고리즘 연구 및 실험 수행.', link:'' },
              ] },
            education: { sub:'학력', placeholderTitle:'학교 / 학위', placeholderDesc:'전공 및 세부사항',
              samples: [
                { period:'2022 - 2024', title:'KAIST · 항공우주공학 석사', desc:'무인기 자율비행 시스템 연구. 지도교수: 이OO 교수님.', link:'' },
                { period:'2018 - 2022', title:'서울대학교 · 기계공학 학사', desc:'졸업 논문: 「소형 드론용 PID 제어기 최적화」. GPA 4.1/4.3.', link:'' },
              ] },
            skills: { sub:'기술 스택', placeholderTitle:'기술 카테고리', placeholderDesc:'세부 기술',
              samples: [
                { period:'언어', title:'Programming Languages', desc:'C++, Python, MATLAB, Rust', link:'' },
                { period:'프레임워크', title:'Robotics Stack', desc:'ROS2, Gazebo, PX4, Open3D, OpenCV', link:'' },
              ] },
            teaching: { sub:'강의 및 멘토링', placeholderTitle:'강의명', placeholderDesc:'강의 설명',
              samples: [{ period:'2024', title:'AE3010 항공역학 조교', desc:'학부 3학년 전공 수업 조교로 실습 및 채점 담당.', link:'' }] },
            blog: { sub:'블로그 포스트', placeholderTitle:'포스트 제목', placeholderDesc:'간단한 요약',
              samples: [{ period:'2024.05', title:'ROS2에서 멀티 로봇 통신 최적화하기', desc:'DDS 튜닝과 QoS 설정으로 통신 지연을 30% 줄인 경험을 정리했습니다.', link:'' }] },
            gallery: { sub:'프로젝트 갤러리', placeholderTitle:'사진 / 영상 제목', placeholderDesc:'간단한 설명',
              samples: [
                { title:'드론 비행 시연', desc:'실외 자율비행 테스트', image:'https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=600&q=80' },
                { title:'로봇 팔 실험', desc:'정밀 그립 제어 실험 환경', image:'https://images.unsplash.com/photo-1581090464777-f3220bbe1b8b?w=600&q=80' },
                { title:'연구실 풍경', desc:'KAIST 자율시스템 연구실', image:'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=600&q=80' },
              ] },
          };
          const cfg = SECTION_DEFAULTS[item.id] || { sub: '', placeholderTitle:'제목', placeholderDesc:'설명' };
          const samples = cfg.samples || [];
          const displayItems = [...samples.map(s=>({ ...s, __sample: true })), ...items];
          const updItems = (next) => {
            const sections = { ...(data.sections || {}) };
            sections[item.id] = { ...sectionData, items: next };
            onUpdate('sections', sections);
          };
          const updItem = (i, k, v) => {
            const next = [...items];
            next[i] = { ...next[i], [k]: v };
            updItems(next);
          };
          return (
            <div key={item.id} id={item.id} style={{ order: sectionOrder, padding:'48px 36px', borderTop:`1px solid ${borderCol}` }}>
              <h2 style={{ fontFamily:"'Playfair Display', Georgia, serif", fontSize:30, fontWeight:700, color: fg, marginBottom:14 }}>{item.label}</h2>
              <div style={{ width:60, height:2, background: accent, marginBottom:24 }}></div>
              {cfg.sub && (
                <p style={{ fontSize:13, color: muted, marginBottom:24, lineHeight:1.6 }}>
                  <E value={sectionData.intro || cfg.sub} onChange={(v)=>{ const sections={...(data.sections||{})}; sections[item.id]={...sectionData, intro:v}; onUpdate('sections', sections); }} />
                </p>
              )}
              <div style={{ display:'grid', gridTemplateColumns: item.id==='projects' || item.id==='gallery' ? 'repeat(2, 1fr)' : '1fr', gap:16 }}>
                {displayItems.length === 0 && (
                  <div style={{ padding:'32px 24px', background: surface, border:`1px dashed ${accent}55`, borderRadius:8, textAlign:'center', color:muted, fontSize:13 }}>
                    아직 항목이 없습니다. {editable && '아래 "+ 항목 추가" 버튼을 눌러 추가하세요.'}
                  </div>
                )}
                {item.id === 'gallery' && displayItems.map((it, i) => {
                  const sampleItem = it.__sample;
                  const realIdx = i - samples.length;
                  const updR = (k, v) => updItem(realIdx, k, v);
                  const handleUpload = (file) => {
                    if (!file || sampleItem) return;
                    const reader = new FileReader();
                    reader.onload = (ev) => updR('image', ev.target.result);
                    reader.readAsDataURL(file);
                  };
                  return (
                    <div key={i} style={{ background: surface, border:`1px solid ${borderCol}`, borderRadius:10, overflow:'hidden', position:'relative', opacity: sampleItem ? 0.85 : 1 }}>
                      {sampleItem && editable && (
                        <div style={{ position:'absolute', top:10, left:10, padding:'2px 8px', background:'rgba(255,255,255,0.92)', fontSize:9, fontWeight:600, color: accent, letterSpacing:'0.1em', textTransform:'uppercase', borderRadius:4, zIndex:2 }}>예시</div>
                      )}
                      {editable && !sampleItem && (
                        <button onClick={()=>updItems(items.filter((_,x)=>x!==realIdx))}
                          style={{ position:'absolute', top:8, right:8, width:24, height:24, border:'none', background:'rgba(0,0,0,0.5)', color:'#fff', borderRadius:'50%', cursor:'pointer', fontSize:14, zIndex:2 }}>×</button>
                      )}
                      <label style={{ display:'block', position:'relative', cursor: editable && !sampleItem ? 'pointer' : 'default' }}>
                        {it.image ? (
                          <img src={it.image} alt={it.title || ''} style={{ width:'100%', height:180, objectFit:'cover', display:'block' }} />
                        ) : (
                          <div style={{ width:'100%', height:180, display:'flex', alignItems:'center', justifyContent:'center', background:`${accent}11`, color: accent, fontSize:12, fontWeight:500 }}>
                            {editable && !sampleItem ? '＋ 사진 업로드' : '이미지 없음'}
                          </div>
                        )}
                        {editable && !sampleItem && it.image && (
                          <div className="gallery-img-overlay" style={{ position:'absolute', inset:0, background:'rgba(0,0,0,0.45)', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:600, opacity:0, transition:'opacity 0.2s' }}>사진 변경</div>
                        )}
                        {editable && !sampleItem && (
                          <input type="file" accept="image/*" onChange={(e)=>handleUpload(e.target.files && e.target.files[0])} style={{ position:'absolute', inset:0, opacity:0, cursor:'pointer' }} />
                        )}
                      </label>
                      <div style={{ padding:'12px 14px 14px' }}>
                        <div style={{ fontFamily:"'Playfair Display', serif", fontSize:14, fontWeight:600, color: fg, marginBottom:4 }}>
                          {sampleItem ? (it.title || cfg.placeholderTitle) : <E value={it.title || cfg.placeholderTitle} onChange={(v)=>updR('title',v)} />}
                        </div>
                        <div style={{ fontSize:12, color: muted, lineHeight:1.5 }}>
                          {sampleItem
                            ? (it.desc || cfg.placeholderDesc)
                            : (editable
                              ? <EditableText block multiline value={it.desc || cfg.placeholderDesc} onChange={(v)=>updR('desc',v)} style={{ display:'block' }} />
                              : (it.desc || cfg.placeholderDesc))}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {item.id !== 'gallery' && displayItems.map((it, i) => {
                  const sampleItem = it.__sample;
                  const realIdx = i - samples.length;
                  const updR = (k, v) => updItem(realIdx, k, v);
                  const isProject = item.id === 'projects';
                  return (
                    <div key={i}
                      onClick={isProject ? (e) => {
                        if (e.target.closest('[contenteditable], button')) return;
                        setActiveProject({ ...it, __sectionId: item.id, __idx: realIdx, __sample: sampleItem });
                      } : undefined}
                      style={{ background: surface, border:`1px solid ${borderCol}`, borderRadius:8, padding:'18px 20px', position:'relative', opacity: sampleItem ? 0.85 : 1, cursor: isProject ? 'pointer' : 'default', transition:'transform 0.15s, box-shadow 0.15s' }}
                      onMouseEnter={isProject ? (e)=>{ e.currentTarget.style.transform='translateY(-2px)'; e.currentTarget.style.boxShadow='0 6px 18px rgba(0,0,0,0.06)'; } : undefined}
                      onMouseLeave={isProject ? (e)=>{ e.currentTarget.style.transform='none'; e.currentTarget.style.boxShadow='none'; } : undefined}>
                      {sampleItem && editable && (
                        <div style={{ position:'absolute', top:8, left:12, fontSize:9, fontWeight:600, color: accent, letterSpacing:'0.1em', textTransform:'uppercase' }}>예시</div>
                      )}
                      {editable && !sampleItem && (
                        <button onClick={()=>updItems(items.filter((_,x)=>x!==realIdx))}
                          style={{ position:'absolute', top:8, right:8, width:22, height:22, border:'none', background:'rgba(0,0,0,0.05)', borderRadius:'50%', cursor:'pointer', color:'#999', fontSize:14 }}>×</button>
                      )}
                      {it.period !== undefined && (
                        <div style={{ fontSize:10, fontWeight:500, color: accent, letterSpacing:'0.1em', textTransform:'uppercase', marginBottom:6 }}>
                          {sampleItem ? (it.period || '2024') : <E value={it.period || '2024'} onChange={(v)=>updR('period',v)} />}
                        </div>
                      )}
                      <div style={{ fontFamily:"'Playfair Display', serif", fontSize:15, fontWeight:600, color: fg, marginBottom:6 }}>
                        {sampleItem ? (it.title || cfg.placeholderTitle) : <E value={it.title || cfg.placeholderTitle} onChange={(v)=>updR('title',v)} />}
                      </div>
                      <div style={{ fontSize:13, color: muted, lineHeight:1.6 }}>
                        {sampleItem
                          ? (it.desc || cfg.placeholderDesc)
                          : (editable
                            ? <EditableText block multiline value={it.desc || cfg.placeholderDesc} onChange={(v)=>updR('desc',v)} style={{ display:'block' }} />
                            : (it.desc || cfg.placeholderDesc))}
                      </div>
                      {!isProject && it.link !== undefined && it.link && (
                        <div style={{ marginTop:8, fontSize:12 }}>
                          <a href={it.link || '#'} target="_blank" rel="noreferrer" style={{ color: accent, textDecoration:'none', borderBottom:`1px solid ${accent}66` }}>
                            {sampleItem ? (it.link || 'https://link.com') : <E value={it.link || 'https://link.com'} onChange={(v)=>updR('link',v)} />}
                          </a>
                        </div>
                      )}
                      {isProject && (
                        <div style={{ marginTop:10, fontSize:11, color: accent, fontWeight:600,
                                       letterSpacing:'0.04em' }}>
                          상세 보기 →
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {editable && (
                <button onClick={()=>updItems([...items, item.id === 'gallery'
                    ? { title:cfg.placeholderTitle, desc:cfg.placeholderDesc, image:'' }
                    : { period:'2024', title:cfg.placeholderTitle, desc:cfg.placeholderDesc, link:'' }])}
                  style={{ marginTop:14, padding:'9px 18px', background:'transparent', color: accent,
                           border:`1.5px dashed ${accent}66`, borderRadius:6, fontSize:12, fontWeight:600,
                           cursor:'pointer', fontFamily:'Pretendard,sans-serif' }}>
                  + {item.id === 'gallery' ? '사진' : '항목'} 추가
                </button>
              )}
            </div>
          );
        })}

        {/* Contact */}
        {isVisible('contact') && (
          <div key="contact" id="contact" style={{ order: orderOf('contact'), padding:'40px 36px 56px', borderTop:`1px solid ${borderCol}`, textAlign:'center' }}>
            <h2 style={{ fontFamily:"'Playfair Display', Georgia, serif", fontSize:24, fontWeight:700, color: fg, marginBottom:12 }}>Contact</h2>
            <div style={{ width:50, height:2, background: accent, margin:'0 auto 18px' }}></div>
            <div style={{ display:'flex', gap:14, justifyContent:'center', flexWrap:'wrap', marginBottom:20 }}>
              {(data.socials || []).filter(s => s.value).map((s, i) => {
                const TYPES = {
                  email:     { icon:'✉',  label:'Email',         href: v => v.startsWith('mailto:') ? v : `mailto:${v}` },
                  github:    { icon:'⌥',  label:'GitHub',        href: v => v.startsWith('http') ? v : `https://${v}` },
                  linkedin:  { icon:'in', label:'LinkedIn',      href: v => v.startsWith('http') ? v : `https://${v}` },
                  youtube:   { icon:'▶',  label:'YouTube',       href: v => v.startsWith('http') ? v : `https://${v}` },
                  twitter:   { icon:'✕',  label:'Twitter / X',   href: v => v.startsWith('http') ? v : `https://${v}` },
                  instagram: { icon:'◉',  label:'Instagram',     href: v => v.startsWith('http') ? v : `https://${v}` },
                  website:   { icon:'◈',  label:'Website',       href: v => v.startsWith('http') ? v : `https://${v}` },
                  scholar:   { icon:'GS', label:'Scholar',       href: v => v.startsWith('http') ? v : `https://${v}` },
                };
                const t = TYPES[s.type] || TYPES.website;
                return (
                  <a key={i} href={t.href(s.value)} target={s.type==='email'?undefined:'_blank'} rel="noreferrer"
                     title={`${t.label}: ${s.value}`}
                     style={{ width:44, height:44, borderRadius:'50%', background: surface,
                              border:`1.5px solid ${accent}55`, color: accent,
                              display:'flex', alignItems:'center', justifyContent:'center',
                              fontSize: t.icon.length>1?12:18, fontWeight:600, textDecoration:'none',
                              transition:'all 0.2s',
                              fontFamily: t.icon.length>1?"'Playfair Display', serif":'inherit' }}
                     onMouseEnter={e=>{e.currentTarget.style.background=accent; e.currentTarget.style.color='#fff';}}
                     onMouseLeave={e=>{e.currentTarget.style.background=surface; e.currentTarget.style.color=accent;}}>
                    {t.icon}
                  </a>
                );
              })}
            </div>
          </div>
        )}
        </>
        );
      })()}
      </div>

      {/* Project Detail Overlay */}
      <ProjectDetail
        project={activeProject}
        onClose={()=>setActiveProject(null)}
        onUpdate={(sectionId, idx, patch)=>{
          const sections = { ...(data.sections || {}) };
          const sec = { ...(sections[sectionId] || {}) };
          const items = [...(sec.items || [])];
          if (idx < 0 || idx >= items.length) return;
          items[idx] = { ...items[idx], ...patch };
          sec.items = items;
          sections[sectionId] = sec;
          onUpdate('sections', sections);
          setActiveProject(prev => prev ? { ...prev, ...patch } : prev);
        }}
        editable={editable}
        accent={accent} fg={fg} muted={muted} bg={bg} surface={surface} borderCol={borderCol}
      />
    </div>
  );
}

export function SitePreview({ data: rawData, template, editable, onUpdate }) {
  const data = {
    name: '김민준',
    role: '프론트엔드 개발자',
    bio: '사용자 경험을 중시하는 5년차 프론트엔드 개발자입니다. React, TypeScript를 주로 다루며 깔끔하고 직관적인 인터페이스 구축을 좋아합니다.',
    skills: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'Node.js', 'PostgreSQL'],
    experiences: [
      { company:'카카오', role:'프론트엔드 개발자', period:'2022.03 — 현재', desc:'서비스 신규 기능 개발 및 성능 최적화. 페이지 로딩 속도 40% 개선.' },
      { company:'스타트업 A', role:'풀스택 개발자', period:'2020.01 — 2022.02', desc:'React + Node.js 기반 SaaS 플랫폼 설계 및 개발. MAU 1만명 서비스 운영.' },
    ],
    ...rawData,
  };
  const t = template || TEMPLATES[0];

  if (t.special === 'yslee') {
    return <YSLeePreview data={data} editable={editable} onUpdate={onUpdate} accentColor={t.accent} />;
  }

  const accentStyle = { background: t.accent };
  const upd = (k) => (v) => onUpdate && onUpdate(k, v);
  const updExp = (i, k) => (v) => {
    if (!onUpdate) return;
    const exps = [...data.experiences];
    exps[i] = { ...exps[i], [k]: v };
    onUpdate('experiences', exps);
  };
  const addSkill = () => {
    const s = prompt('추가할 기술을 입력하세요');
    if (s && s.trim() && onUpdate) onUpdate('skills', [...data.skills, s.trim()]);
  };
  const delSkill = (sk) => onUpdate && onUpdate('skills', data.skills.filter(x => x !== sk));
  const delExp = (i) => onUpdate && onUpdate('experiences', data.experiences.filter((_,idx)=>idx!==i));
  const addExp = () => onUpdate && onUpdate('experiences', [...data.experiences, { company:'회사명', role:'직책', period:'기간', desc:'담당 업무를 입력하세요.' }]);

  return (
    <div className={`preview-content${editable ? ' edit-mode' : ''}`} style={{ fontFamily:'Pretendard, sans-serif', position:'relative' }}>
      {editable && <div className="edit-hint">✏️ 클릭하여 직접 수정</div>}
      <div className="site-nav">
        <div className="site-nav-name" style={{ color:'#111' }}>
          {editable ? <EditableText value={data.name} onChange={upd('name')} /> : data.name}
        </div>
        <div className="site-nav-links"><span>소개</span><span>경력</span><span>스킬</span><span>연락하기</span></div>
      </div>
      <div className="site-hero">
        <div className="site-tag" style={{ background: t.accent + '18', color: t.accent }}>
          {editable ? <EditableText value={data.role} onChange={upd('role')} /> : data.role}
        </div>
        <h1 style={{ color:'#111', marginTop:12 }}>
          안녕하세요,<br/>
          <em style={{ fontStyle:'normal', color:t.accent }}>
            {editable ? <EditableText value={data.name} onChange={upd('name')} /> : data.name}
          </em>입니다.
        </h1>
        <p style={{ marginTop:12 }}>
          {editable ? <EditableText tag="span" block value={data.bio} onChange={upd('bio')} multiline style={{ display:'block' }} /> : data.bio}
        </p>
        <div className="site-contact-btn" style={{ ...accentStyle, marginTop:20 }}>연락하기</div>
      </div>
      <div className="site-skills">
        <h2>기술 스택</h2>
        <div className="skills-grid" style={{ marginTop:12 }}>
          {data.skills.map(s=>(
            <div key={s} className="skill-chip-wrap">
              <div className="skill-chip" style={{ background: t.accent + '18', color: t.accent }}>{s}</div>
              {editable && <div className="skill-del" onClick={()=>delSkill(s)}>×</div>}
            </div>
          ))}
          {editable && (
            <button className="add-skill-btn" style={{ color: t.accent, borderColor: t.accent + '66' }} onClick={addSkill}>+ 추가</button>
          )}
        </div>
      </div>
      <div className="site-exp">
        <h2>경력 사항</h2>
        {data.experiences.map((e,i)=>(
          <div key={i} className="exp-item" style={{ position:'relative' }}>
            {editable && <button className="exp-del-btn" onClick={()=>delExp(i)}>×</button>}
            <h3>
              {editable
                ? <><EditableText value={e.company} onChange={updExp(i,'company')} /> · <EditableText value={e.role} onChange={updExp(i,'role')} /></>
                : `${e.company} · ${e.role}`}
            </h3>
            <div className="exp-meta">
              {editable ? <EditableText value={e.period} onChange={updExp(i,'period')} style={{ color:'#999' }} /> : e.period}
            </div>
            <p style={{ marginTop:6 }}>
              {editable ? <EditableText tag="span" block value={e.desc} onChange={updExp(i,'desc')} multiline style={{ display:'block', color:'#555' }} /> : e.desc}
            </p>
          </div>
        ))}
        {editable && (
          <button className="exp-add-btn" style={{ color: t.accent, borderColor: t.accent + '66' }} onClick={addExp}>+ 경력 추가</button>
        )}
      </div>
    </div>
  );
}
