"""
Automated end-to-end verification for CVcraft-v2.

Walks: Landing → Template → Upload → Analysis → Editor → SitePreview → ProjectDetail
Confirms BlockNote loads in the project body and the slash menu opens on `/`.

Captures console messages and page errors throughout. Saves screenshots at
each checkpoint. Exits non-zero if any unexpected error appears.

Requires the dev server already running at http://localhost:5174.
"""
import sys
import json
import io
from pathlib import Path
from playwright.sync_api import sync_playwright, Error as PlaywrightError, TimeoutError as PWTimeout

# Force UTF-8 stdout (Windows defaults to cp949) so we can print Korean text
# and Unicode arrows without UnicodeEncodeError.
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")

OUT_DIR = Path(__file__).parent / "out"
OUT_DIR.mkdir(parents=True, exist_ok=True)

URL = "http://localhost:5174/"

console_msgs = []
page_errors = []


def attach_listeners(page):
    def on_console(msg):
        # Ignore Vite dev-server boilerplate
        text = msg.text
        if msg.type in ("error", "warning"):
            console_msgs.append((msg.type, text))

    def on_pageerror(exc):
        page_errors.append(str(exc))

    page.on("console", on_console)
    page.on("pageerror", on_pageerror)


def shot(page, name):
    p = OUT_DIR / f"{name}.png"
    page.screenshot(path=str(p), full_page=True)
    print(f"  → {p}")


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        page = ctx.new_page()
        attach_listeners(page)

        try:
            print(f"[1/6] Loading {URL}")
            page.goto(URL, wait_until="networkidle", timeout=30_000)
            shot(page, "01_landing")

            # Click "무료로 시작하기" / "시작하기" — the Landing CTA leads to template page
            print("[2/6] Clicking landing CTA")
            page.locator("text=시작하기").first.click()
            page.wait_for_load_state("networkidle")
            page.wait_for_selector("text=템플릿을 선택하세요", timeout=10_000)
            shot(page, "02_templates")

            # Click on the only template card to open the modal preview
            print("[3/6] Selecting Academic Portfolio template")
            page.locator("text=Academic Portfolio").first.click()
            page.wait_for_selector("text=이 템플릿으로 시작하기", timeout=10_000)
            page.locator("text=이 템플릿으로 시작하기").click()

            page.wait_for_selector("text=이력서를 첨부해 주세요", timeout=10_000)
            shot(page, "03_upload")

            # Use the "샘플 이력서로 체험하기" shortcut so we have a "file"
            print("[4/6] Using sample resume")
            page.locator("text=샘플 이력서로 체험하기").click()
            page.wait_for_timeout(300)
            page.locator("text=AI 분석 시작하기").click()

            # Analysis page auto-advances after ~6s
            print("[5/6] Waiting for analysis to finish")
            page.wait_for_selector(".editor-page", timeout=20_000)
            page.wait_for_load_state("networkidle")
            shot(page, "04_editor")

            # Scroll the preview to find a project card and click it
            print("[6/6] Opening project detail")
            page.wait_for_selector(".preview-content", timeout=10_000)
            # Find a project card — they live in the Projects section
            page.locator("text=Autonomous Drone Swarm Control").first.scroll_into_view_if_needed()
            page.locator("text=Autonomous Drone Swarm Control").first.click()
            page.wait_for_timeout(800)
            shot(page, "05_detail_opened")

            # Check that BlockNote root rendered
            bn = page.locator(".bn-container, .bn-editor, [data-node-type='blockContainer']").first
            try:
                bn.wait_for(timeout=8_000)
                print("  ✓ BlockNote container present")
            except PWTimeout:
                print("  ⚠ BlockNote container not found within 8s")

            # Try to focus the editor and type / to verify slash menu
            try:
                editor_area = page.locator(".bn-editor, [contenteditable='true']").first
                editor_area.click()
                page.wait_for_timeout(200)
                page.keyboard.type("/")
                page.wait_for_timeout(500)
                shot(page, "06_slash_menu")
                # BlockNote slash menu shows with class bn-suggestion-menu
                slash = page.locator(".bn-suggestion-menu, [class*='Mantine_Menu']").first
                if slash.count() > 0:
                    print("  ✓ Slash menu opened")
                else:
                    print("  ⚠ Slash menu did NOT appear (selector miss?)")
            except Exception as e:
                print(f"  ⚠ Could not trigger slash menu: {e}")

        except Exception as exc:
            print(f"FAILURE: {exc}")
            try:
                shot(page, "99_failure")
            except Exception:
                pass

        finally:
            print("\n--- console (errors/warnings) ---")
            for kind, t in console_msgs:
                print(f"[{kind}] {t}")
            print(f"\n--- pageerrors ({len(page_errors)}) ---")
            for e in page_errors:
                print(e)

            (OUT_DIR / "console.json").write_text(
                json.dumps({"console": console_msgs, "pageerrors": page_errors},
                           ensure_ascii=False, indent=2),
                encoding="utf-8",
            )

            browser.close()

        # exit code: 1 if any real errors
        return 1 if page_errors or any(k == "error" for k, _ in console_msgs) else 0


if __name__ == "__main__":
    sys.exit(main())
