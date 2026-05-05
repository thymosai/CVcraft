# CVcraft — 모듈식 포트폴리오 빌더

원본의 단일 HTML(3,293줄)을 4개의 CSS와 12개의 JSX로 분리하고, 상세 페이지 편집기를 Google Docs/Notion 수준으로 고도화한 버전입니다.

## 빠른 실행

`<script type="text/babel" src="...">` 방식이라 **로컬 서버**가 필요합니다 (file:// 직접 열기는 브라우저가 차단).

### 가장 쉬운 방법 — start.bat 더블클릭 (Windows)

`start.bat`을 실행하면 자동으로 Python / Node / PowerShell 중 사용 가능한 것을 찾아 8080 포트로 서버를 띄웁니다.

브라우저에서 http://localhost:8080 으로 접속.

### 수동 실행

```bash
# Python 3
python -m http.server 8080

# Node (npx 자동 설치)
npx --yes serve -l 8080 .

# PowerShell (외부 의존성 없음)
powershell -ExecutionPolicy Bypass -File .\start.ps1
```

## 폴더 구조

```
CVcraft/
├── index.html              # 진입점 — CSS/JSX를 순서대로 로드
├── start.bat               # Windows 자동 서버
├── start.ps1               # 순수 PowerShell HTTP 서버
├── start.sh                # macOS/Linux
├── styles/
│   ├── base.css            # 리셋, CSS 변수, 버튼, 스크롤바
│   ├── landing.css         # 랜딩/템플릿/업로드/분석 화면
│   ├── editor.css          # 에디터 상단바, 사이드바, 미리보기 chrome
│   └── detail.css          # 프로젝트 상세 편집기 + 슬래시 메뉴 + 인라인 툴바
└── scripts/
    ├── 00-config.jsx       # TEMPLATES, ANALYSIS_STEPS, BLOCK_LIBRARY, 기본 데이터
    ├── 01-primitives.jsx   # EditableText, RichEditableText, hexToHsl 등
    ├── 02-history.jsx      # useHistory — undo/redo 스택 훅
    ├── 03-block-toolbars.jsx  # SlashMenu, FormatToolbar, BlockMenu, InsertLine
    ├── 04-image-block.jsx  # ImageInsertDialog, ImageCropModal, ImageLightbox, FloatingImageToolbar
    ├── 05-block-renderer.jsx  # 블록별 렌더러 (heading/text/image/list/quote/divider)
    ├── 06-project-detail.jsx  # ProjectDetail — 12-column row grid 편집기
    ├── 07-template-thumbnail.jsx
    ├── 08-site-templates.jsx  # YSLeePreview + SitePreview
    ├── 09-screens.jsx      # LandingPage, TemplatePage, UploadPage, AnalysisPage
    ├── 10-editor.jsx       # EditorPage — 사이드바 + 라이브 미리보기
    └── 99-app.jsx          # 라우터 + ReactDOM render
```

`<script type="text/babel">`는 Babel-standalone이 페이지 로드 시 컴파일해 전역 스코프에서 순서대로 실행합니다. 따라서 `02-history.jsx`에서 정의한 `useHistory`를 `06-project-detail.jsx`에서 그냥 호출할 수 있습니다.

## 새로 추가/고도화한 기능

### 이미지 블록 (요청하신 것)

- **자동 채움** — 이미지 블록은 기본 16:9 비율을 가지며, 이미지 업로드 시 즉시 카드 크기에 `object-fit: cover`로 채워집니다. (이전: 자연 비율로 들어와서 카드 비율이 깨짐)
- **단일 이미지에서도 드래그로 높이 조절** — 이미지 하단 가운데 핸들을 드래그하면 가로폭은 그대로 두고 높이만 줄어들거나 늘어납니다. (이전: 단일 블록은 ResizeHandles 자체가 표시되지 않아 마우스 조절 불가)
- **빠른 비율 프리셋** — 16:9 / 4:3 / 1:1 / 자유 (커스텀 드래그값) 토글이 부동 툴바에 추가됨.

### 상세 페이지 편집 — Google Docs급

- **슬래시 메뉴** — 빈 텍스트 블록에서 `/`를 입력하면 블록 삽입 메뉴가 뜸. ↑↓ 화살표 + Enter, 또는 검색어 타이핑.
- **인라인 서식 툴바** — 텍스트를 드래그 선택하면 위에 B / I / U / 취소선 / 링크 툴바가 떠서 클릭 한 번에 적용.
- **블록 핸들 + 컨텍스트 메뉴** — 블록 좌측에 ⋮⋮ 핸들. 클릭하면 복제 / 삭제 / 위로 / 아래로 / 타입 변경 메뉴.
- **+ 삽입 라인** — 행 사이를 호버하면 가로선 + `+` 버튼이 나타남. 클릭하면 그 자리에 새 블록.
- **Undo / Redo** — `Ctrl+Z` / `Ctrl+Shift+Z` (또는 `Ctrl+Y`). 텍스트 입력은 1초 디바운스되어 한 번에 묶임.
- **키보드 단축키**
  - `Ctrl+D` 선택 블록 복제
  - `Ctrl+Shift+↑/↓` 블록 위/아래로 이동
  - `Backspace` (블록 선택 + 빈 상태) 블록 삭제
  - `Esc` 선택 해제

### 코드 품질

- 단일 3293줄 → 의미 단위 12개 모듈로 분리
- 각 파일 평균 200~400줄, 한 가지 책임만 짐
- CSS도 화면별로 분리 (base / landing / editor / detail)
- 빌드 도구 0개 — 그대로 수정하고 새로고침이면 끝

## 알려진 제약

- **로컬 서버 필요** — `<script type="text/babel" src="...">`는 fetch 기반이라 file:// 프로토콜에서 차단됨. start.bat 사용.
- **Babel-standalone 컴파일 시간** — 첫 로드 1~2초 정도 컴파일 시간이 보임 (CDN 캐시 후엔 빠름). 프로덕션에선 Vite로 빌드하는 게 정석이지만, 이 단계에선 빌드 0이 더 편함.
