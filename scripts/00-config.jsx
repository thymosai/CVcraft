/* eslint-disable */
// ─────────────────────────────────────────────────────────
//  Static configuration: templates, analysis steps, block library, defaults.
// ─────────────────────────────────────────────────────────

const TEMPLATES = [
  {
    id: 7, name: 'Academic Portfolio', category: '전문적',
    desc: '세리프 타이포 + 프로필 카드, 연구자/엔지니어용',
    color: '#1F2533', accent: '#CC5C36', bg: '#F8F5EE',
    tag: 'NEW', tagColor: '#CC5C36', tagBg: '#FBE8DF',
    special: 'yslee',
  },
];

const ANALYSIS_STEPS = [
  'CV 파일 읽는 중…',
  '경력 및 기술 정보 추출 중…',
  '강점 분석 및 키워드 최적화 중…',
  'SEO 메타데이터 생성 중…',
  '웹사이트 컨텐츠 구성 중…',
  '최종 결과물 생성 중…',
];

// Block types available in the project-detail editor.
// `kind: 'text'` blocks accept the slash menu and inline format toolbar.
const BLOCK_LIBRARY = [
  { type: 'heading', label: '헤딩',   icon: 'H',  desc: '섹션 제목',     kind: 'text',  shortcut: 'H' },
  { type: 'text',    label: '텍스트', icon: 'T',  desc: '단락 본문',     kind: 'text',  shortcut: 'T' },
  { type: 'image',   label: '이미지', icon: '🖼', desc: '사진 업로드',   kind: 'image', shortcut: 'I' },
  { type: 'divider', label: '구분선', icon: '—',  desc: '얇은 라인',     kind: 'simple' },
  { type: 'quote',   label: '인용',   icon: '❝',  desc: '강조 문구',     kind: 'text',  shortcut: 'Q' },
  { type: 'list',    label: '리스트', icon: '≡',  desc: '불릿 목록',     kind: 'list',  shortcut: 'L' },
];

// Default body content for a freshly-inserted block of the given type.
function makeDefaultBlock(type, idMaker) {
  const b = { id: idMaker('b'), type, colSpan: 12 };
  if (type === 'heading') b.text = '섹션 제목';
  else if (type === 'text')   b.text = '여기에 내용을 작성하세요. 클릭해서 직접 편집할 수 있습니다.';
  else if (type === 'quote')  b.text = '인용 문구를 입력하세요.';
  else if (type === 'list')   b.items = ['항목 1', '항목 2', '항목 3'];
  else if (type === 'image')  { b.src = ''; b.aspectRatio = '16 / 9'; }
  return b;
}

// Default editor data (the user's "site")
const DEFAULT_EDITOR_DATA = {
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
