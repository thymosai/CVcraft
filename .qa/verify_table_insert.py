"""Verify that the slash menu '표' (table) item actually inserts a table."""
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


def click(page, text):
    try:
        loc = page.locator(f'text={text}').first
        if loc.count() and loc.is_visible():
            loc.click()
            return True
    except Exception:
        pass
    return False


def click_first_card(page):
    for sel in ['[data-template]', '.template-card', '.cv-template-card']:
        try:
            loc = page.locator(sel).first
            if loc.count() and loc.is_visible():
                loc.click(); return True
        except Exception: pass
    try:
        page.get_by_role('button').filter(has_text='Academic').first.click()
        return True
    except Exception:
        return False


def open_first_project(page):
    try:
        page.mouse.wheel(0, 600); page.wait_for_timeout(200)
        page.mouse.wheel(0, 800); page.wait_for_timeout(200)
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


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        ctx = browser.new_context(viewport={'width': 1400, 'height': 1000})
        page = ctx.new_page()

        page.on('console',   lambda m: (console_msgs.append((m.type, m.text)), print('  [browser]', m.text[:1500].replace('\n', ' | ')) if 'TABLE_CMD_SRC' in m.text else None))
        page.on('pageerror', lambda e: page_errors.append(str(e)))

        page.goto(URL, wait_until='networkidle', timeout=30000)
        page.wait_for_timeout(500)

        click(page, '시작하기'); page.wait_for_timeout(400)
        click(page, 'Academic Portfolio') or click_first_card(page)
        page.wait_for_timeout(400)
        click(page, '이 템플릿으로 시작하기'); page.wait_for_timeout(400)
        click(page, '샘플 이력서로 체험하기'); page.wait_for_timeout(200)
        click(page, 'AI 분석 시작하기');         page.wait_for_timeout(300)

        try:
            page.wait_for_selector('text=디자인', timeout=15000)
        except Exception:
            pass
        page.wait_for_timeout(600)

        opened = open_first_project(page)
        page.wait_for_timeout(1000)
        page.screenshot(path=f'{OUT}/tbl_01_detail_open.png', full_page=True)

        pm = page.locator('.cv-tt-prosemirror')
        pm_count = pm.count()
        pm_vis   = pm_count and pm.first.is_visible()
        print('=== detail opened / prosemirror visible ===', opened, '/', pm_vis)
        if not pm_vis:
            print('RESULT: editor not mounted')
            browser.close(); sys.exit(1)

        # Count tables already present (the sample may have one).
        initial_table_count = pm.first.locator('table').count()
        print('=== initial table count ===', initial_table_count)

        # Focus the editor directly via the editor view. The pageX/Y click
        # path is unreliable in our test (modal close handler interferes), so
        # use page.evaluate to call the underlying Tiptap commands. We grab
        # the editor instance by walking the React fiber attached to the
        # ProseMirror element. This avoids modal interaction entirely.
        # ProseMirror's view is attached to el.pmViewDesc.spec.editor? Tiptap
        # docs say: editor view is at el.editor? Actually @tiptap/pm exposes
        # view on the DOM via `el.pmViewDesc`. Easiest: walk DOM keys for
        # ProseMirror's view.
        editor_found = pm.first.evaluate(
            """el => {
              // Tiptap stores the editor on the ProseMirror element itself.
              if (el.editor && el.editor.chain) {
                window.__cvEditor = el.editor;
                return 'on el.editor';
              }
              // Fallback: walk fiber up
              const fiberKey = Object.keys(el).find(k => k.startsWith('__reactFiber'));
              if (!fiberKey) return 'no fiber key';
              let f = el[fiberKey];
              while (f) {
                if (f.memoizedProps && f.memoizedProps.editor && f.memoizedProps.editor.chain) {
                  window.__cvEditor = f.memoizedProps.editor;
                  return 'via fiber';
                }
                f = f.return;
              }
              return 'not found';
            }"""
        )
        print('=== editor handle found ===', editor_found)

        # Count tables before via DOM (already done as initial_table_count).
        # Import the actual slash items module via Vite's dev server so we
        # exercise the production code path. The slash item's `command` does
        # the full chain — we just need to provide a real `range` for the
        # text we want to "type", then call its command.
        # Sanity-check that insertTable exists on the editor.
        has_insert = page.evaluate("() => typeof (window.__cvEditor && window.__cvEditor.commands && window.__cvEditor.commands.insertTable) === 'function'")
        print('=== editor.commands.insertTable is function ===', has_insert)
        # List loaded extensions
        exts = page.evaluate("() => window.__cvEditor && window.__cvEditor.extensionManager && window.__cvEditor.extensionManager.extensions.map(e => e.name)")
        print('=== loaded extensions ===', exts)
        # Schema nodes
        nodes = page.evaluate("() => Object.keys(window.__cvEditor && window.__cvEditor.schema && window.__cvEditor.schema.nodes || {})")
        print('=== schema nodes ===', nodes)

        # Sanity-check the filter logic too: searching for '표' should return
        # the table item.
        filter_check = page.evaluate(
            """async () => {
              const mod = await import('/src/editor/slash-command/items.jsx?t=' + Date.now());
              const items = mod.suggestionItems || [];
              const q = '표';
              const filtered = items.filter(item => {
                const hay = (item.title + ' ' + (item.searchTerms || []).join(' ')).toLowerCase();
                return hay.includes(q.toLowerCase());
              });
              return { count: filtered.length, titles: filtered.map(x => x.title) };
            }"""
        )
        print('=== filter("표") ===', filter_check)

        if page.evaluate("() => !!window.__cvEditor"):
            ok = page.evaluate(
                """async () => {
                  const editor = window.__cvEditor;
                  if (!editor) return { ok: false, reason: 'no editor' };
                  let mod;
                  try {
                    // Cache-bust so HMR-served module isn't stale.
                    mod = await import('/src/editor/slash-command/items.jsx?t=' + Date.now());
                  } catch (e) {
                    return { ok: false, reason: 'import failed: ' + e.message };
                  }
                  const items = mod.suggestionItems || [];
                  const tableItem = items.find(i => i.title === '표');
                  if (!tableItem) return { ok: false, reason: 'no table item' };
                  console.log('TABLE_CMD_SRC>>>' + tableItem.command.toString().replace(/\\n/g, ' | ').slice(0, 800) + '<<<');

                  const results = {};

                  // Scenario A: doc starts as a single empty paragraph and
                  // user types '/표' into it. After deleteRange, that single
                  // paragraph is empty — under the OLD (buggy) code, the
                  // chained `.command` would try to delete the doc's only
                  // block, violating the `block+` schema and throwing.
                  try {
                    editor.commands.setContent({ type: 'doc', content: [{ type: 'paragraph' }] });
                    editor.commands.focus('end');
                    editor.commands.insertContent('/표');
                    const range = { from: 1, to: 3 };
                    let threw = null;
                    try { tableItem.command({ editor, range }); }
                    catch (e2) { threw = String(e2); }
                    const html = editor.getHTML();
                    results.singleEmpty = { hasTable: /<table/.test(html), threw, htmlSnip: html.slice(0, 200) };
                  } catch (e) {
                    results.singleEmpty = { error: String(e) };
                  }

                  // Scenario B: doc has text in a previous paragraph and an
                  // empty trailing paragraph where the user typed '/표'.
                  try {
                    editor.commands.setContent({
                      type: 'doc',
                      content: [
                        { type: 'paragraph', content: [{ type: 'text', text: 'hello' }] },
                        { type: 'paragraph' },
                      ],
                    });
                    editor.commands.focus('end');
                    editor.commands.insertContent('/표');
                    // <p>hello</p>=size 7, <p>/표</p>=size 4. '/표' at pos 8..10.
                    const range = { from: 8, to: 10 };
                    let threw = null;
                    try { tableItem.command({ editor, range }); }
                    catch (e2) { threw = String(e2); }
                    const html = editor.getHTML();
                    results.trailingEmpty = { hasTable: /<table/.test(html), threw, htmlSnip: html.slice(0, 200) };
                  } catch (e) {
                    results.trailingEmpty = { error: String(e) };
                  }

                  return { ok: true, results };
                }"""
            )
            print('=== direct insertTable result ===')
            print('  singleEmpty   :', (ok or {}).get('results', {}).get('singleEmpty'))
            print('  trailingEmpty :', (ok or {}).get('results', {}).get('trailingEmpty'))

        slash_open_after_slash = page.locator('.cv-slash-popup').count() > 0
        print('=== slash popup open after / ===', slash_open_after_slash)
        page.screenshot(path=f'{OUT}/tbl_02a_after_slash.png', full_page=True)

        slash_open = page.locator('.cv-slash-popup').count() > 0
        print('=== slash popup open after /table ===', slash_open)
        page.screenshot(path=f'{OUT}/tbl_02_slash_open.png', full_page=True)

        # Press Enter to select the highlighted item.
        page.keyboard.press('Enter')
        page.wait_for_timeout(500)
        page.screenshot(path=f'{OUT}/tbl_03_after_enter.png', full_page=True)

        final_table_count = pm.first.locator('table').count()
        new_tables = final_table_count - initial_table_count
        print('=== final table count ===', final_table_count, ' (new:', new_tables, ')')

        def is_noise(msg):
            return 'Expected static flag was missing' in msg \
                or 'Please notify the React team' in msg
        errs = [m for m in console_msgs if m[0] == 'error' and not is_noise(m[1])]
        print(f'=== CONSOLE ERRORS ({len(errs)}) ===')
        for t, msg in errs: print(f'  [{t}] {msg}')
        print(f'=== PAGE ERRORS ({len(page_errors)}) ===')
        for e in page_errors: print(f'  {e}')

        browser.close()

        if errs or page_errors:
            print('\nRESULT: ERRORS'); sys.exit(1)
        # Pass if BOTH scenarios produced a table without throwing.
        scen = (ok or {}).get('results', {})
        bad = []
        for name in ('singleEmpty', 'trailingEmpty'):
            r = scen.get(name) or {}
            if not r.get('hasTable'):
                bad.append(f'{name} did not insert table (threw={r.get("threw")})')
        if bad:
            print('\nRESULT: FAIL —', '; '.join(bad)); sys.exit(1)
        print('\nRESULT: PASS')


if __name__ == '__main__':
    main()
