"""Quick BlockNote isolation test."""
import sys, io, json
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

OUT = Path(__file__).parent / "out"
OUT.mkdir(exist_ok=True)

errs = []
warns = []

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    page = b.new_page(viewport={"width": 1200, "height": 800})

    page.on("console", lambda m: (errs if m.type == "error" else warns if m.type == "warning" else None) and (errs if m.type == "error" else warns).append(m.text))
    page.on("pageerror", lambda exc: errs.append(f"PAGEERROR: {exc}"))

    page.goto("http://localhost:5174/?test=1", wait_until="networkidle", timeout=20_000)
    page.wait_for_timeout(1500)
    page.screenshot(path=str(OUT / "test_blocknote.png"), full_page=True)

    bn = page.locator(".bn-editor, [contenteditable='true']").count()
    print(f"editor elements found: {bn}")

    try:
        ed = page.locator(".bn-editor, [contenteditable='true']").first
        ed.click()
        page.wait_for_timeout(200)
        page.keyboard.type("hello")
        page.wait_for_timeout(200)
        page.keyboard.type("/")
        page.wait_for_timeout(400)
        page.screenshot(path=str(OUT / "test_slash.png"), full_page=True)
        slash_count = page.locator(".bn-suggestion-menu, [class*='slash']").count()
        print(f"slash menu elements: {slash_count}")
    except Exception as e:
        print(f"interact failed: {e}")

    print("\n--- ERRORS ---")
    for e in errs: print(e)
    print("\n--- WARNINGS ---")
    for w in warns[:5]: print(w)

    b.close()
