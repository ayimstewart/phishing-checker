# Phishing Form Checker

A Chrome extension that checks where a password form is about to send your password, and stops the submission when something looks wrong.

It catches lookalike domains (`paypa1.example`), forms that post to a different site, hidden redirect parameters, unencrypted HTTP, and pages reached through redirect chains. It never reads what you type.

![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-2b59c3) ![Browser tests: 7 of 7 passing](https://img.shields.io/badge/browser%20tests-7%2F7%20passing-0f7b5f) ![No network requests](https://img.shields.io/badge/network%20requests-none-14213d)

[Project page](https://ayimstewart.github.io/phishing-checker/) · [Download the latest release](https://github.com/ayimstewart/phishing-checker/releases/latest) · [Privacy](PRIVACY.md) · [Roadmap](ROADMAP.md)

| Check any page from the toolbar | Blocked before the password leaves |
|---|---|
| <img src="docs/screenshots/popup-risky.png" width="320" alt="Popup warning not to enter a password: the form sends to another origin and points to the lookalike host paypa1.example"> | <img src="docs/screenshots/02-lookalike-blocked.png" width="480" alt="In-page dialog titled Submission blocked, naming the form destination and the lookalike host paypa1.example"> |

## What it checks

| Rule | Example that triggers it |
|---|---|
| Lookalike hostname on the page or the form destination | `paypa1.com`, `g00gle.com`, `micr0soft.com` |
| Form posts to a different origin than the page | Page on `bank.example`, form sends to `collect.example` |
| Redirect parameter points somewhere else | `?next=https://paypa1.example/` in the page or form URL |
| Form destination uses plain HTTP | `action="http://…"` on anything other than localhost |
| Page was reached through two or more redirects | Link-shortener chains often used in phishing emails |

Each check is a few lines in [`extension/rules.js`](extension/rules.js). The same rules power both the toolbar check and the submission blocker.

## How it works

1. **Toolbar check.** Opening the popup inspects every visible password form on the current tab. It resolves each submit button's real destination, including per-button `formaction` overrides.
2. **Submission blocking.** Turn on **Block risky submissions** for an HTTPS site. The extension asks Chrome for access to that one site only. It then checks each password-form submission before it leaves the page. If a rule matches, it cancels the submission and shows an accessible in-page dialog. The dialog names the destination and the reason.
3. **Nothing leaves your browser.** The extension identifies password fields by type and never reads their values. It sends no network requests, includes no analytics, and loads no remote code.

## Install

1. Download the ZIP from the [latest release](https://github.com/ayimstewart/phishing-checker/releases/latest) and extract it, or clone this repository.
2. Open `chrome://extensions`, turn on **Developer mode**, and choose **Load unpacked**. Select the `extension` folder.
3. Pin **Phishing Form Checker** and click it on any page with a sign-in form.

## Try it on the practice lab

The lab is a local page with three submit buttons: one safe, one cross-origin, and one lookalike redirect.

```powershell
py .\lab\server.py        # macOS/Linux: python3 lab/server.py
```

Open `http://127.0.0.1:8765/` with the extension loaded. Blocking is always on for the lab. Type any made-up value and try each button. The practice field has no `name`, so the browser never sends its value.

| Open | Click | Result |
|---|---|---|
| `/` | Normal submission | Allowed: `Demo submission reached the local server.` |
| `/` | Different-origin destination | Blocked: sends to `http://localhost:8765` |
| `/` | Lookalike redirect hint | Blocked: lookalike redirect host `paypa1.example` |
| `/?next=https%3A%2F%2Fpaypa1.example%2F` | Normal submission | Blocked: hint in the page URL |
| `/start` | Normal submission | Blocked: two redirects before the page loaded |
| `/?next=%2Fdone` | Normal submission | Allowed: redirect stays on the same origin |

A hosted copy of the lab runs from [`https-lab/worker/index.js`](https-lab/worker/index.js).

## Tested results

[`tests/measure.py`](tests/measure.py) loads the real extension in Chromium with Playwright and runs seven controlled submissions. Five are blocked with no `POST` sent, and two are allowed with empty bodies. Read-only visits to GitHub, WordPress.org and PyPI each found one same-origin password form with no warnings.

```powershell
py -m pip install playwright
py tests/measure.py --date 2026-12-11          # add --live for the read-only public-page check
```

Raw output is in [`docs/results.json`](docs/results.json). The [Excel workbook](docs/phishing-checker-results.xlsx) charts the results. `tools/build_excel.ps1` rebuilds it on Windows with desktop Excel.

## Limits

- It covers standard HTML form submissions. Sign-ins sent by JavaScript (`fetch`, XHR) are not intercepted.
- The lookalike check uses digit-for-letter swaps against a short brand list. Unicode confusables and Public Suffix List matching are on the [roadmap](ROADMAP.md).
- Legitimate single sign-on providers post to another origin and will trigger the origin rule. An allow-list per site is planned.
- Chrome can hide cross-origin redirects from the redirect count. Servers may also ignore redirect hints.

## Project layout

```
extension/   manifest, rules.js (detection), checker.js (blocking + dialog), popup
lab/         local practice page and Python server (standard library only)
https-lab/   hosted practice page as a Cloudflare-style worker
tests/       Playwright browser test runner
docs/        GitHub Pages site, results JSON, Excel workbook, screenshots
```

Related open-source work is listed in [RESEARCH.md](RESEARCH.md). Report issues in the [issue tracker](https://github.com/ayimstewart/phishing-checker/issues).
