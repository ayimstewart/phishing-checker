# Related GitHub projects

The four public repositories below were verified on GitHub. They offer references for improving the checker’s permission flow, compatibility, and domain handling.

| Project | What it demonstrates | Application to Phishing Form Checker |
|---|---|---|
| [Chrome Extensions Samples](https://github.com/GoogleChrome/chrome-extensions-samples/blob/main/api-samples/scripting/README.md) | Dynamic content script registration for Chrome’s scripting API. | Add a repeatable test for the real consent prompt, revocation, and persistence after Chrome restarts. The current fixture uses a pre-granted permission. |
| [DuckDuckGo privacy configuration](https://github.com/duckduckgo/privacy-configuration/blob/main/docs/implementation-guidelines-remote-privacy-configuration-allowlists.md) | Per-site protection settings and narrowly scoped exceptions for site breakage. | Allow a user to approve a specific sign-in destination for a specific hostname, with a visible reason and a way to remove it. |
| [Public Suffix List](https://github.com/publicsuffix/list/wiki/format) | Rules for finding the registrable part of a domain, including multi-label and private suffixes. | Compare brand candidates at the registrable boundary and add fixtures for shared hosting and Unicode lookalikes. Keep the separate exact-origin check for form destinations. |
| [Google Password Alert](https://github.com/google/password-alert) | A phishing-focused extension for Google account passwords. | Use explicit warning text and document coverage. Keep this project's checks focused on form destinations and leave password values unread. |

Version 1.2.1 improves the toolbar check by examining all enabled submit buttons that belong to a form. In the practice lab, a single form has a normal destination and two button-level overrides. The browser test verifies that both origins and the lookalike warning appear in the inspection output. The remaining ideas are tracked in the [update plan](ROADMAP.md).
