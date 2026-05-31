"""
Tiptap isolation mount test.

The dev server is assumed to already be running at http://localhost:5174.
We load ?test=1 (which renders TiptapIsolationTest from test-blocknote.jsx)
and verify the editor mounted without console errors.
"""
import sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:5174/?test=1'

console_msgs = []
page_errors = []


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        ctx = browser.new_context()
        page = ctx.new_page()

        page.on('console', lambda m: console_msgs.append((m.type, m.text)))
        page.on('pageerror', lambda e: page_errors.append(str(e)))

        try:
            page.goto(URL, wait_until='networkidle', timeout=30000)
        except Exception as e:
            print(f'NAVIGATION FAILED: {e}')
            browser.close()
            sys.exit(2)

        page.wait_for_timeout(1500)

        try:
            heading_visible = page.locator('text=Tiptap 마운트 검증').is_visible()
        except Exception:
            heading_visible = False

        pm_count = page.locator('.ProseMirror').count()
        pm_visible = pm_count > 0 and page.locator('.ProseMirror').first.is_visible()

        editor_html_snippet = ''
        if pm_count:
            try:
                editor_html_snippet = page.locator('.ProseMirror').first.inner_html()[:400]
            except Exception:
                pass

        errors = [m for m in console_msgs if m[0] == 'error']
        warnings = [m for m in console_msgs if m[0] == 'warning']

        print('=== HEADING VISIBLE ===', heading_visible)
        print('=== .ProseMirror COUNT ===', pm_count, 'visible:', pm_visible)
        print('=== EDITOR HTML SNIPPET ===')
        print(editor_html_snippet)
        print()
        print('=== CONSOLE ERRORS', f'({len(errors)})', '===')
        for t, msg in errors:
            print(f'  [{t}] {msg}')
        print()
        print('=== CONSOLE WARNINGS', f'({len(warnings)})', '===')
        for t, msg in warnings[:5]:
            print(f'  [{t}] {msg}')
        print()
        print('=== PAGE ERRORS', f'({len(page_errors)})', '===')
        for e in page_errors:
            print(f'  {e}')

        page.screenshot(path='C:/Users/wjstn/OneDrive/바탕 화면/새 폴더/CVcraft-v2/.qa/out/tiptap_isolation.png', full_page=True)

        browser.close()

        if errors or page_errors or not pm_visible:
            print('\nRESULT: FAIL')
            sys.exit(1)
        print('\nRESULT: PASS')


if __name__ == '__main__':
    main()
