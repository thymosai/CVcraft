// Static configuration: templates, analysis steps, defaults.

export const TEMPLATES = [
  {
    id: 7, name: 'Academic Portfolio', category: '전문적',
    desc: '세리프 타이포 + 프로필 카드, 연구자/엔지니어용',
    color: '#1F2533', accent: '#CC5C36', bg: '#F8F5EE',
    tag: 'NEW', tagColor: '#CC5C36', tagBg: '#FBE8DF',
    special: 'yslee',
  },
];

export const ANALYSIS_STEPS = [
  'CV 파일 읽는 중…',
  '경력 및 기술 정보 추출 중…',
  '강점 분석 및 키워드 최적화 중…',
  'SEO 메타데이터 생성 중…',
  '웹사이트 컨텐츠 구성 중…',
  '최종 결과물 생성 중…',
];

// Block library: used only for legacy `rows[]` data migration into BlockNote.
// The actual editing UI is provided by BlockNote — this array no longer
// drives a custom slash menu / sidebar.
export const BLOCK_LIBRARY = [
  { id: 'h1',     type: 'heading',        defaults: { level: 1 }, label: '헤딩 1',  icon: 'H₁' },
  { id: 'h2',     type: 'heading',        defaults: { level: 2 }, label: '헤딩 2',  icon: 'H₂' },
  { id: 'h3',     type: 'heading',        defaults: { level: 3 }, label: '헤딩 3',  icon: 'H₃' },
  { id: 'text',   type: 'text',           defaults: {}, label: '텍스트', icon: 'T'  },
  { id: 'image',  type: 'image',          defaults: {}, label: '이미지', icon: '🖼' },
  { id: 'list',   type: 'list',           defaults: {}, label: '불릿 목록', icon: '≡' },
  { id: 'numlist',type: 'numbered_list',  defaults: {}, label: '번호 목록', icon: '1.' },
  { id: 'todo',   type: 'todo',           defaults: {}, label: '할일',     icon: '☐' },
  { id: 'code',   type: 'code',           defaults: { lang: 'plain' }, label: '코드',  icon: '⌜⌟' },
  { id: 'callout',type: 'callout',        defaults: { icon: '💡', tone: 'info' }, label: '콜아웃', icon: '💡' },
  { id: 'quote',  type: 'quote',          defaults: {}, label: '인용',   icon: '❝' },
  { id: 'divider',type: 'divider',        defaults: {}, label: '구분선', icon: '—' },
];

export function findLibraryEntry(idOrType) {
  return BLOCK_LIBRARY.find(b => b.id === idOrType)
      || BLOCK_LIBRARY.find(b => b.type === idOrType);
}

// Default body content for a freshly-inserted (legacy) block of the given type.
export function makeDefaultBlock(type, idMaker, extras = {}) {
  const b = { id: idMaker('b'), type, colSpan: 12, ...extras };
  if (type === 'heading') {
    if (b.text == null) b.text = '섹션 제목';
    if (!b.level) b.level = 1;
  }
  else if (type === 'text')          b.text = b.text == null ? '' : b.text;
  else if (type === 'quote')         b.text = b.text == null ? '인용 문구를 입력하세요.' : b.text;
  else if (type === 'list')          b.items = b.items || ['항목 1', '항목 2', '항목 3'];
  else if (type === 'numbered_list') b.items = b.items || ['항목 1', '항목 2', '항목 3'];
  else if (type === 'todo')          b.items = b.items || [{ text: '할 일', done: false }];
  else if (type === 'code')          { b.code = b.code || ''; b.lang = b.lang || 'plain'; }
  else if (type === 'callout')       { b.text = b.text == null ? '강조 문구를 입력하세요.' : b.text; b.icon = b.icon || '💡'; b.tone = b.tone || 'info'; }
  else if (type === 'image')         { b.src = b.src || ''; b.aspectRatio = b.aspectRatio || '16 / 9'; }
  return b;
}

export const DEFAULT_EDITOR_DATA = {
  name: '김민준',
  role: '프론트엔드 개발자',
  bio: '사용자 경험을 중시하는 5년차 프론트엔드 개발자입니다. React, TypeScript를 주로 다루며 깔끔하고 직관적인 인터페이스 구축을 좋아합니다.',
  email: 'minjun@email.com',
  github: 'github.com/minjun',
  socials: [
    { type: 'email',    value: 'minjun@email.com' },
    { type: 'github',   value: 'https://github.com/minjun' },
    { type: 'linkedin', value: 'https://linkedin.com/in/minjun' },
  ],
  skills: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'Node.js', 'PostgreSQL'],
  experiences: [
    { company: '카카오',     role: '프론트엔드 개발자', period: '2022.03 — 현재',          desc: '서비스 신규 기능 개발 및 성능 최적화. 페이지 로딩 속도 40% 개선.' },
    { company: '스타트업 A', role: '풀스택 개발자',     period: '2020.01 — 2022.02',       desc: 'React + Node.js 기반 SaaS 플랫폼 설계 및 개발. MAU 1만명 서비스 운영.' },
  ],
};
