"""End-to-end check for the Notion-style Tiptap editor in CVcraft-v2."""
import sys
import os
os.environ.setdefault('PYTHONIOENCODING', 'utf-8')
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

from playwright.sync_api import sync_playwright

URL = 'http://localhost:5174/'
OUT = 'C:/Users/wjstn/OneDrive/바탕 화면/새 폴더/CVcraft-v2/.qa/out'

console_msgs = []
page_errors  = []


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        ctx = browser.new_context(viewport={'width': 1400, 'height': 1000})
        page = ctx.new_page()

        page.on('console',   lambda m: console_msgs.append((m.type, m.text)))
        page.on('pageerror', lambda e: page_errors.append(str(e)))

        page.goto(URL, wait_until='networkidle', timeout=30000)
        page.wait_for_timeout(500)

        # Landing → start
        click(page, '시작하기'); page.wait_for_timeout(400)
        # Templates → preview Academic Portfolio
        click(page, 'Academic Portfolio') or click_first_card(page)
        page.wait_for_timeout(400)
        # Preview modal → "이 템플릿으로 시작하기 →"
        click(page, '이 템플릿으로 시작하기')
        page.wait_for_timeout(400)
        # Upload page → use sample
        click(page, '샘플 이력서로 체험하기'); page.wait_for_timeout(200)
        click(page, 'AI 분석 시작하기');         page.wait_for_timeout(300)

        # Analysis auto-progresses — wait for editor page to show its left tab.
        try:
            page.wait_for_selector('text=디자인', timeout=15000)
        except Exception:
            pass
        page.wait_for_timeout(600)
        page.screenshot(path=f'{OUT}/01_after_analysis.png', full_page=True)

        # Editor page — look for a project card. The sample data has cards
        # with titles inside the editor section. Strategy: click the first
        # element in the page that looks like a project card.
        opened = open_first_project(page)
        page.wait_for_timeout(1000)
        page.screenshot(path=f'{OUT}/02_detail_open.png', full_page=True)

        # Body editor checks
        pm        = page.locator('.cv-tt-prosemirror')
        pm_count  = pm.count()
        pm_vis    = pm_count and pm.first.is_visible()
        # Trigger a real mousemove inside the editor so the BlockHandle's
        # listener fires. `locator.hover()` alone often doesn't dispatch a
        # mousemove on the inner ProseMirror DOM in chromium-headless.
        try:
            if pm_vis:
                box = pm.first.bounding_box()
                if box:
                    cx = box['x'] + box['width'] * 0.6
                    cy = box['y'] + 32
                    page.mouse.move(cx - 80, cy + 8, steps=4)
                    page.mouse.move(cx, cy, steps=8)
                    page.wait_for_timeout(350)
        except Exception as e:
            print('hover sim failed:', e)
        drag      = page.locator('.cv-tt-block-gutter').count()
        page.screenshot(path=f'{OUT}/04_block_gutter.png', full_page=True)
        fallback  = page.locator('text=BlockNote 에디터를 불러오지 못했습니다').count()

        # First, type some text into the empty editor so we have a word to
        # double-click. Without text the bubble menu has nothing to anchor to.
        bubble_after_dblclick = False
        try:
            target = page.locator('.cv-tt-prosemirror p').first
            if target.count():
                target.click(force=True)
                page.wait_for_timeout(120)
                page.keyboard.type('BoldTest', delay=20)
                page.wait_for_timeout(200)
                # Now double-click on the typed word
                page.locator('.cv-tt-prosemirror').first.dblclick()
                page.wait_for_timeout(400)
                bubble_after_dblclick = page.locator('.cv-tt-bubble').count() > 0
                page.screenshot(path=f'{OUT}/05_bubble_after_dblclick.png', full_page=True)
                page.keyboard.press('Escape')
                page.mouse.click(100, 100)
                page.wait_for_timeout(150)
        except Exception as e:
            print('dblclick sim failed:', e)

        # Gutter persistence check — hover the block, then move into the
        # gutter; the buttons should still be there after a brief pause.
        gutter_clickable = False
        try:
            box = pm.first.bounding_box()
            if box:
                page.mouse.move(box['x'] + box['width']*0.6, box['y'] + 32, steps=4)
                page.wait_for_timeout(150)
                gutter = page.locator('.cv-tt-block-gutter').first
                if gutter.count():
                    gb = gutter.bounding_box()
                    if gb:
                        # Move into the + button center, then wait > old hide delay
                        page.mouse.move(gb['x'] + 9, gb['y'] + 11, steps=6)
                        page.wait_for_timeout(500)
                        gutter_clickable = page.locator('.cv-tt-block-gutter').first.is_visible()
        except Exception as e:
            print('gutter persist check failed:', e)

        # Try slash menu — click into the empty paragraph and type "/"
        slash_opened = False
        if pm_vis:
            try:
                # Focus by clicking inside the editor's empty paragraph
                empty_p = pm.first.locator('p').first
                if empty_p.count():
                    empty_p.click(force=True)
                else:
                    pm.first.click(force=True)
                page.wait_for_timeout(120)
                page.keyboard.press('End')
                page.wait_for_timeout(80)
                page.keyboard.type('/', delay=80)
                page.wait_for_timeout(600)
                slash_opened = page.locator('.cv-slash-popup').count() > 0
                page.screenshot(path=f'{OUT}/03_slash_menu.png', full_page=True)
                page.keyboard.press('Escape')
            except Exception as e:
                print('slash open failed:', e)

        print('=== OPENED DETAIL    ===', opened)
        print('=== .cv-tt-prosemirror count / visible ===', pm_count, '/', pm_vis)
        print('=== block gutter count (on hover) ===', drag)
        print('=== bubble menu after dblclick ===', bubble_after_dblclick)
        print('=== gutter stays visible after entering it ===', gutter_clickable)
        print('=== slash menu opened ===', slash_opened)
        print('=== fallback textarea ===', fallback)

        # Filter out a known harmless React dev-mode warning emitted via
        # console.error by Tiptap+React 18 combos.
        def is_react_dev_noise(msg):
            return 'Expected static flag was missing' in msg \
                or 'Please notify the React team' in msg
        errs = [m for m in console_msgs if m[0] == 'error' and not is_react_dev_noise(m[1])]
        print(f'=== CONSOLE ERRORS ({len(errs)}) ===')
        for t, msg in errs: print(f'  [{t}] {msg}')
        print(f'=== PAGE ERRORS ({len(page_errors)}) ===')
        for e in page_errors: print(f'  {e}')

        browser.close()

        if errs or page_errors:
            print('\nRESULT: ERRORS')
            sys.exit(1)
        if not pm_vis:
            print('\nRESULT: editor not mounted')
            sys.exit(1)
        if not slash_opened:
            print('\nRESULT: editor mounted but slash menu did not open')
            sys.exit(1)
        print('\nRESULT: PASS')


