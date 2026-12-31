import os
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

ext = Path(__file__).resolve().parent / "extension"
with TemporaryDirectory() as profile, sync_playwright() as pw:
    ctx = pw.chromium.launch_persistent_context(profile, channel="chromium", executable_path=os.getenv("CFT_BIN"), headless=True,
        args=[f"--disable-extensions-except={ext}", f"--load-extension={ext}"])
    try:
        worker = next(iter(ctx.service_workers), None) or ctx.wait_for_event("serviceworker")
        page = ctx.new_page()
        ctx.set_offline(True)
        page.goto(worker.url.rsplit("/", 1)[0] + "/index.html")
        page.wait_for_selector("h1")
        assert page.evaluate("chrome.runtime.getManifest().manifest_version") == 3
        page.locator('aside [data-id="3"]').click()
        page.locator('[data-a="incoming"]').click()
        page.fill('[name=title]', "Kiểm thử lưu cục bộ")
        page.locator('[data-a=save]').click()
        page.wait_for_selector("dialog[open]", state="hidden")
        page.reload()
        page.get_by_text("Kiểm thử lưu cục bộ", exact=True).first.wait_for()
        print("MV3 offline persistence OK", ctx.browser.version if ctx.browser else worker.url)
    finally:
        ctx.close()
