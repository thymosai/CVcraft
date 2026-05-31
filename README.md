# CVcraft-v2 — Vite + React 마이그레이션 (BlockNote 통합 시도)

기존 `CVcraft/` 폴더는 그대로 두고, 새 폴더 `CVcraft-v2/`에 Vite 기반 빌드 시스템과 BlockNote(노션-스타일 에디터)를 통합하려 한 작업의 결과물입니다.

## 실행

```
start.bat    (또는 npm install + npm run dev)
```

→ http://localhost:5174 에서 dev 서버. 코드 수정 시 자동 핫리로드(HMR).

기존 `CVcraft/start.bat` (포트 8080)와 동시에 실행 가능.

## 작업 결과 요약

### ✅ 끝까지 완료된 부분

- Vite + React 프로젝트 셋업 (`package.json`, `vite.config.js`, `index.html`, `src/main.jsx`)
- 모든 기존 CVcraft 컴포넌트를 ES 모듈로 이식 (12개 파일)
  - `screens.jsx` (Landing/Template/Upload/Analysis)
  - `editor.jsx` (EditorPage)
  - `site-templates.jsx` (SitePreview, YSLeePreview)
  - `template-thumbnail.jsx`
  - `image-block.jsx` (ImageInsertDialog, ImageLightbox, EmojiPicker)
  - `primitives.jsx` (EditableText, Toast, helpers)
  - `history.js` (useHistory hook)
  - `config.js` (TEMPLATES, BLOCK_LIBRARY, DEFAULT_EDITOR_DATA)
  - `App.jsx` (state machine: landing → templates → upload → analysis → editor)
- ProjectDetail 재작성 — 헤더(커버/아이콘/제목/태그/기간/역할/desc) 유지
- BlockNote 통합용 신규 파일:
  - `block-editor.jsx` — BlockNote 래퍼 (현재 fallback 모드)
  - `data-migration.js` — 기존 `rows[]` → BlockNote `blocks[]` 변환
- 기존 디자인/CSS 전부 보존
- Vite production build (`npm run build`) 통과 — 정적 배포 가능

### ❌ 막힌 부분 — BlockNote 초기화 실패

BlockNote 에디터를 첫 마운트 할 때 ProseMirror에서 다음 에러로 크래시:

```
RangeError: Invalid array passed to renderSpec
  at renderSpec (prosemirror-model)
  at DOMSerializer.renderSpec
  at NodeViewDesc.create
  at new EditorView
```

#### 시도한 조합 (모두 실패)

| BlockNote | React | Mantine | 결과 |
|---|---|---|---|
| 0.51 | 19.2 | 8.3 | renderSpec 에러 |
| 0.51 | 18.3 | 8.3 | renderSpec 에러 |
| 0.31 | 19.2 | 7.17 | renderSpec 에러 |
| 0.27 | 18.3 | 7.17 | renderSpec 에러 |

#### 추가로 시도한 것들

- Vite optimizeDeps + dedupe로 prosemirror-model 단일화 → 효과 없음
- 우리 CSS 모두 제거하고 격리 테스트 → 같은 에러
- React StrictMode 제거 → 같은 에러
- Mantine 래퍼 없이 `@blocknote/react`만 사용 → `BlockNoteView` export 안 됨 (v0.27 react 패키지는 Mantine wrapper 필요)
- `prosemirror-model` 1.22.3으로 overrides → 다른 에러 (`isInGroup is not a function`)
- production build (`npm run build` + `preview`) → 같은 에러

#### 근본 원인 (추정)

`prosemirror-model@1.25.6`의 `renderSpec` 함수가 BlockNote가 사용하는 `{dom: ElementNode, contentDOM: ElementNode}` 형식의 노드 spec을 처리하지 못합니다(`dom.nodeType === 3` (텍스트 노드)일 때만 받음). ProseMirror 측의 알려진 API 변화 또는 BlockNote 측의 노드뷰 등록 문제로 보입니다.

특정 환경 요인 가능성: 프로젝트 경로에 한국어가 포함됨 (`C:\Users\wjstn\OneDrive\바탕 화면\새 폴더\CVcraft-v2`) — Windows + OneDrive + 한국어 경로 조합이 Vite의 deps 사전 번들링에 영향을 줄 수 있음.

#### 현재 동작

BlockNote가 크래시하더라도 앱 전체가 깨지지 않도록 `block-editor.jsx`에 fallback을 넣어두었습니다:
- 프로젝트 상세 페이지를 열면 BlockNote 대신 일반 textarea가 뜨고
- 텍스트 편집은 가능하지만 슬래시 메뉴 / 드래그 핸들 / 블록 변환은 못 씁니다
- 상단에 노란 안내 박스가 표시됩니다

## 다음 단계 — 선택지

### 옵션 A: 다른 에디터 라이브러리

- **Tiptap** + 직접 슬래시 메뉴 구성: 더 안정적, 더 가볍지만 노션 느낌은 직접 조립
- **Plate (Slate 기반)**: 모듈러, 학습 곡선 있음
- **novel.sh**: Tiptap 기반 노션 클론, 즉시 사용 가능, Next.js 위주이지만 Vite도 가능

### 옵션 B: 환경 변경

- 프로젝트를 영문 경로로 옮김 (예: `C:\dev\cvcraft-v2`) 후 BlockNote 재시도
- 또는 macOS / Linux 환경에서 검증

### 옵션 C: 기존 CVcraft로 복귀

`CVcraft/` 폴더의 자작 에디터 + 슬래시 메뉴 폴리시를 더 다듬어서 노션-비슷 수준에서 만족. 빌드 환경 도입 없이 `start.bat` (Python http.server)로 계속 사용.

### 옵션 D: BlockNote 디버깅 계속

- BlockNote GitHub 이슈 검색 / 등록: `Invalid array passed to renderSpec`
- TipTap NodeView 등록 코드 직접 디버깅

## 파일 구조

```
CVcraft-v2/
├── package.json
├── vite.config.js
├── index.html
├── start.bat
├── README.md (이 파일)
├── .qa/
│   ├── verify_e2e.py       # 전체 시나리오 자동화 검증
│   ├── verify_test.py      # BlockNote 격리 테스트
│   ├── verify_trace.py     # 풀 스택 트레이스 캡처
│   └── out/                # 검증 시 스크린샷 저장
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── screens.jsx, editor.jsx, site-templates.jsx, template-thumbnail.jsx
    ├── primitives.jsx, history.js, image-block.jsx, config.js
    ├── block-editor.jsx     # BlockNote wrapper (현재 fallback 모드)
    ├── data-migration.js    # rows[] → BlockNote blocks[]
    ├── project-detail.jsx   # 헤더 보존 + 본문 영역에 BlockEditor 사용
    ├── test-blocknote.jsx   # /?test=1 로 BlockNote 격리 테스트
    └── styles/
        ├── base.css, landing.css, editor.css, detail.css
```

## 검증 스크립트

```
python .qa/verify_e2e.py     # 전체 사용자 시나리오 + 콘솔 에러 수집
python .qa/verify_test.py    # BlockNote만 격리해서 띄움
python .qa/verify_trace.py   # 첫 에러의 전체 스택 트레이스 출력
```

스크린샷과 콘솔 로그는 `.qa/out/` 폴더에 저장됩니다.