def click(page, text):
    # Substring match (no quotes) handles labels with trailing arrows etc.
    try:
        loc = page.locator(f'text={text}').first
        if loc.count() and loc.is_visible():
            loc.click()
            return True
    except Exception:
        pass
    return False


def click_first_card(page):
    # First template card on the templates page
    for sel in ['[data-template]', '.template-card', '.cv-template-card']:
        try:
            loc = page.locator(sel).first
            if loc.count() and loc.is_visible():
                loc.click(); return True
        except Exception: pass
    # Fallback: click anything with role=button matching 'Academic'
    try:
        page.get_by_role('button').filter(has_text='Academic').first.click()
        return True
    except Exception:
        return False


def open_first_project(page):
    # Scroll the right-side preview pane to make sure the Projects section is
    # in view. Sample projects in the Academic template have known period
    # strings; clicking the period (a non-contenteditable div) reliably
    # triggers the card's onClick handler.
    try:
        page.mouse.wheel(0, 600)
        page.wait_for_timeout(200)
        page.mouse.wheel(0, 800)
        page.wait_for_timeout(200)
    except Exception:
        pass

    period_targets = ['2024.01 - 2024.06', '2023.09 - 2023.12']
    for t in period_targets:
        try:
            loc = page.locator(f'text={t}').first
            if loc.count():
                loc.scroll_into_view_if_needed()
                loc.click()
                return True
        except Exception:
            continue
    return False


if __name__ == '__main__':
    main()
