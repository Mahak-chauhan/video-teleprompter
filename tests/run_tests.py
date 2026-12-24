"""Run tests/tests.js inside the real page in a headless Chrome or Edge."""
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile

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
             "--window-size=1200,800", "--virtual-time-budget=20000", "--dump-dom"]
    if os.environ.get("CI"):
        flags.append("--no-sandbox")
    output = subprocess.run([browser, *flags, test_page.as_uri()], capture_output=True,
                            text=True, encoding="utf-8", timeout=120).stdout

results = re.findall(r"^(?:<[^>]*>)*((?:PASS|FAIL) [^<\n]*)", output, re.M)
print("\n".join(results))
if "DONE" not in output or any(line.startswith("FAIL") for line in results):
    sys.exit("Tests failed or did not finish.")
