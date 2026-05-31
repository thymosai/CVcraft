import React, { useState, useEffect, useRef } from 'react';
import { EditableText } from './primitives.jsx';
import { ImageInsertDialog, EmojiPicker } from './image-block.jsx';
import { BlockEditor } from './block-editor.jsx';
import { migrateRowsToTiptap } from './data-migration.js';

// ProjectDetail — opens as an overlay when a project card is clicked.
//   • Header (cover / icon / breadcrumb / tags / title / period / role / desc)
//     uses the legacy EditableText fields.
//   • Body uses BlockNote (slash menu, drag handles, markdown shortcuts, ...).
export function ProjectDetail({
  project, onClose, onUpdate, editable,
  accent, fg, muted, bg, surface, borderCol,
}) {
  if (!project) return null;
  const isSample = project.__sample;
  const canEdit = editable && !isSample;
  const overlayRef = useRef(null);

  const [coverDialogOpen, setCoverDialogOpen] = useState(false);
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [recentImages, setRecentImages] = useState([]);

  const pushRecentImage = (src) => {
    if (!src) return;
    setRecentImages(prev => [src, ...prev.filter(s => s !== src)].slice(0, 12));
  };

  // Scroll detail to top when project switches
  const projKey = project && (project.__sectionId + ':' + project.__idx);
  useEffect(() => {
    if (overlayRef.current) {
      overlayRef.current.scrollTop = 0;
      let node = overlayRef.current.parentElement;
      while (node && node !== document.body) {
        if (node.classList && node.classList.contains('editor-preview')) {
          node.scrollTop = 0;
          break;
        }
        node = node.parentElement;
      }
    }
  }, [projKey]);

  // Tags handlers
  const tags = project.tags || [];
  const upd = (patch) => { if (!canEdit) return; onUpdate(project.__sectionId, project.__idx, patch); };
  const updTag    = (i, val) => upd({ tags: tags.map((t, x) => x === i ? val : t) });
  const removeTag = (i) => upd({ tags: tags.filter((_, x) => x !== i) });
  const addTag    = () => upd({ tags: [...tags, '새 태그'] });

  // Build the initial editor document. Priority:
  //   1. project.blocks is already a Tiptap doc ({ type:'doc', content:[…] })
  //   2. project.blocks is a legacy BlockNote-shaped array — let the editor
  //      normalize it
  //   3. project.rows exists (oldest CVcraft v1 format) — migrate to Tiptap
  //   4. otherwise: an empty doc
  // Computed once per project switch; the editor manages its own state after.
  const initialBlocks = React.useMemo(() => {
    if (project.blocks && typeof project.blocks === 'object' && project.blocks.type === 'doc') {
      return project.blocks;
    }
    if (Array.isArray(project.blocks) && project.blocks.length > 0) return project.blocks;
    if (Array.isArray(project.rows) && project.rows.length > 0) {
      return migrateRowsToTiptap(project.rows);
    }
    return null;
  }, [projKey]);

  const E = ({ value, onChange, ...rest }) => (
    canEdit
      ? <EditableText value={value} onChange={onChange} {...rest} />
      : <span>{value}</span>
  );

  return (
    <div
      ref={overlayRef}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{ position:'absolute', inset:0, background:'rgba(20,18,15,0.55)',
               backdropFilter:'blur(4px)', display:'flex', alignItems:'flex-start',
               justifyContent:'center', padding:'24px 16px 64px', overflowY:'auto', zIndex:100 }}>
      <div style={{ width:'100%', maxWidth: 880, display:'flex', justifyContent:'center', alignItems:'flex-start' }}>

        {/* Content card */}
        <div style={{ flex:1, background: bg, borderRadius:14,
                      boxShadow:'0 20px 60px rgba(0,0,0,0.25)', position:'relative',
                      fontFamily:"'Source Sans 3','Pretendard',sans-serif", overflow:'hidden' }}>
          <button onClick={onClose}
            style={{ position:'absolute', top:18, right:18, width:34, height:34, border:'none',
                     background:`${accent}14`, color: accent, borderRadius:'50%',
                     cursor:'pointer', fontSize:18, fontWeight:500, zIndex:2 }}>×</button>

          {/* Cover image */}
          {(project.cover && project.cover.src) ? (
            <div className="cv-page-cover" style={{ position:'relative', height:200, overflow:'hidden' }}>
              <img src={project.cover.src} alt=""
                   style={{ width:'100%', height:'100%', objectFit:'cover',
                            objectPosition: project.cover.position || 'center', display:'block' }} />
              {canEdit && (
                <div className="cv-page-cover-actions">
                  <button onClick={() => setCoverDialogOpen(true)}
                    style={{ padding:'5px 11px', background:'rgba(0,0,0,0.55)', color:'#fff',
                             border:'none', borderRadius:6, fontSize:11, fontWeight:600,
                             cursor:'pointer', fontFamily:'inherit' }}>변경</button>
                  <button onClick={() => upd({ cover: null })}
                    style={{ padding:'5px 11px', background:'rgba(0,0,0,0.55)', color:'#fff',
                             border:'none', borderRadius:6, fontSize:11, fontWeight:600,
                             cursor:'pointer', fontFamily:'inherit' }}>제거</button>
                </div>
              )}
            </div>
          ) : (
            canEdit && (
              <div style={{ padding:'14px 56px 0' }}>
                <button onClick={() => setCoverDialogOpen(true)}
                  style={{ background:'transparent', border:'none', color: muted,
                           padding:'4px 0', fontSize:12, cursor:'pointer',
                           fontFamily:'inherit', opacity:0.7 }}
                  onMouseEnter={(e) => e.currentTarget.style.color = fg}
                  onMouseLeave={(e) => e.currentTarget.style.color = muted}>
                  + 커버 이미지 추가
                </button>
              </div>
            )
          )}

          {/* Header */}
          <div style={{ padding:'24px 56px 36px', position:'relative' }}>
            {/* Page icon (emoji) */}
            <div style={{ position:'relative', marginBottom: project.icon ? 16 : 8 }}>
              {project.icon ? (
                <button onClick={canEdit ? () => setIconPickerOpen(o => !o) : undefined}
                  style={{ width:64, height:64, fontSize:48, lineHeight:1,
                           background:'transparent', border:'none', padding:0,
                           cursor: canEdit ? 'pointer' : 'default', borderRadius:8 }}
                  title={canEdit ? '클릭하여 이모지 변경' : ''}>
                  {project.icon}
                </button>
              ) : (canEdit && (
                <button onClick={() => setIconPickerOpen(true)}
                  style={{ background:'transparent', border:'none', color: muted,
                           padding:'4px 0', fontSize:12, cursor:'pointer',
                           fontFamily:'inherit', opacity:0.7 }}
                  onMouseEnter={(e) => e.currentTarget.style.color = fg}
                  onMouseLeave={(e) => e.currentTarget.style.color = muted}>
                  + 아이콘 추가
                </button>
              ))}
              {canEdit && project.icon && (
                <button onClick={() => upd({ icon: null })} title="아이콘 제거"
                  style={{ position:'absolute', top:-4, left:62, width:18, height:18, border:'none',
                           background:'rgba(0,0,0,0.5)', color:'#fff', borderRadius:'50%',
                           cursor:'pointer', fontSize:11, fontFamily:'inherit', opacity:0.6 }}>×</button>
              )}
              {canEdit && iconPickerOpen && (
                <EmojiPicker onPick={(em) => { upd({ icon: em }); setIconPickerOpen(false); }}
                             onClose={() => setIconPickerOpen(false)} />
              )}
            </div>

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

          {/* Description (above the block editor — short paragraph) */}
          <div style={{ padding:'24px 56px 8px', fontSize:15, color: fg, lineHeight:1.75, opacity:0.85 }}>
            {canEdit
              ? <EditableText block multiline value={project.desc} onChange={(v)=>upd({ desc: v })} style={{ display:'block' }} />
              : project.desc}
          </div>

          {/* Body — BlockNote (Notion-style editor) */}
          <div className="cv-bn-host" style={{ padding:'4px 28px 28px' }}>
            <BlockEditor
              key={projKey}
              initialContent={initialBlocks}
              onChange={(blocks) => canEdit && onUpdate(project.__sectionId, project.__idx, { blocks })}
              editable={canEdit}
            />
          </div>

          {project.link && (
            <div style={{ padding:'0 56px 32px' }}>
              <a href={project.link} target="_blank" rel="noreferrer"
                style={{ display:'inline-flex', alignItems:'center', gap:8,
                         padding:'10px 20px', background: accent, color:'#fff',
                         borderRadius:6, fontSize:13, fontWeight:600, textDecoration:'none' }}>프로젝트 보기 →</a>
            </div>
          )}
        </div>
      </div>

      {/* Cover-image dialog (still uses the legacy ImageInsertDialog) */}
      {canEdit && coverDialogOpen && (
        <ImageInsertDialog
          accent={accent}
          recentImages={recentImages}
          onCancel={() => setCoverDialogOpen(false)}
          onApply={(src) => {
            upd({ cover: { src, position: 'center' } });
            pushRecentImage(src);
            setCoverDialogOpen(false);
          }}
        />
      )}
    </div>
  );
}
