"""Run tests/tests.js inside the real page in a headless Chrome or Edge."""
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import threading

ROOT = pathlib.Path(__file__).resolve().parent.parent
BROWSERS = [
    os.environ.get("BROWSER"),
    "google-chrome", "chromium", "chromium-browser", "msedge",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
]

browser = next((found for name in BROWSERS if name and (found := shutil.which(name))), None)
if not browser:
    sys.exit("No Chrome or Edge found. Set BROWSER to its path.")

page = (ROOT / "index.html").read_text(encoding="utf-8")
page = page.replace("<head>", f'<head>\n<base href="{ROOT.as_uri()}/">')
page = page.replace("</body>", '<script src="tests/tests.js" defer></script>\n</body>')

with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as temp:
    test_page = pathlib.Path(temp, "test.html")
    test_page.write_text(page, encoding="utf-8")
    flags = ["--headless=new", "--disable-gpu", f"--user-data-dir={temp}/profile",
             "--window-size=1200,800", "--enable-logging=stderr",
             "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"]
    if os.environ.get("CI"):
        flags.append("--no-sandbox")
    # Results arrive as console lines. Real time, because a fake camera stalls on virtual time.
    process = subprocess.Popen([browser, *flags, test_page.as_uri()], stdout=subprocess.DEVNULL,
                               stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="replace")
    watchdog = threading.Timer(90, process.kill)
    watchdog.start()
    results, done = [], False
    for line in process.stderr:
        found = re.search(r'CONSOLE.*?"((?:PASS|FAIL) .*?|DONE)", source', line)
        if not found:
            continue
        if found[1] == "DONE":
            done = True
            break
        results.append(found[1])
        print(found[1])
    watchdog.cancel()
    process.kill()
    process.wait()

if not done or any(line.startswith("FAIL") for line in results):
    sys.exit("Tests failed or did not finish.")
