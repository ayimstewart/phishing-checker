"""Record controlled browser checks and, optionally, read-only public page observations."""

import argparse
import json
import sys
import threading
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

from playwright.sync_api import Error, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
EXTENSION = ROOT / "extension"
LAB = "http://127.0.0.1:8765"
PUBLIC_PAGES = {
    "GitHub": "https://github.com/login",
    "WordPress.org": "https://login.wordpress.org/",
    "PyPI": "https://pypi.org/account/login/",
    "phpBB": "https://www.phpbb.com/community/ucp.php?mode=login",
}

sys.path.insert(0, str(ROOT / "lab"))
from server import LabHandler, ThreadingHTTPServer


def run_lab(browser):
    browser.route("**/*", lambda route: (
        route.continue_() if route.request.url.startswith(LAB + "/") else route.abort()
    ))
    page = browser.pages[0]
    page.set_default_timeout(6000)
    requests = []
    page.on("request", lambda request: requests.append(request))
    warning = page.locator("phishing-form-warning dialog[open]")
    page.goto(LAB + "/")
    form = read_forms(page)[0]
    assert set(form["destinationOrigins"]) == {LAB, "http://localhost:8765"}
    assert any("lookalike redirect host" in warning for warning in form["warnings"])
    cases = [
        ("Normal same-origin form", "/", "Normal submission", ""),
        ("Different-origin destination", "/", "Different-origin destination", "another origin"),
        ("Lookalike in form URL", "/", "Lookalike redirect hint", "lookalike redirect host"),
        ("Lookalike in page URL", "/?next=https%3A%2F%2Fpaypa1.example%2F", "Normal submission", "lookalike redirect host"),
        ("Two HTTP redirects", "/start", "Normal submission", "multiple redirects"),
        ("Relative redirect hint", "/?next=%2Fdone", "Normal submission", ""),
        ("Direct lookalike destination", "/", "Normal submission", "lookalike hostname"),
    ]
    observations = []
    for label, path, button, reason in cases:
        page.goto(LAB + path)
        page.get_by_label("Practice password").fill("demo-only")
        if label == "Direct lookalike destination":
            page.locator("form").evaluate("form => form.action = 'https://paypa1.example/'")
        requests.clear()
        page.get_by_role("button", name=button).click()
        page.wait_for_load_state()
        blocked = warning.count() == 1
        posts = [request for request in requests if request.method == "POST"]
        if reason:
            passed = blocked and reason in warning.inner_text() and not posts
        else:
            passed = not blocked and len(posts) == 1 and not posts[0].post_data and (
                page.locator("body").inner_text() == "Demo submission reached the local server."
            )
        observations.append({
            "case": label, "expected": "blocked" if reason else "allowed",
            "observed": "blocked" if blocked else "allowed" if posts else "unknown",
            "posts": len(posts), "passed": passed,
        })
    return observations


def read_forms(page):
    rules = (EXTENSION / "rules.js").read_text(encoding="ascii")
    return page.evaluate(f"() => {{ {rules}; return phishingFormRules.inspectPage(); }}")


def observe_public_pages(chromium):
    observations = []
    browser = chromium.launch(channel="chromium")
    try:
        for name, url in PUBLIC_PAGES.items():
            with browser.new_context(service_workers="block") as context:
                context.route("**/*", lambda route: (
                    route.continue_() if route.request.method in {"GET", "HEAD"} else route.abort()
                ))
                page = context.new_page()
                row = {"site": name, "url": url, "status": None, "forms": [], "observed": False}
                try:
                    response = page.goto(url, wait_until="domcontentloaded", timeout=15000)
                    row["status"] = response.status
                    if response.ok and urlsplit(page.url).hostname == urlsplit(url).hostname:
                        row["forms"] = read_forms(page)
                        row["observed"] = True
                except Error:
                    pass
                observations.append(row)
    finally:
        browser.close()
    return observations


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="Observe the listed public login pages with GET/HEAD only.")
    parser.add_argument("--date", required=True, help="Observation date in YYYY-MM-DD format.")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        with TemporaryDirectory() as profile, ThreadingHTTPServer(("127.0.0.1", 8765), LabHandler) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                with playwright.chromium.launch_persistent_context(
                    profile, channel="chromium", headless=True,
                    args=[f"--disable-extensions-except={EXTENSION}", f"--load-extension={EXTENSION}"],
                ) as browser:
                    lab = run_lab(browser)
            finally:
                server.shutdown()
        live = observe_public_pages(playwright.chromium) if args.live else []
    report = {"date": args.date, "lab": lab, "publicPages": live}
    data = json.dumps(report, indent=2)
    (ROOT / "docs" / "results.json").write_text(data + "\n", encoding="utf-8", newline="\n")
    print(data)
    if not all(case["passed"] for case in lab):
        raise SystemExit("A controlled browser check failed.")


if __name__ == "__main__":
    main()
