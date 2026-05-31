"""Trace BlockNote init error with full stacks."""
import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    page = b.new_page()

    page.on("pageerror", lambda exc: print(f"\n=== PAGE ERROR ===\n{exc}\n{exc.stack if hasattr(exc, 'stack') else ''}\n"))
    page.on("console", lambda m: print(f"[{m.type:7}] {m.text[:400]}") if m.type in ('error','warning') else None)

    try:
        page.goto("http://localhost:5174/?test=1", wait_until="load", timeout=15_000)
    except Exception as e:
        print(f"Goto failed: {e}")
    page.wait_for_timeout(2000)

    # Try evaluating JS to dump any errored state
    try:
        result = page.evaluate("""
          () => {
            const el = document.querySelector('.bn-editor, [contenteditable]');
            return {
              hasEditor: !!el,
              bodyText: document.body.innerText.slice(0, 200),
              html: document.body.innerHTML.slice(0, 400),
            };
          }
        """)
        print("\n=== PAGE STATE ===")
        print(result)
    except Exception as e:
        print(f"eval failed: {e}")

    b.close()
