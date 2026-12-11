# Phishing Form Checker

A Chrome Manifest V3 extension that checks password-form destinations for lookalikes, unexpected origins, and redirect indicators. Use the toolbar popup for a one-time inspection, or enable blocking for an HTTPS hostname you choose.

[Excel test results](https://ayimstewart.github.io/phishing-checker/) · [Extension release](https://github.com/ayimstewart/phishing-checker/releases/latest) · [Update plan](ROADMAP.md) · [Related projects](RESEARCH.md) · [Privacy](PRIVACY.md)

## Install and use

1. Download the extension ZIP from the [latest GitHub release](https://github.com/ayimstewart/phishing-checker/releases/latest) and extract it. From a repository checkout, use the `extension` folder directly.
2. In Chrome, open `chrome://extensions`, turn on **Developer mode**, and choose **Load unpacked**. Select the folder containing `manifest.json`. If you already loaded the project folder, click **Reload** and confirm version **1.2.1**.
3. Open a web page. From Chrome’s Extensions menu, click **Phishing Form Checker**, then **Check this page** to see password-form destinations and matched rules.
4. To enable submission blocking for the current HTTPS hostname, choose **Enable on this site**, accept Chrome’s site permission prompt, and reload the web page. Use **Disable on this site** in the same popup to turn protection off.

The extension checks field types and URLs inside the browser. Both demos omit the practice field's `name` attribute, so the browser leaves its value out of the request. The lookalike hostname in the practice buttons appears only in a query parameter.

## Try the private HTTPS lab

1. Install or reload **Phishing Form Checker** using the steps above. Submission blocking is already enabled for the practice sites.
2. Open the [Password Form Safety Lab](https://password-form-safety-lab.remotecycle19.chatgpt.site/) in that same browser. Use the ChatGPT account that owns the site if prompted. The practice field already contains `demo-only`.
3. Try **Normal submission** to see the confirmation page. Return to the test form and click **Different-origin destination** or **Lookalike redirect hint** to see a warning. The **Load the form through two redirects** link tests the redirect-count rule when followed by **Normal submission**.

The hosted demo uses its own HTTPS origin and needs no local server. Its source is in `https-lab/worker/index.js`.

## Run the local lab

1. Open a terminal in this project folder. On Windows, run `py .\lab\server.py`. On macOS or Linux, run `python3 lab/server.py`. Leave the terminal open. The server uses Python's standard library.
2. Install or reload **Phishing Form Checker** using the steps above.
3. Enter `http://127.0.0.1:8765/` in Chrome and run the checks below. Press `Ctrl+C` in the terminal when you finish.

On the Windows workstation where this project was built, the existing Playwright browser can also load the extension in an isolated profile. With the server running, open a second PowerShell window in this project folder and run the following.

```powershell
$browser = Join-Path $env:LOCALAPPDATA 'ms-playwright\chromium-1234\chrome-win64\chrome.exe'
$profile = Join-Path $env:LOCALAPPDATA 'PhishingCheckerLab\profile'
$extension = (Resolve-Path .\extension).Path
& $browser "--user-data-dir=$profile" "--load-extension=$extension" --no-first-run 'http://127.0.0.1:8765/'
```

For the hosted demo, use its HTTPS address in the command and skip starting the local server.

## Test the extension

Reopen the indicated address before each check. Type `demo-only` in the practice field.

| Address | Button | Expected result |
|---|---|---|
| `http://127.0.0.1:8765/` | Normal submission | The browser displays `Demo submission reached the local server.` The terminal logs `POST /done` with status `200`. |
| `http://127.0.0.1:8765/` | Different-origin destination | The extension blocks the submission and identifies `http://localhost:8765` as a different origin. |
| `http://127.0.0.1:8765/` | Lookalike redirect hint | The extension blocks the submission and identifies `paypa1.example`. |
| `http://127.0.0.1:8765/?next=https%3A%2F%2Fpaypa1.example%2F` | Normal submission | The extension blocks the submission based on the hint in the page URL. |
| `http://127.0.0.1:8765/start` | Normal submission | The terminal logs two `302` responses. The extension blocks the submission because the browser counted two redirects. |
| `http://127.0.0.1:8765/?next=%2Fdone` | Normal submission | The submission succeeds because the redirect hint points to the same origin. |

An origin consists of the URL's scheme, host, and port. Even on the same computer, `127.0.0.1` and `localhost` are different hosts. [MDN URL origin](https://developer.mozilla.org/en-US/docs/Web/API/URL/origin)

The seven controlled browser checks produced five blocked attempts with no `POST` and two allowed submissions with empty bodies. Read-only visits to GitHub, WordPress.org, and PyPI found one visible same-origin password form each. The source and observations are in [the browser test runner](tests/measure.py) and [the raw results](docs/results.json). Public-page requests were limited to `GET` and `HEAD`, and the test submitted no credentials.

Open [the results workbook](docs/phishing-checker-results.xlsx) in Excel and change **Lab filter** on the **Overview** tab. The native chart updates from the test data. The **Lab tests** and **Public pages** tabs contain the source observations.

With Python and Playwright installed, stop the local server and run `python tests/measure.py --date YYYY-MM-DD` to repeat the local tests. Add `--live` to repeat the read-only observations. The runner writes `docs/results.json`. On Windows with desktop Excel installed, run `./tools/build_excel.ps1` in PowerShell to refresh the workbook and its preview. [Playwright installation](https://playwright.dev/python/docs/intro)

### Successful local submission

![The lab server confirms that the normal submission reached it](docs/screenshots/01-normal-submission.jpg)

### Blocked lookalike redirect hint

![The extension cancels the submission and names the lookalike host paypa1.example](docs/screenshots/02-lookalike-blocked.jpg)

## Project files

- `extension/manifest.json` tells Chrome where and when to run the content script.
- `extension/rules.js` resolves form destinations and checks redirect hints. `extension/checker.js` cancels flagged submissions when protection is active.
- `extension/popup.html` and `extension/popup.js` provide the page check and per-site settings.
- `lab/index.html` provides the practice form and button-specific destinations.
- `lab/server.py` serves the form, produces the two-hop redirect, and acknowledges a successful submission.

## Troubleshooting and limits

- If Chrome reports a missing manifest, select the `extension` folder directly. After a code change, reload the extension card and refresh the lab page.
- If the page is unreachable, check that Python is still running and use `127.0.0.1` in the address bar. Try `python .\lab\server.py` on Windows if the `py` launcher is unavailable.
- If the redirect count warning disappears after a refresh, reopen `/start` to repeat the chain.
- The extension covers standard HTML submissions on the matching top-level pages. Independently sent requests fall outside this coverage. A redirect hint may be ignored by the server, and the browser can omit cross-origin redirects from navigation timing. A legitimate sign-in provider can trigger the origin rule. [MDN submit event](https://developer.mozilla.org/en-US/docs/Web/API/HTMLFormElement/submit_event) · [MDN redirect count](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceNavigationTiming/redirectCount)

## Downloads and references

- [Python downloads](https://www.python.org/downloads/) and [local HTTP server reference](https://docs.python.org/3/library/http.server.html)
- [Google Chrome download](https://www.google.com/chrome/) and [Chrome extension setup tutorial](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world)
- [Chrome content scripts](https://developer.chrome.com/docs/extensions/reference/manifest/content-scripts) and [URL match patterns](https://developer.chrome.com/docs/extensions/develop/concepts/match-patterns)
- [MDN JavaScript lessons](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting)
